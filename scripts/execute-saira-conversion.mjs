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

async function executeSairaConversion() {
  console.log('=== STARTING CONVERSION & CLASS FIX FOR SAIRA FATHIMA T I (SRR 188) ===');

  const customerId = 'SAIRA FATHIMA T I';
  const studentId = 'STU-SU CHL-26-188';
  const oldSoName = 'SAL-ORD-2026-00833';

  // STEP 1: Check/Create Missing Program Enrollment (10th State, Basic, 8)
  console.log('\n--- Step 1: Check Missing Program Enrollment (10th State, Basic, 8) ---');
  const activePenList = await frappeJson(
    `/api/resource/Program Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'custom_plan', 'custom_fee_structure', 'custom_no_of_instalments']))}`
  );
  const currentActivePen = activePenList.data?.[0];
  if (
    currentActivePen &&
    currentActivePen.custom_plan === 'Basic' &&
    currentActivePen.custom_fee_structure === 'SU CHL-10th State-Basic-8' &&
    String(currentActivePen.custom_no_of_instalments) === '8'
  ) {
    console.log('Target PEN already active:', currentActivePen.name);
  } else {
    let conflictOwner = null;
    try {
      const existingPen188 = await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent('PEN-10th-Chullickal 26-27-188')}`);
      if (existingPen188.data && existingPen188.data.student !== studentId) {
        conflictOwner = `${existingPen188.data.student} (${existingPen188.data.student_name})`;
      }
    } catch {
      // Does not exist, safe to create
    }

    if (conflictOwner) {
      console.log(`SKIPPING PEN creation: PEN-10th-Chullickal 26-27-188 is currently held by ${conflictOwner}. Awaiting user decision.`);
    } else {
      if (currentActivePen) {
        await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(currentActivePen.name)}`, {
          method: 'PUT',
          body: JSON.stringify({ docstatus: 2 })
        });
        console.log('Cancelled existing PEN:', currentActivePen.name);
        await sleep(200);
      }

      const coursesList = [
        '10th Chemistry',
        '10th Biology',
        '10th Mathematics',
        '10th Physics',
        '10th English',
        '10th Social Science',
        '10th Hindi',
        '10th IT',
        '10th Language1',
        '10th Language2',
        '10th Malayalam'
      ];

      const newPenPayload = {
        docstatus: 0,
        ...(currentActivePen ? { amended_from: currentActivePen.name } : {}),
        student: studentId,
        custom_student_srr: '188',
        student_name: customerId,
        enrollment_date: '2026-05-05',
        program: '10th State',
        custom_program_abb: '10th',
        academic_year: '2026-2027',
        student_batch_name: 'Chullickal 26-27',
        custom_fee_structure: 'SU CHL-10th State-Basic-8',
        custom_plan: 'Basic',
        custom_no_of_instalments: '8',
        courses: coursesList.map(c => ({ course: c }))
      };

      const createPen = await frappeJson('/api/resource/Program Enrollment', {
        method: 'POST',
        body: JSON.stringify(newPenPayload)
      });
      console.log('Created PEN:', createPen.data?.name);
      await sleep(200);

      const subPen = await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(createPen.data.name)}`, {
        method: 'PUT',
        body: JSON.stringify({ docstatus: 1 })
      });
      console.log('Submitted PEN:', subPen.data?.name);
    }
  }

  // STEP 2: Cancel Active Payment Entries
  console.log('\n--- Step 2: Cancel Active Payment Entries ---');
  const peNames = [
    'ACC-PAY-2026-04765',
    'ACC-PAY-2026-06040',
    'ACC-PAY-2026-07826',
    'ACC-PAY-2026-09847'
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

  // STEP 3: Cancel Active Old Sales Invoices
  console.log('\n--- Step 3: Cancel Old Sales Invoices ---');
  const oldInvoices = [
    'ACC-SINV-2026-06478',
    'ACC-SINV-2026-06479',
    'ACC-SINV-2026-06480-1',
    'ACC-SINV-2026-06481',
    'ACC-SINV-2026-06482',
    'ACC-SINV-2026-06483',
    'ACC-SINV-2026-06484',
    'ACC-SINV-2026-06485'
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

  // STEP 4: Amend Sales Order (SAL-ORD-2026-00833) to Basic ₹20,500
  console.log('\n--- Step 4: Amend Sales Order to Basic (₹20,500) ---');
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
    // 8 installments: 3 x 3300 + 4 x 2400 + 1 x 1000 = 20500 (qty 8 * rate 2562.5)
    const amendedSOPayload = {
      docstatus: 0,
      amended_from: oldSoName,
      naming_series: 'SAL-ORD-.YYYY.-',
      customer: customerId,
      customer_name: customerId,
      company: 'Smart Up Chullickal',
      student: studentId,
      custom_academic_year: '2026-2027',
      transaction_date: '2026-05-05',
      delivery_date: '2026-05-05',
      order_type: 'Sales',
      custom_plan: 'Basic',
      custom_no_of_instalments: '8',
      items: [
        {
          item_code: '10th State Tuition Fee',
          item_name: '10th State Tuition Fee',
          description: '10th State Tuition Fee',
          qty: 8,
          uom: 'Nos',
          stock_uom: 'Nos',
          conversion_factor: 1,
          rate: 2562.5,
          amount: 20500,
          delivery_date: '2026-05-05',
          cost_center: 'Main - SU CHL'
        }
      ],
      payment_schedule: [
        { due_date: '2026-05-05', invoice_portion: 16.09756, payment_amount: 3300 },
        { due_date: '2026-05-15', invoice_portion: 16.09756, payment_amount: 3300 },
        { due_date: '2026-06-15', invoice_portion: 16.09756, payment_amount: 3300 },
        { due_date: '2026-07-15', invoice_portion: 11.70732, payment_amount: 2400 },
        { due_date: '2026-08-15', invoice_portion: 11.70732, payment_amount: 2400 },
        { due_date: '2026-09-15', invoice_portion: 11.70732, payment_amount: 2400 },
        { due_date: '2026-10-15', invoice_portion: 11.70732, payment_amount: 2400 },
        { due_date: '2026-11-15', invoice_portion: 4.87804, payment_amount: 1000 }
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

  // STEP 5: Create 8 New Sales Invoices
  console.log('\n--- Step 5: Create 8 New Sales Invoices ---');
  const invoiceConfigs = [
    { num: 1, due_date: '2026-05-05', amount: 3300 },
    { num: 2, due_date: '2026-05-15', amount: 3300 },
    { num: 3, due_date: '2026-06-15', amount: 3300 },
    { num: 4, due_date: '2026-07-15', amount: 2400 },
    { num: 5, due_date: '2026-08-15', amount: 2400 },
    { num: 6, due_date: '2026-09-15', amount: 2400 },
    { num: 7, due_date: '2026-10-15', amount: 2400 },
    { num: 8, due_date: '2026-11-15', amount: 1000 }
  ];

  const createdInvoices = {};
  const activeInvs = await frappeJson(
    `/api/resource/Sales Invoice?filters=${encodeURIComponent(JSON.stringify([['customer', '=', customerId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'due_date', 'grand_total']))}&order_by=due_date asc`
  );

  if (activeInvs.data && activeInvs.data.length === 8) {
    console.log('8 Active Invoices already exist!');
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
        custom_student_email: 'ishaqueismailtv@gmail.com',
        custom_academic_year: '2026-2027',
        posting_date: '2026-05-05',
        posting_time: '17:52:05',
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

  // STEP 6: Re-create & Submit 4 Payment Entries (exact date & mode preserved)
  console.log('\n--- Step 6: Re-create 4 Payment Entries (exact date & mode preserved) ---');
  const paymentConfigs = [
    {
      origName: 'ACC-PAY-2026-04765',
      date: '2026-05-05',
      mode: 'Razorpay',
      amount: 3300,
      paidTo: 'Razorpay - SU CHL - SU CHL',
      refNo: 'pay_SlgIBfaEF2VJ8H',
      allocations: [
        { invNum: 1, total: 3300, outstanding: 3300, amount: 3300 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-06040',
      date: '2026-06-22',
      mode: 'Cash',
      amount: 3300,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1782141753603',
      allocations: [
        { invNum: 2, total: 3300, outstanding: 3300, amount: 3300 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-07826',
      date: '2026-08-18',
      mode: 'Cash',
      amount: 3300,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1787066707053',
      allocations: [
        { invNum: 3, total: 3300, outstanding: 3300, amount: 3300 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-09847',
      date: '2026-10-08',
      mode: 'Cash',
      amount: 3300,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1791475877197',
      allocations: [
        { invNum: 4, total: 2400, outstanding: 2400, amount: 2400 },
        { invNum: 5, total: 2400, outstanding: 2400, amount: 900 }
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
      posting_date: p.date,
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
      reference_date: p.date,
      remarks: `Amount INR ${p.amount}.0 received from ${customerId}\nTransaction reference no ${p.refNo} dated ${p.date}\n${refSummary}`,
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
    `/api/resource/Program Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'program', 'student_batch_name', 'custom_plan', 'custom_fee_structure', 'custom_no_of_instalments']))}`
  );
  console.log('Active PEN:', JSON.stringify(finalPens.data));

  const finalSgs = await frappeJson(
    `/api/resource/Student Group?filters=${encodeURIComponent(JSON.stringify([['Student Group Student', 'student', '=', studentId]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'program', 'batch', 'academic_year']))}`
  );
  console.log('Student Groups:', JSON.stringify(finalSgs.data));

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
  console.log('\n=== CONVERSION & CLASS FIX FOR SAIRA FATHIMA T I COMPLETED ===');
}

executeSairaConversion().catch(err => {
  console.error('CONVERSION FAILED:', err);
  process.exit(1);
});
