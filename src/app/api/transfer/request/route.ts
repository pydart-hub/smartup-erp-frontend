/**
 * POST /api/transfer/request
 *
 * Create a Student Branch Transfer request.
 * Called by the sender Branch Manager.
 *
 * Body: { student, to_branch, reason? }
 * Returns: { transfer }
 */

import { NextRequest, NextResponse } from "next/server";
import { requireRole, STAFF_ROLES } from "@/lib/utils/apiAuth";

const FRAPPE_URL = process.env.NEXT_PUBLIC_FRAPPE_URL!;
const API_KEY = process.env.FRAPPE_API_KEY!;
const API_SECRET = process.env.FRAPPE_API_SECRET!;

const headers = {
  "Content-Type": "application/json",
  Authorization: `token ${API_KEY}:${API_SECRET}`,
};

async function frappeGet(path: string) {
  const res = await fetch(`${FRAPPE_URL}${path}`, { headers });
  if (!res.ok) throw new Error(`Frappe GET ${path}: ${res.status}`);
  return (await res.json()).data;
}

export async function POST(request: NextRequest) {
  try {
    const authResult = requireRole(request, STAFF_ROLES);
    if (authResult instanceof NextResponse) return authResult;
    const session = authResult;

    const body = await request.json();
    const { student, to_branch, reason } = body as {
      student: string;
      to_branch: string;
      reason?: string;
    };

    if (!student || !to_branch) {
      return NextResponse.json(
        { error: "student and to_branch are required" },
        { status: 400 },
      );
    }

    // 1. Fetch student record
    const studentDoc = await frappeGet(
      `/api/resource/Student/${encodeURIComponent(student)}`,
    );
    const from_branch = studentDoc.custom_branch;
    if (!from_branch) {
      return NextResponse.json(
        { error: "Student has no branch assigned" },
        { status: 400 },
      );
    }

    // Validate sender BM owns this branch
    const allowed = session.allowed_companies || [];
    if (
      !allowed.includes(from_branch) &&
      !session.roles?.includes("Director") &&
      !session.roles?.includes("Administrator") &&
      !session.roles?.includes("System Manager")
    ) {
      return NextResponse.json(
        { error: "You can only transfer students from your own branch" },
        { status: 403 },
      );
    }

    if (from_branch === to_branch) {
      return NextResponse.json(
        { error: "Source and target branch cannot be the same" },
        { status: 400 },
      );
    }

    // 2. Check no pending transfer exists
    const existingRes = await fetch(
      `${FRAPPE_URL}/api/resource/Student Branch Transfer?filters=${encodeURIComponent(
        JSON.stringify([
          ["student", "=", student],
          ["status", "=", "Pending"],
        ]),
      )}&fields=["name"]&limit_page_length=1`,
      { headers },
    );
    const existingData = await existingRes.json();
    if (existingData.data?.length > 0) {
      return NextResponse.json(
        { error: "This student already has a pending transfer request" },
        { status: 409 },
      );
    }

    // 3. Fetch latest Program Enrollment
    const peRes = await fetch(
      `${FRAPPE_URL}/api/resource/Program Enrollment?filters=${encodeURIComponent(
        JSON.stringify([
          ["student", "=", student],
          ["docstatus", "=", 1],
        ]),
      )}&fields=["name","program","academic_year","custom_fee_structure","custom_plan","custom_no_of_instalments"]&order_by=enrollment_date desc&limit_page_length=1`,
      { headers },
    );
    const peData = await peRes.json();
    const enrollment = peData.data?.[0];

    const program = enrollment?.program || "";
    const academicYear = enrollment?.academic_year || "";
    const oldFeeStructure = enrollment?.custom_fee_structure || "";

    // 4. Fetch old fee structure total
    let oldTotalAmount = 0;
    if (oldFeeStructure) {
      try {
        const fsDoc = await frappeGet(
          `/api/resource/Fee Structure/${encodeURIComponent(oldFeeStructure)}`,
        );
        oldTotalAmount = fsDoc.total_amount || 0;
      } catch {
        // Fee structure may be missing - continue
      }
    }

    // 5. Calculate amount already paid
    // Sum submitted Payment Entries across ALL branches for this student's customer
    // within the current Academic Year (so prior transfers don't wipe out paid credit).
    let amountAlreadyPaid = 0;
    if (studentDoc.customer) {
      let ayStart = "";
      let ayEnd = "";
      if (academicYear) {
        try {
          const ayDoc = await frappeGet(
            `/api/resource/Academic Year/${encodeURIComponent(academicYear)}?fields=["year_start_date","year_end_date"]`,
          );
          ayStart = ayDoc?.year_start_date || "";
          ayEnd = ayDoc?.year_end_date || "";
        } catch {
          const ayMatch = academicYear.match(/^(\d{4})-(\d{4})$/);
          if (ayMatch) {
            ayStart = `${ayMatch[1]}-04-01`;
            ayEnd = `${ayMatch[2]}-03-31`;
          }
        }
      }

      const payRes = await fetch(
        `${FRAPPE_URL}/api/resource/Payment Entry?filters=${encodeURIComponent(
          JSON.stringify([
            ["party", "=", studentDoc.customer],
            ["party_type", "=", "Customer"],
            ["docstatus", "=", 1],
          ]),
        )}&fields=["paid_amount","payment_type","company","posting_date"]&limit_page_length=200`,
        { headers },
      );
      const payData = await payRes.json();
      const allPEs = (payData.data || []) as {
        paid_amount?: number;
        payment_type?: string;
        company?: string;
        posting_date?: string;
      }[];

      let crossBranchSum = 0;
      for (const pe of allPEs) {
        const matchesWindow =
          ayStart && ayEnd && pe.posting_date
            ? pe.posting_date >= ayStart && pe.posting_date <= ayEnd
            : pe.company === from_branch;
        if (!matchesWindow) continue;
        const amt = pe.paid_amount || 0;
        if (pe.payment_type === "Receive") crossBranchSum += amt;
        else if (pe.payment_type === "Pay") crossBranchSum -= amt;
      }
      crossBranchSum = Math.max(0, crossBranchSum);

      // Also guard against early payments before year_start_date by checking prior
      // Completed transfers in the same academic year + payments at from_branch since then.
      let priorCarryoverSum = 0;
      if (academicYear) {
        try {
          const priorRes = await fetch(
            `${FRAPPE_URL}/api/resource/Student Branch Transfer?filters=${encodeURIComponent(
              JSON.stringify([
                ["student", "=", student],
                ["academic_year", "=", academicYear],
                ["status", "=", "Completed"],
              ]),
            )}&fields=["amount_already_paid","completion_date","request_date"]&order_by=completion_date desc,creation desc&limit_page_length=1`,
            { headers },
          );
          const priorData = await priorRes.json();
          const prior = priorData.data?.[0];
          if (prior && (prior.amount_already_paid || 0) > 0) {
            const cutoff = prior.completion_date || prior.request_date || "";
            let branchSincePrior = 0;
            for (const pe of allPEs) {
              if (pe.company !== from_branch) continue;
              if (cutoff && pe.posting_date && pe.posting_date < cutoff) continue;
              const amt = pe.paid_amount || 0;
              if (pe.payment_type === "Receive") branchSincePrior += amt;
              else if (pe.payment_type === "Pay") branchSincePrior -= amt;
            }
            priorCarryoverSum = Math.max(0, (prior.amount_already_paid || 0) + branchSincePrior);
          }
        } catch {
          // Non-fatal fallback
        }
      }

      amountAlreadyPaid = Math.max(crossBranchSum, priorCarryoverSum);
    }

    // 6. Fetch old Sales Order reference
    let oldSalesOrder = "";
    if (studentDoc.customer) {
      const soRes = await fetch(
        `${FRAPPE_URL}/api/resource/Sales Order?filters=${encodeURIComponent(
          JSON.stringify([
            ["customer", "=", studentDoc.customer],
            ["company", "=", from_branch],
            ["docstatus", "=", 1],
          ]),
        )}&fields=["name","grand_total"]&order_by=creation desc&limit_page_length=1`,
        { headers },
      );
      const soData = await soRes.json();
      if (soData.data?.[0]) {
        oldSalesOrder = soData.data[0].name;
        // Use SO grand_total as old total if no fee structure
        if (!oldTotalAmount) oldTotalAmount = soData.data[0].grand_total || 0;
      }
    }

    // 7. Create the transfer record
    const transferPayload = {
      student,
      student_name: studentDoc.student_name,
      program,
      academic_year: academicYear,
      from_branch,
      to_branch,
      status: "Pending",
      old_fee_structure: oldFeeStructure,
      old_total_amount: oldTotalAmount,
      amount_already_paid: amountAlreadyPaid,
      old_sales_order: oldSalesOrder,
      old_program_enrollment: enrollment?.name || "",
      requested_by: session.email,
      request_date: new Date().toISOString().split("T")[0],
      reason: reason || "",
    };

    const createRes = await fetch(
      `${FRAPPE_URL}/api/resource/Student Branch Transfer`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(transferPayload),
      },
    );

    if (!createRes.ok) {
      const errText = await createRes.text();
      console.error("[transfer/request] Failed to create:", errText);
      return NextResponse.json(
        { error: "Failed to create transfer request" },
        { status: 502 },
      );
    }

    const transfer = (await createRes.json()).data;

    return NextResponse.json({ transfer });
  } catch (err) {
    console.error("[transfer/request] Error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
