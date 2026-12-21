interface RazorpayKeys {
  keyId: string;
  keySecret: string;
}

export interface RazorpayOrderCreateParams {
  amount: number;
  currency: string;
  receipt?: string;
  notes?: Record<string, string>;
}

export interface RazorpayOrderResponse {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status?: string;
}

export interface WorkersRazorpayClient {
  orders: {
    create(params: RazorpayOrderCreateParams): Promise<RazorpayOrderResponse>;
  };
}

/**
 * Sanitize company name -> env var suffix.
 * "Smart Up Chullickal" -> "SMART_UP_CHULLICKAL"
 */
function companyToEnvKey(company: string): string {
  return company
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/_+$/, "");
}

/**
 * Get Razorpay credentials for a specific branch (company).
 * Looks for RAZORPAY_KEY_ID_<BRANCH> / RAZORPAY_KEY_SECRET_<BRANCH>.
 * Falls back to DEFAULT keys if branch-specific keys not found.
 */
export function getRazorpayKeys(company: string): RazorpayKeys {
  const envKey = companyToEnvKey(company);

  const keyId =
    process.env[`RAZORPAY_KEY_ID_${envKey}`] ||
    process.env.RAZORPAY_KEY_ID_DEFAULT!;
  const keySecret =
    process.env[`RAZORPAY_KEY_SECRET_${envKey}`] ||
    process.env.RAZORPAY_KEY_SECRET_DEFAULT!;

  return { keyId, keySecret };
}

/**
 * Create a lightweight `fetch()`-based Razorpay client for a specific branch
 * (Workers-compatible — avoids legacy Node HTTP internals in the `razorpay` SDK).
 */
export function createRazorpayInstance(company: string): WorkersRazorpayClient {
  const { keyId, keySecret } = getRazorpayKeys(company);
  const credentials = Buffer.from(`${keyId}:${keySecret}`, "utf-8").toString("base64");

  return {
    orders: {
      async create(params: RazorpayOrderCreateParams): Promise<RazorpayOrderResponse> {
        const res = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: `Basic ${credentials}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(params),
        });

        const data = (await res.json().catch(() => ({}))) as RazorpayOrderResponse & {
          error?: { description?: string; reason?: string };
        };

        if (!res.ok) {
          throw new Error(
            data?.error?.description ||
              data?.error?.reason ||
              `Razorpay order creation failed (${res.status})`,
          );
        }

        return data;
      },
    },
  };
}

/**
 * Fetch the company (branch) for a Sales Invoice from Frappe.
 */
export async function getInvoiceCompany(
  invoiceId: string,
  frappeUrl: string,
  adminAuth: string,
): Promise<string | null> {
  try {
    const res = await fetch(
      `${frappeUrl}/api/resource/Sales Invoice/${encodeURIComponent(invoiceId)}?fields=["company"]`,
      { headers: { Authorization: adminAuth } },
    );
    if (res.ok) {
      const data = (await res.json()).data;
      return data?.company || null;
    }
  } catch {
    // Non-blocking
  }
  return null;
}

/**
 * Fetch the company (branch) for a Sales Order from Frappe.
 */
export async function getSalesOrderCompany(
  soName: string,
  frappeUrl: string,
  adminAuth: string,
): Promise<string | null> {
  try {
    const res = await fetch(
      `${frappeUrl}/api/resource/Sales Order/${encodeURIComponent(soName)}?fields=["company"]`,
      { headers: { Authorization: adminAuth } },
    );
    if (res.ok) {
      const data = (await res.json()).data;
      return data?.company || null;
    }
  } catch {
    // Non-blocking
  }
  return null;
}
