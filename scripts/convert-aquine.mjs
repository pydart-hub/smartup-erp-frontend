import fs from 'fs';
import dotenv from 'dotenv';

const envConfig = dotenv.parse(fs.readFileSync('.env.local'));
const frappeUrl = envConfig.NEXT_PUBLIC_FRAPPE_URL;
const apiKey = envConfig.FRAPPE_API_KEY;
const apiSecret = envConfig.FRAPPE_API_SECRET;

const headers = {
  'Authorization': 'token ' + apiKey + ':' + apiSecret,
  'Content-Type': 'application/json'
};

async function frappeFetch(path, options = {}) {
  const res = await fetch(`${frappeUrl}${path}`, { ...options, headers });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Non-JSON response (${res.status}) for ${path}: ${text}`);
  }
  if (!res.ok || json.exc || json.exception) {
    throw new Error(`Frappe error (${res.status}) for ${path}: ${JSON.stringify(json)}`);
  }
  return json;
}

async function convertAquine() {
  const studentId = 'STU-SU FKO-26-265';
  const customerName = 'AQUINE ANTONY';
  const studentEmail = 'aquineantony.sufko.265@dummy.com';
  const penName = 'PEN-9th-Fortkochi 26-27-265';
  const oldSoName = 'SAL-ORD-2026-02053';
  const oldSinvName = 'ACC-SINV-2026-14951';
  const oldPeName = 'ACC-PAY-2026-12213';

  const company = 'Smart Up Fortkochi';
  const debitTo = 'Debtors - SU FKO';
  const incomeAccount = 'Sales - SU FKO';
  const costCenter = 'Main - SU FKO';
  const itemCode = '9th State Tuition Fee';

  // Step 1: Fetch & cancel old Payment Entry (ACC-PAY-2026-12213)
  console.log('Step 1: Fetching & cancelling Payment Entry', oldPeName);
  const oldPeDoc = (await frappeFetch(`/api/resource/Payment Entry/${encodeURIComponent(oldPeName)}`)).data;
  if (oldPeDoc.docstatus === 1) {
    await frappeFetch(`/api/resource/Payment Entry/${encodeURIComponent(oldPeName)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 2 })
    });
    console.log('Cancelled PE:', oldPeName);
  } else {
    console.log('PE already docstatus =', oldPeDoc.docstatus);
  }

  // Step 2: Cancel old Sales Invoice (ACC-SINV-2026-14951)
  console.log('Step 2: Cancelling Sales Invoice', oldSinvName);
  const oldSinvDoc = (await frappeFetch(`/api/resource/Sales Invoice/${encodeURIComponent(oldSinvName)}`)).data;
  if (oldSinvDoc.docstatus === 1) {
    await frappeFetch(`/api/resource/Sales Invoice/${encodeURIComponent(oldSinvName)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 2 })
    });
    console.log('Cancelled SINV:', oldSinvName);
  } else {
    console.log('SINV already docstatus =', oldSinvDoc.docstatus);
  }

  // Step 3: Cancel old Sales Order (SAL-ORD-2026-02053) & create amended 3-instalment Sales Order (₹9,400)
  console.log('Step 3: Cancelling Sales Order', oldSoName);
  const oldSoDoc = (await frappeFetch(`/api/resource/Sales Order/${encodeURIComponent(oldSoName)}`)).data;
  if (oldSoDoc.docstatus === 1) {
    await frappeFetch(`/api/resource/Sales Order/${encodeURIComponent(oldSoName)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 2 })
    });
    console.log('Cancelled SO:', oldSoName);
  } else {
    console.log('SO already docstatus =', oldSoDoc.docstatus);
  }

  // Check if amended SO SAL-ORD-2026-02053-1 already exists
  const existingAmendedSo = await frappeFetch(`/api/resource/Sales Order?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 1], ['custom_no_of_instalments', '=', '3']]))}&fields=${encodeURIComponent(JSON.stringify(['name']))}`);
  let submittedSo;
  if (existingAmendedSo.data?.length) {
    submittedSo = (await frappeFetch(`/api/resource/Sales Order/${encodeURIComponent(existingAmendedSo.data[0].name)}`)).data;
    console.log('Using existing submitted 3-inst SO:', submittedSo.name, 'grand_total:', submittedSo.grand_total, 'rounded_total:', submittedSo.rounded_total);
  } else {
    console.log('Creating amended 3-instalment Sales Order (₹9,400)...');
    const newSoPayload = {
      doctype: 'Sales Order',
      amended_from: oldSoName,
      customer: customerName,
      student: studentId,
      company,
      custom_academic_year: oldSoDoc.custom_academic_year || '2026-2027',
      transaction_date: oldSoDoc.transaction_date || '2026-12-08',
      delivery_date: oldSoDoc.delivery_date || '2026-12-08',
      order_type: 'Sales',
      custom_plan: 'Basic',
      custom_no_of_instalments: '3',
      items: [
        {
          item_code: itemCode,
          item_name: itemCode,
          qty: 3,
          rate: 9400 / 3,
          cost_center: costCenter
        }
      ]
    };

    const createdSoDraft = (await frappeFetch('/api/resource/Sales Order', {
      method: 'POST',
      body: JSON.stringify(newSoPayload)
    })).data;
    submittedSo = (await frappeFetch(`/api/resource/Sales Order/${encodeURIComponent(createdSoDraft.name)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 1 })
    })).data;
    console.log('Created & submitted SO:', submittedSo.name, 'grand_total:', submittedSo.grand_total, 'rounded_total:', submittedSo.rounded_total);
  }
  const soDetail = submittedSo.items[0].name;

  // Step 4: Cancel & Amend Program Enrollment (PEN-9th-Fortkochi 26-27-265)
  console.log('Step 4: Checking/Amending Program Enrollment', penName);
  const activePenRes = await frappeFetch(`/api/resource/Program Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 1], ['custom_no_of_instalments', '=', '3']]))}&fields=${encodeURIComponent(JSON.stringify(['name']))}`);
  if (activePenRes.data?.length) {
    console.log('Program Enrollment already updated:', activePenRes.data[0].name);
  } else {
    const oldPenDoc = (await frappeFetch(`/api/resource/Program Enrollment/${encodeURIComponent(penName)}`)).data;
    if (oldPenDoc.docstatus === 1) {
      await frappeFetch(`/api/resource/Program Enrollment/${encodeURIComponent(penName)}`, {
        method: 'PUT',
        body: JSON.stringify({ docstatus: 2 })
      });
      console.log('Cancelled PEN:', penName);
    }
    const newPenPayload = {
      doctype: 'Program Enrollment',
      amended_from: penName,
      student: oldPenDoc.student,
      custom_student_srr: oldPenDoc.custom_student_srr,
      student_name: oldPenDoc.student_name,
      enrollment_date: oldPenDoc.enrollment_date,
      program: oldPenDoc.program,
      custom_program_abb: oldPenDoc.custom_program_abb,
      academic_year: oldPenDoc.academic_year,
      student_batch_name: oldPenDoc.student_batch_name,
      custom_plan: 'Basic',
      custom_no_of_instalments: '3',
      custom_fee_structure: 'SU FKO-9th State-Basic-5',
      courses: (oldPenDoc.courses || []).map(c => ({
        course: c.course,
        course_name: c.course_name
      })),
      docstatus: 1
    };
    const newPen = (await frappeFetch('/api/resource/Program Enrollment', {
      method: 'POST',
      body: JSON.stringify(newPenPayload)
    })).data;
    console.log('Created & submitted PEN:', newPen.name, 'plan:', newPen.custom_plan, 'instalments:', newPen.custom_no_of_instalments, 'fee_structure:', newPen.custom_fee_structure);
  }

  // Step 5: Create 3 Sales Invoices (3600, 2900, 2900)
  console.log('Step 5: Creating 3 Sales Invoices...');
  const schedule = [
    { due: '2026-12-08', rate: 3600, label: 'Instalment 1' },
    { due: '2027-01-08', rate: 2900, label: 'Instalment 2' },
    { due: '2027-02-08', rate: 2900, label: 'Instalment 3' }
  ];

  const createdInvoices = [];
  for (const item of schedule) {
    const invPayload = {
      doctype: 'Sales Invoice',
      customer: customerName,
      student: studentId,
      custom_student_email: studentEmail,
      company,
      custom_academic_year: '2026-2027',
      posting_date: '2026-12-08',
      set_posting_time: 1,
      posting_time: '00:00:00',
      due_date: item.due,
      debit_to: debitTo,
      docstatus: 1,
      items: [
        {
          item_code: itemCode,
          item_name: itemCode,
          description: `${item.label} — ${itemCode}`,
          qty: 1,
          rate: item.rate,
          amount: item.rate,
          income_account: incomeAccount,
          cost_center: costCenter,
          sales_order: submittedSo.name,
          so_detail: soDetail
        }
      ]
    };

    const invData = (await frappeFetch('/api/resource/Sales Invoice', {
      method: 'POST',
      body: JSON.stringify(invPayload)
    })).data;
    createdInvoices.push(invData);
    console.log(`Created ${item.label}: ${invData.name} | due: ${invData.due_date} | amount: ${invData.grand_total}`);
  }

  // Step 6: Re-create ₹1,900 Cash Payment Entry allocated to Instalment 1
  console.log('Step 6: Re-creating ₹1,900 Cash Payment Entry on Instalment 1...');
  const newPePayload = {
    doctype: 'Payment Entry',
    amended_from: oldPeName,
    payment_type: oldPeDoc.payment_type,
    posting_date: oldPeDoc.posting_date,
    mode_of_payment: oldPeDoc.mode_of_payment,
    company: oldPeDoc.company,
    party_type: oldPeDoc.party_type,
    party: oldPeDoc.party,
    paid_from: oldPeDoc.paid_from,
    paid_to: oldPeDoc.paid_to,
    paid_amount: oldPeDoc.paid_amount,
    received_amount: oldPeDoc.received_amount,
    target_exchange_rate: 1,
    source_exchange_rate: 1,
    reference_no: oldPeDoc.reference_no,
    reference_date: oldPeDoc.reference_date,
    docstatus: 1,
    references: [
      {
        reference_doctype: 'Sales Invoice',
        reference_name: createdInvoices[0].name,
        due_date: createdInvoices[0].due_date,
        total_amount: createdInvoices[0].grand_total,
        outstanding_amount: createdInvoices[0].grand_total,
        allocated_amount: oldPeDoc.paid_amount
      }
    ]
  };

  const newPe = (await frappeFetch('/api/resource/Payment Entry', {
    method: 'POST',
    body: JSON.stringify(newPePayload)
  })).data;
  console.log('Created PE:', newPe.name, '| paid_amount:', newPe.paid_amount, '| ref:', newPe.references?.[0]?.reference_name);

  console.log('\n--- CONVERSION COMPLETE ---');
}

convertAquine().catch(err => {
  console.error('CONVERSION FAILED:', err);
  process.exit(1);
});
