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

async function executeAmanaConversion() {
  console.log('=== STARTING CONVERSION FOR AMANA FATHIMA T H (SRR 043) ===');

  const customerId = 'AMANA FATHIMA T H';
  const studentId = 'STU-SU CHL-26-043';
  const oldPenName = 'PEN-10th-Chullickal 26-27-043';
  const oldSoName = 'SAL-ORD-2026-00233';

  // STEP 1: Amend Program Enrollment to Basic (SU CHL-10th State-Basic-8, 8 installments)
  console.log('\n--- Step 1: Program Enrollment ---');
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
    console.log('Amended PEN already active:', currentActivePen.name);
  } else {
    const stuDoc = await frappeJson(`/api/resource/Student/${encodeURIComponent(studentId)}`);
    const origSrr = stuDoc.data?.custom_srr_id || '043';

    const draftPenList = await frappeJson(
      `/api/resource/Program Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 0]]))}&fields=${encodeURIComponent(JSON.stringify(['name']))}`
    );
    let targetPenName = draftPenList.data?.[0]?.name || null;

    if (!targetPenName) {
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
        custom_student_srr: origSrr,
        student_name: dPen.student_name,
        enrollment_date: dPen.enrollment_date,
        program: dPen.program,
        custom_program_abb: dPen.custom_program_abb,
        academic_year: dPen.academic_year,
        student_batch_name: dPen.student_batch_name,
        custom_fee_structure: 'SU CHL-10th State-Basic-8',
        custom_plan: 'Basic',
        custom_no_of_instalments: '8',
        courses: dPen.courses?.map(c => ({ course: c.course })) || []
      };

      const createPen = await frappeJson('/api/resource/Program Enrollment', {
        method: 'POST',
        body: JSON.stringify(newPenPayload)
      });
      targetPenName = createPen.data?.name;
      console.log('Created amended PEN:', targetPenName);
      await sleep(200);
    } else {
      console.log('Found existing draft amended PEN:', targetPenName);
    }

    try {
      const subPen = await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(targetPenName)}`, {
        method: 'PUT',
        body: JSON.stringify({ docstatus: 1 })
      });
      console.log('Submitted amended PEN:', subPen.data?.name);
    } catch (err) {
      const msg = String(err.message);
      if (!msg.includes('DuplicateEntryError') && !msg.includes('Duplicate entry') && !msg.includes('1062')) {
        throw err;
      }
      console.log('Course Enrollment name collision detected; retrying submit with temporary SRR 043-CHL...');
      await frappeJson(`/api/resource/Student/${encodeURIComponent(studentId)}`, {
        method: 'PUT',
        body: JSON.stringify({ custom_srr_id: '043-CHL' })
      });
      try {
        await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(targetPenName)}`, {
          method: 'PUT',
          body: JSON.stringify({ custom_student_srr: '043-CHL' })
        });
        await sleep(200);

        const subPen = await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(targetPenName)}`, {
          method: 'PUT',
          body: JSON.stringify({ docstatus: 1 })
        });
        console.log('Submitted amended PEN:', subPen.data?.name);
        await sleep(200);

        const ces = await frappeJson(
          `/api/resource/Course Enrollment?filters=${encodeURIComponent(JSON.stringify([['program_enrollment', '=', targetPenName]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'custom_batch_name']))}&limit_page_length=50`
        );
        for (const ce of ces.data || []) {
          if (!ce.custom_batch_name) {
            await frappeJson(`/api/resource/Course Enrollment/${encodeURIComponent(ce.name)}`, {
              method: 'PUT',
              body: JSON.stringify({ custom_batch_name: 'Chullickal 26-27' })
            });
            await sleep(100);
          }
        }
      } finally {
        await frappeJson(`/api/resource/Student/${encodeURIComponent(studentId)}`, {
          method: 'PUT',
          body: JSON.stringify({ custom_srr_id: origSrr })
        });
        console.log(`Restored ${studentId}.custom_srr_id = ${origSrr}`);
      }
    }
  }

  // STEP 2: Cancel Active Payment Entries
  console.log('\n--- Step 2: Cancel Active Payment Entries ---');
  const peNames = [
    'ACC-PAY-2026-04041',
    'ACC-PAY-2026-04657',
    'ACC-PAY-2026-05536',
    'ACC-PAY-2026-06368',
    'ACC-PAY-2026-07645',
    'ACC-PAY-2026-09403'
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

  // STEP 3: Cancel Credit Note first, then Old Sales Invoices
  console.log('\n--- Step 3: Cancel Credit Note & Old Sales Invoices ---');
  const oldInvoices = [
    'ACC-SINV-2026-05291', // Credit Note against 02702 — must be cancelled first
    'ACC-SINV-2026-02702',
    'ACC-SINV-2026-02703',
    'ACC-SINV-2026-02704',
    'ACC-SINV-2026-02705',
    'ACC-SINV-2026-02706',
    'ACC-SINV-2026-02707',
    'ACC-SINV-2026-02708',
    'ACC-SINV-2026-02709'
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

  // STEP 4: Amend Sales Order (SAL-ORD-2026-00233) to Basic ₹17,600 (8 installments)
  console.log('\n--- Step 4: Amend Sales Order to Basic (₹17,600) ---');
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
    const amendedSOPayload = {
      docstatus: 0,
      amended_from: oldSoName,
      naming_series: 'SAL-ORD-.YYYY.-',
      customer: customerId,
      customer_name: customerId,
      company: 'Smart Up Chullickal',
      student: studentId,
      custom_academic_year: '2026-2027',
      transaction_date: '2026-04-06',
      delivery_date: '2026-04-06',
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
          rate: 2200,
          amount: 17600,
          delivery_date: '2026-04-06',
          cost_center: 'Main - SU CHL'
        }
      ],
      payment_schedule: [
        { due_date: '2026-04-15', invoice_portion: 18.75, payment_amount: 3300 },
        { due_date: '2026-05-15', invoice_portion: 18.75, payment_amount: 3300 },
        { due_date: '2026-06-15', invoice_portion: 11.36364, payment_amount: 2000 },
        { due_date: '2026-07-15', invoice_portion: 11.36364, payment_amount: 2000 },
        { due_date: '2026-08-15', invoice_portion: 11.36364, payment_amount: 2000 },
        { due_date: '2026-09-15', invoice_portion: 11.36364, payment_amount: 2000 },
        { due_date: '2026-10-15', invoice_portion: 11.36364, payment_amount: 2000 },
        { due_date: '2026-11-15', invoice_portion: 5.68180, payment_amount: 1000 }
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
    { num: 1, due_date: '2026-04-15', amount: 3300 },
    { num: 2, due_date: '2026-05-15', amount: 3300 },
    { num: 3, due_date: '2026-06-15', amount: 2000 },
    { num: 4, due_date: '2026-07-15', amount: 2000 },
    { num: 5, due_date: '2026-08-15', amount: 2000 },
    { num: 6, due_date: '2026-09-15', amount: 2000 },
    { num: 7, due_date: '2026-10-15', amount: 2000 },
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
        custom_student_email: 'ameerharisa3@gmail.com',
        custom_academic_year: '2026-2027',
        posting_date: '2026-04-06',
        posting_time: '18:34:18',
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

  // STEP 6: Re-create & Submit 6 Payment Entries (exact date, mode, paidTo, refNo, amount preserved)
  console.log('\n--- Step 6: Re-create 6 Payment Entries (exact date & mode preserved) ---');
  const paymentConfigs = [
    {
      origName: 'ACC-PAY-2026-04041',
      date: '2026-04-06',
      mode: 'Cash',
      amount: 1000,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1775480675585',
      allocations: [
        { invNum: 1, total: 3300, outstanding: 3300, amount: 1000 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-04657',
      date: '2026-04-28',
      mode: 'Cash',
      amount: 2500,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1777378216927',
      allocations: [
        { invNum: 1, total: 3300, outstanding: 2300, amount: 2300 },
        { invNum: 2, total: 3300, outstanding: 3300, amount: 200 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-05536',
      date: '2026-06-05',
      mode: 'Cash',
      amount: 800,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1780673560688',
      allocations: [
        { invNum: 2, total: 3300, outstanding: 3100, amount: 800 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-06368',
      date: '2026-07-04',
      mode: 'Cash',
      amount: 3300,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1783162470413',
      allocations: [
        { invNum: 2, total: 3300, outstanding: 2300, amount: 2300 },
        { invNum: 3, total: 2000, outstanding: 2000, amount: 1000 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-07645',
      date: '2026-08-13',
      mode: 'Cash',
      amount: 3300,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1786620479139',
      allocations: [
        { invNum: 3, total: 2000, outstanding: 1000, amount: 1000 },
        { invNum: 4, total: 2000, outstanding: 2000, amount: 2000 },
        { invNum: 5, total: 2000, outstanding: 2000, amount: 300 }
      ]
    },
    {
      origName: 'ACC-PAY-2026-09403',
      date: '2026-10-01',
      mode: 'Cash',
      amount: 3300,
      paidTo: 'Cash - SU CHL',
      refNo: 'CASH-1790913676181',
      allocations: [
        { invNum: 5, total: 2000, outstanding: 1700, amount: 1700 },
        { invNum: 6, total: 2000, outstanding: 2000, amount: 1600 }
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
  console.log('\n=== CONVERSION FOR AMANA FATHIMA T H COMPLETED ===');
}

executeAmanaConversion().catch(err => {
  console.error('CONVERSION FAILED:', err);
  process.exit(1);
});
