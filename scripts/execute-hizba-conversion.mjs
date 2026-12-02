import fs from 'fs';

const env = fs.readFileSync('.env.local', 'utf8');
const lines = env.split('\n');
const getVal = (k) => lines.find(l => l.startsWith(k))?.split('=')[1]?.trim();
const baseUrl = getVal('NEXT_PUBLIC_FRAPPE_URL');
const key = getVal('FRAPPE_API_KEY');
const sec = getVal('FRAPPE_API_SECRET');
const headers = { 'Authorization': `token ${key}:${sec}`, 'Content-Type': 'application/json' };

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function fetchWithRetry(url, options = {}, retries = 5) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, options);
      return res;
    } catch (err) {
      if (err?.cause?.code === 'ENOTFOUND' || i === retries - 1) throw err;
      console.log(`Fetch error (attempt ${i + 1}/${retries}): ${err.message}. Retrying...`);
      await sleep(1500 * (i + 1));
    }
  }
}

async function frappeJson(path, options = {}) {
  const res = await fetchWithRetry(`${baseUrl}${path}`, { headers, ...options });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`Frappe ${options.method || 'GET'} ${path} -> ${res.status}: ${JSON.stringify(json)}`);
  }
  return json;
}

async function executeHizbaConversion() {
  console.log('=== STARTING CONVERSION FOR HIZBA HAMDA (SRR 034) ===');

  const customerId = 'HIZBA HAMDA';
  const studentId = 'STU-SU CHL-26-034';
  const oldPenName = 'PEN-10th-Chullickal 26-27-034';
  const oldSoName = 'SAL-ORD-2026-00190';

  // STEP 1: Amend Program Enrollment
  console.log('\n--- Step 1: Program Enrollment ---');
  const activePenList = await frappeJson(
    `/api/resource/Program Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'custom_plan', 'custom_fee_structure', 'custom_no_of_instalments']))}`
  );
  const currentActivePen = activePenList.data?.[0];
  if (
    currentActivePen &&
    currentActivePen.custom_plan === 'Basic' &&
    currentActivePen.custom_fee_structure === 'SU CHL-10th State-Basic-6' &&
    String(currentActivePen.custom_no_of_instalments) === '6'
  ) {
    console.log('Amended PEN already active:', currentActivePen.name);
  } else {
    const oldPenDoc = await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(oldPenName)}`);
    if (oldPenDoc.data?.docstatus === 1) {
      await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(oldPenName)}`, {
        method: 'PUT',
        body: JSON.stringify({ docstatus: 2 })
      });
      console.log('Cancelled old PEN:', oldPenName);
      await sleep(200);
    }

    const dPen = oldPenDoc.data;
    const newPenPayload = {
      docstatus: 0,
      amended_from: dPen.name,
      student: dPen.student,
      custom_student_srr: dPen.custom_student_srr,
      student_name: dPen.student_name,
      enrollment_date: dPen.enrollment_date,
      program: dPen.program,
      custom_program_abb: dPen.custom_program_abb,
      academic_year: dPen.academic_year,
      student_batch_name: dPen.student_batch_name,
      custom_fee_structure: 'SU CHL-10th State-Basic-6',
      custom_plan: 'Basic',
      custom_no_of_instalments: '6',
      courses: dPen.courses?.map(c => ({ course: c.course })) || []
    };

    const createPen = await frappeJson('/api/resource/Program Enrollment', {
      method: 'POST',
      body: JSON.stringify(newPenPayload)
    });
    console.log('Created amended PEN:', createPen.data?.name);
    await sleep(200);

    const subPen = await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(createPen.data.name)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 1 })
    });
    console.log('Submitted amended PEN:', subPen.data?.name);
  }

  // STEP 2: Cancel Active Payment Entries
  console.log('\n--- Step 2: Cancel Active Payment Entries ---');
  const peNames = [
    'ACC-PAY-2026-03995',
    'ACC-PAY-2026-04654',
    'ACC-PAY-2026-06807-3',
    'ACC-PAY-2026-09409',
    'ACC-PAY-2026-11936'
  ];
  for (const peName of peNames) {
    const doc = await frappeJson(`/api/resource/Payment Entry/${encodeURIComponent(peName)}`);
    if (doc.data?.docstatus === 1) {
      await frappeJson(`/api/resource/Payment Entry/${encodeURIComponent(peName)}`, {
        method: 'PUT',
        body: JSON.stringify({ docstatus: 2 })
      });
      console.log(`Cancelled PE ${peName}`);
      await sleep(200);
    } else {
      console.log(`PE ${peName} already docstatus ${doc.data?.docstatus}`);
    }
  }

  // STEP 3: Cancel Old Sales Invoices
  console.log('\n--- Step 3: Cancel Old Sales Invoices ---');
  const oldInvoices = [
    'ACC-SINV-2026-02460',
    'ACC-SINV-2026-02461',
    'ACC-SINV-2026-02462',
    'ACC-SINV-2026-02463',
    'ACC-SINV-2026-02464',
    'ACC-SINV-2026-02465'
  ];
  for (const invName of oldInvoices) {
    const invDoc = await frappeJson(`/api/resource/Sales Invoice/${encodeURIComponent(invName)}`);
    if (invDoc.data?.docstatus === 1) {
      await frappeJson(`/api/resource/Sales Invoice/${encodeURIComponent(invName)}`, {
        method: 'PUT',
        body: JSON.stringify({ docstatus: 2 })
      });
      console.log(`Cancelled Invoice ${invName}`);
      await sleep(200);
    } else {
      console.log(`Invoice ${invName} already docstatus ${invDoc.data?.docstatus}`);
    }
  }

  // STEP 4: Amend Sales Order (SAL-ORD-2026-00190) to Basic ₹22,200
  console.log('\n--- Step 4: Amend Sales Order to Basic (₹22,200) ---');
  const oldSoDoc = await frappeJson(`/api/resource/Sales Order/${encodeURIComponent(oldSoName)}`);
  if (oldSoDoc.data?.docstatus === 1) {
    await frappeJson(`/api/resource/Sales Order/${encodeURIComponent(oldSoName)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 2 })
    });
    console.log(`Cancelled old SO ${oldSoName}`);
    await sleep(200);
  }

  let targetSO = null;
  let soItemDetailName = null;
  const checkSO = await frappeJson(
    `/api/resource/Sales Order?filters=${encodeURIComponent(JSON.stringify([['customer', '=', customerId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'grand_total', 'custom_plan']))}`
  );
  if (checkSO.data && checkSO.data.length > 0) {
    targetSO = checkSO.data[0].name;
    console.log('Active SO already found:', targetSO);
    const fullSO = await frappeJson(`/api/resource/Sales Order/${encodeURIComponent(targetSO)}`);
    soItemDetailName = fullSO.data?.items?.[0]?.name;
  } else {
    // 6 installments: 3 x 4200 + 3 x 3200 = 22200 (qty 6 * rate 3700)
    const amendedSOPayload = {
      docstatus: 0,
      amended_from: oldSoName,
      naming_series: 'SAL-ORD-.YYYY.-',
      customer: customerId,
      customer_name: customerId,
      company: 'Smart Up Chullickal',
      student: studentId,
      custom_academic_year: '2026-2027',
      transaction_date: '2026-04-04',
      delivery_date: '2026-04-04',
      order_type: 'Sales',
      custom_plan: 'Basic',
      custom_no_of_instalments: '6',
      items: [
        {
          item_code: '10th State Tuition Fee',
          item_name: '10th State Tuition Fee',
          description: '10th State Tuition Fee',
          qty: 6,
          uom: 'Nos',
          stock_uom: 'Nos',
          conversion_factor: 1,
          rate: 3700,
          amount: 22200,
          delivery_date: '2026-04-04',
          cost_center: 'Main - SU CHL'
        }
      ],
      payment_schedule: [
        { due_date: '2026-04-15', invoice_portion: 18.91892, payment_amount: 4200 },
        { due_date: '2026-06-15', invoice_portion: 18.91892, payment_amount: 4200 },
        { due_date: '2026-08-15', invoice_portion: 18.91892, payment_amount: 4200 },
        { due_date: '2026-10-15', invoice_portion: 14.41441, payment_amount: 3200 },
        { due_date: '2026-12-15', invoice_portion: 14.41441, payment_amount: 3200 },
        { due_date: '2027-02-15', invoice_portion: 14.41442, payment_amount: 3200 }
      ]
    };

    const createSORes = await frappeJson('/api/resource/Sales Order', {
      method: 'POST',
      body: JSON.stringify(amendedSOPayload)
    });
    targetSO = createSORes.data?.name;
    console.log('Created amended SO:', targetSO);
    await sleep(200);

    const subSORes = await frappeJson(`/api/resource/Sales Order/${encodeURIComponent(targetSO)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 1 })
    });
    console.log('Submitted amended SO:', subSORes.data?.name);
    soItemDetailName = subSORes.data?.items?.[0]?.name;
  }

  // STEP 5: Create 6 New Sales Invoices
  console.log('\n--- Step 5: Create 6 New Sales Invoices ---');
  const invoiceConfigs = [
    { num: 1, due_date: '2026-04-15', amount: 4200 },
    { num: 2, due_date: '2026-06-15', amount: 4200 },
    { num: 3, due_date: '2026-08-15', amount: 4200 },
    { num: 4, due_date: '2026-10-15', amount: 3200 },
    { num: 5, due_date: '2026-12-15', amount: 3200 },
    { num: 6, due_date: '2027-02-15', amount: 3200 }
  ];

  const createdInvoices = {};
  const activeInvs = await frappeJson(
    `/api/resource/Sales Invoice?filters=${encodeURIComponent(JSON.stringify([['customer', '=', customerId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'due_date', 'grand_total']))}&order_by=due_date asc`
  );

  if (activeInvs.data && activeInvs.data.length === 6) {
    console.log('6 Active Invoices already exist!');
    activeInvs.data.forEach((inv, i) => {
      createdInvoices[i + 1] = inv.name;
    });
  } else {
    for (const cfg of invoiceConfigs) {
      const invPayload = {
        docstatus: 1,
        naming_series: 'ACC-SINV-.YYYY.-',
        customer: customerId,
        customer_name: customerId,
        company: 'Smart Up Chullickal',
        student: studentId,
        custom_student_email: 'hizbahamda.suchl.034@dummy.com',
        custom_academic_year: '2026-2027',
        posting_date: '2026-04-04',
        posting_time: '18:03:52',
        set_posting_time: 1,
        due_date: cfg.due_date,
        debit_to: 'Debtors - SU CHL',
        against_income_account: 'Sales - SU CHL',
        payment_schedule: [
          {
            due_date: cfg.due_date,
            invoice_portion: 100,
            payment_amount: cfg.amount
          }
        ],
        items: [
          {
            item_code: '10th State Tuition Fee',
            item_name: '10th State Tuition Fee',
            description: `Inst ${cfg.num} — 10th State Tuition Fee`,
            qty: 1,
            rate: cfg.amount,
            amount: cfg.amount,
            income_account: 'Sales - SU CHL',
            cost_center: 'Main - SU CHL',
            sales_order: targetSO,
            ...(soItemDetailName ? { so_detail: soItemDetailName } : {})
          }
        ]
      };

      const res = await frappeJson('/api/resource/Sales Invoice', {
        method: 'POST',
        body: JSON.stringify(invPayload)
      });
      createdInvoices[cfg.num] = res.data?.name;
      console.log(`Created Inst ${cfg.num} (₹${cfg.amount}, due ${cfg.due_date}): ${res.data?.name}`);
      await sleep(200);
    }
  }

  // STEP 6: Re-create & Submit 5 Payment Entries (exact date, refDate, mode, paidTo, refNo, amount preserved)
  console.log('\n--- Step 6: Re-create 5 Payment Entries (exact date & mode preserved) ---');
  const paymentConfigs = [
    {
      origName: 'ACC-PAY-2026-03995',
      postingDate: '2026-04-04',
      refDate: '2026-04-04',
      mode: 'Cash',
      amount: 3000,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1775306044308',
      allocations: [
        { invNum: 1, total: 4200, outstanding: 4200, amount: 3000 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-04654',
      postingDate: '2026-04-28',
      refDate: '2026-04-28',
      mode: 'Cash',
      amount: 1200,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1777375014941',
      allocations: [
        { invNum: 1, total: 4200, outstanding: 1200, amount: 1200 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-06807-3',
      postingDate: '2026-07-15',
      refDate: '2026-07-16',
      mode: 'Bank Transfer',
      amount: 4200,
      paidTo: 'VERDIAN INSTITUTE  L L P - SU CHL',
      refNo: '619610109444',
      allocations: [
        { invNum: 2, total: 4200, outstanding: 4200, amount: 4200 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-09409',
      postingDate: '2026-10-01',
      refDate: '2026-10-01',
      mode: 'Cash',
      amount: 4200,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1790914075423',
      allocations: [
        { invNum: 3, total: 4200, outstanding: 4200, amount: 4200 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-11936',
      postingDate: '2026-11-30',
      refDate: '2026-11-30',
      mode: 'Cash',
      amount: 4200,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1796046134743',
      allocations: [
        { invNum: 4, total: 3200, outstanding: 3200, amount: 3200 },
        { invNum: 5, total: 3200, outstanding: 3200, amount: 1000 }
      ]
    }
  ];

  const existingActivePes = await frappeJson(
    `/api/resource/Payment Entry?filters=${encodeURIComponent(JSON.stringify([['party', '=', customerId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'reference_no']))}`
  );
  const activeRefSet = new Set((existingActivePes.data || []).map(p => p.reference_no));

  for (const p of paymentConfigs) {
    if (activeRefSet.has(p.refNo)) {
      console.log(`Active PE with ref ${p.refNo} already exists, skipping.`);
      continue;
    }

    const refSummary = p.allocations
      .map(al => `Amount INR ${al.amount}.0 against Sales Invoice ${createdInvoices[al.invNum]}`)
      .join('\n');

    const pePayload = {
      docstatus: 0,
      amended_from: p.origName,
      payment_type: 'Receive',
      posting_date: p.postingDate,
      company: 'Smart Up Chullickal',
      mode_of_payment: p.mode,
      party_type: 'Customer',
      party: customerId,
      paid_from: 'Debtors - SU CHL',
      paid_to: p.paidTo,
      paid_amount: p.amount,
      received_amount: p.amount,
      target_exchange_rate: 1,
      source_exchange_rate: 1,
      reference_no: p.refNo,
      reference_date: p.refDate,
      remarks: `Amount INR ${p.amount}.0 received from ${customerId}\nTransaction reference no ${p.refNo} dated ${p.refDate}\n${refSummary}`,
      references: p.allocations.map(al => ({
        reference_doctype: 'Sales Invoice',
        reference_name: createdInvoices[al.invNum],
        total_amount: al.total,
        outstanding_amount: al.outstanding,
        allocated_amount: al.amount
      }))
    };

    const createPeRes = await frappeJson('/api/resource/Payment Entry', {
      method: 'POST',
      body: JSON.stringify(pePayload)
    });
    console.log(`Created amended PE for ${p.origName}:`, createPeRes.data?.name);
    await sleep(200);

    const subPeRes = await frappeJson(`/api/resource/Payment Entry/${encodeURIComponent(createPeRes.data.name)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 1 })
    });
    console.log(`Submitted amended PE: ${subPeRes.data?.name}`);
    await sleep(200);
  }

  // STEP 7: Final Read-back Verification
  console.log('\n=== VERIFICATION READ-BACK ===');
  const finalPens = await frappeJson(
    `/api/resource/Program Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'custom_plan', 'custom_fee_structure', 'custom_no_of_instalments']))}`
  );
  console.log('Active PEN:', JSON.stringify(finalPens.data));

  const finalSOs = await frappeJson(
    `/api/resource/Sales Order?filters=${encodeURIComponent(JSON.stringify([['customer', '=', customerId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'grand_total', 'custom_plan', 'custom_no_of_instalments', 'per_billed', 'status']))}`
  );
  console.log('Active SO:', JSON.stringify(finalSOs.data));

  const finalInvs = await frappeJson(
    `/api/resource/Sales Invoice?filters=${encodeURIComponent(JSON.stringify([['customer', '=', customerId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'due_date', 'grand_total', 'outstanding_amount', 'status']))}&order_by=due_date asc`
  );
  let totalBilled = 0;
  let totalOutstanding = 0;
  console.log('Active Sales Invoices:');
  for (const inv of finalInvs.data || []) {
    totalBilled += inv.grand_total;
    totalOutstanding += inv.outstanding_amount;
    console.log(`  ${inv.name} | Due: ${inv.due_date} | Total: ₹${inv.grand_total} | Outstanding: ₹${inv.outstanding_amount} | Status: ${inv.status}`);
  }
  console.log(`Totals -> Billed: ₹${totalBilled} | Paid: ₹${totalBilled - totalOutstanding} | Outstanding: ₹${totalOutstanding}`);

  const finalPes = await frappeJson(
    `/api/resource/Payment Entry?filters=${encodeURIComponent(JSON.stringify([['party', '=', customerId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'posting_date', 'mode_of_payment', 'paid_to', 'paid_amount', 'reference_no', 'reference_date']))}&order_by=posting_date asc`
  );
  console.log('Active Payment Entries:');
  let totalPaid = 0;
  for (const pe of finalPes.data || []) {
    totalPaid += pe.paid_amount;
    const fullPe = await frappeJson(`/api/resource/Payment Entry/${encodeURIComponent(pe.name)}`);
    const allocs = (fullPe.data?.references || []).map(r => `${r.reference_name}=₹${r.allocated_amount}`).join(', ');
    console.log(`  ${pe.name} | Date: ${pe.posting_date} | Mode: ${pe.mode_of_payment} | PaidTo: ${pe.paid_to} | Amount: ₹${pe.paid_amount} | Ref: ${pe.reference_no} (${pe.reference_date}) | Allocs: [${allocs}]`);
  }
  console.log(`Active Total Paid: ₹${totalPaid}`);
  console.log('\n=== CONVERSION FOR HIZBA HAMDA COMPLETED ===');
}

executeHizbaConversion().catch(err => {
  console.error('CONVERSION FAILED:', err);
  process.exit(1);
});
