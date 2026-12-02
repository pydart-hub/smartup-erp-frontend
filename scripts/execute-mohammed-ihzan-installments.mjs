import fs from 'fs';

const env = fs.readFileSync('.env.local', 'utf8');
const lines = env.split(/\r?\n/);
const getVal = (k) => lines.find(l => l.startsWith(k + '='))?.slice(k.length + 1)?.trim();
const baseUrl = getVal('NEXT_PUBLIC_FRAPPE_URL');
const key = getVal('FRAPPE_API_KEY');
const sec = getVal('FRAPPE_API_SECRET');
const headers = { 'Authorization': `token ${key}:${sec}`, 'Content-Type': 'application/json' };

async function fetchWithRetry(url, options = {}, retries = 4) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, options);
      return res;
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
}

async function run() {
  console.log('=== EXECUTION START: MOHAMMED IHZAN (STU-SU ERV-26-157 / SRR 157) ===');

  // 1. Cancel unpaid Demo Sales Invoice ACC-SINV-2026-06279 (₹499)
  console.log('\nStep 1: Cancelling Demo Sales Invoice ACC-SINV-2026-06279...');
  const demoInvCheck = await (await fetchWithRetry(`${baseUrl}/api/resource/Sales%20Invoice/ACC-SINV-2026-06279`, { headers })).json();
  if (demoInvCheck.data?.docstatus === 1) {
    const invCancelRes = await fetchWithRetry(`${baseUrl}/api/resource/Sales%20Invoice/ACC-SINV-2026-06279`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ docstatus: 2 })
    });
    const invCancelData = await invCancelRes.json();
    if (!invCancelRes.ok) {
      throw new Error(`Failed to cancel ACC-SINV-2026-06279: ${JSON.stringify(invCancelData)}`);
    }
    console.log('Successfully cancelled Demo Sales Invoice ACC-SINV-2026-06279');
  } else {
    console.log(`ACC-SINV-2026-06279 already docstatus=${demoInvCheck.data?.docstatus}`);
  }

  // 2. Cancel old Demo Sales Order SAL-ORD-2026-00795 (₹499)
  console.log('\nStep 2: Cancelling Demo Sales Order SAL-ORD-2026-00795...');
  const demoSoCheck = await (await fetchWithRetry(`${baseUrl}/api/resource/Sales%20Order/SAL-ORD-2026-00795`, { headers })).json();
  if (demoSoCheck.data?.docstatus === 1) {
    const soCancelRes = await fetchWithRetry(`${baseUrl}/api/resource/Sales%20Order/SAL-ORD-2026-00795`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ docstatus: 2 })
    });
    const soCancelData = await soCancelRes.json();
    if (!soCancelRes.ok) {
      throw new Error(`Failed to cancel SAL-ORD-2026-00795: ${JSON.stringify(soCancelData)}`);
    }
    console.log('Successfully cancelled Demo Sales Order SAL-ORD-2026-00795');
  } else {
    console.log(`SAL-ORD-2026-00795 already docstatus=${demoSoCheck.data?.docstatus}`);
  }

  // 3. Fetch main Regular Sales Order SAL-ORD-2026-01077
  console.log('\nStep 3: Fetching main Sales Order SAL-ORD-2026-01077...');
  const soMainRes = await fetchWithRetry(`${baseUrl}/api/resource/Sales%20Order/SAL-ORD-2026-01077`, { headers });
  const soMainData = await soMainRes.json();
  const mainSO = soMainData.data;
  if (!mainSO || mainSO.docstatus !== 1) {
    throw new Error(`Sales Order SAL-ORD-2026-01077 missing or not submitted (docstatus=${mainSO?.docstatus})`);
  }
  const item = mainSO.items[0];
  console.log(`Main SO: ${mainSO.name} | Item: ${item.item_code} | so_detail: ${item.name} | grand_total: ₹${mainSO.grand_total}`);

  // Idempotency guard: check if active invoices already exist for SAL-ORD-2026-01077
  const existingInvRes = await fetchWithRetry(
    `${baseUrl}/api/resource/Sales%20Invoice?filters=${encodeURIComponent(JSON.stringify([['Sales Invoice Item', 'sales_order', '=', mainSO.name], ['docstatus', '!=', 2]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'docstatus', 'due_date', 'grand_total']))}`,
    { headers }
  );
  const existingInvs = (await existingInvRes.json()).data || [];
  if (existingInvs.length > 0) {
    throw new Error(`Invoices already exist for ${mainSO.name}: ${JSON.stringify(existingInvs)}`);
  }

  // 4. Create & submit 8 Sales Invoices (7 x ₹2,200 + 1 x ₹2,100 = ₹17,500)
  const installments = [
    { num: 1, posting_date: '2026-05-21', due_date: '2026-05-21', amount: 2200 },
    { num: 2, posting_date: '2026-05-21', due_date: '2026-06-21', amount: 2200 },
    { num: 3, posting_date: '2026-05-21', due_date: '2026-07-21', amount: 2200 },
    { num: 4, posting_date: '2026-05-21', due_date: '2026-08-21', amount: 2200 },
    { num: 5, posting_date: '2026-05-21', due_date: '2026-09-21', amount: 2200 },
    { num: 6, posting_date: '2026-05-21', due_date: '2026-10-21', amount: 2200 },
    { num: 7, posting_date: '2026-05-21', due_date: '2026-11-21', amount: 2200 },
    { num: 8, posting_date: '2026-05-21', due_date: '2026-12-21', amount: 2100 },
  ];

  console.log('\nStep 4: Creating 8 Sales Invoices totaling ₹17,500...');
  const created = [];

  for (const inst of installments) {
    const invoiceDoc = {
      docstatus: 1,
      naming_series: 'ACC-SINV-.YYYY.-',
      customer: mainSO.customer,
      customer_name: mainSO.customer_name,
      company: mainSO.company,
      student: mainSO.student,
      custom_academic_year: mainSO.custom_academic_year || '2026-2027',
      posting_date: inst.posting_date,
      posting_time: '19:24:50',
      set_posting_time: 1,
      due_date: inst.due_date,
      debit_to: 'Debtors - SU ERV',
      against_income_account: 'Sales - SU ERV',
      payment_schedule: [
        {
          due_date: inst.due_date,
          invoice_portion: 100,
          payment_amount: inst.amount,
        }
      ],
      items: [
        {
          item_code: item.item_code,
          item_name: item.item_name,
          description: `Inst ${inst.num} — ${item.item_name}`,
          qty: 1,
          uom: item.uom || 'Nos',
          stock_uom: item.stock_uom || 'Nos',
          conversion_factor: 1,
          rate: inst.amount,
          amount: inst.amount,
          income_account: 'Sales - SU ERV',
          expense_account: 'Cost of Goods Sold - SU ERV',
          cost_center: 'Main - SU ERV',
          sales_order: mainSO.name,
          so_detail: item.name,
        }
      ]
    };

    const createRes = await fetchWithRetry(`${baseUrl}/api/resource/Sales%20Invoice`, {
      method: 'POST',
      headers,
      body: JSON.stringify(invoiceDoc),
    });
    const createData = await createRes.json();
    if (!createRes.ok) {
      throw new Error(`Failed to create Installment ${inst.num}/8: ${JSON.stringify(createData)}`);
    }
    created.push(createData.data.name);
    console.log(`[Success] Inst ${inst.num}/8: ${createData.data.name} | due ${inst.due_date} | ₹${inst.amount} | docstatus=${createData.data.docstatus}`);
  }

  console.log('\n=== EXECUTION COMPLETED ===');
  console.log('Created invoices:', created.join(', '));
}

run().catch((e) => {
  console.error('Execution Error:', e);
  process.exit(1);
});
