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

async function frappeFetch(path, options = {}, retries = 4) {
  for (let attempt = 0; ; attempt++) {
    try {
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
    } catch (err) {
      const isSocketErr =
        err instanceof TypeError ||
        err?.cause?.code === 'UND_ERR_SOCKET' ||
        err?.code === 'UND_ERR_SOCKET';
      if (!isSocketErr || attempt >= retries) throw err;
      const delayMs = 800 * (attempt + 1);
      console.log(`Transient fetch error on ${path} (attempt ${attempt + 1}/${retries}), retrying in ${delayMs}ms...`);
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
}

async function convertLikha() {
  const studentId = 'STU-SU EDPLY-26-013';
  const customerName = 'Likha K Nair';
  const studentEmail = 'likhaknair@gmail.com';
  const company = 'Smart Up Edappally';
  const debitTo = 'Debtors - SU EDPLY';
  const incomeAccount = 'Sales - SU EDPLY';
  const costCenter = 'Main - SU EDPLY';
  const itemCode = '10th CBSE Tuition Fee';

  const oldPeNames = [
    'ACC-PAY-2026-05905-1',
    'ACC-PAY-2026-06458',
    'ACC-PAY-2026-09056'
  ];
  const oldSinvNames = [
    'ACC-SINV-2026-10025-1',
    'ACC-SINV-2026-10026',
    'ACC-SINV-2026-10027',
    'ACC-SINV-2026-10028'
  ];
  const oldSoName = 'SAL-ORD-2026-01371';

  // Step 1: Fetch & Cancel the 3 active Payment Entries
  console.log('Step 1: Fetching & cancelling active Payment Entries...');
  const oldPeDocs = {};
  for (const peName of oldPeNames) {
    const peDoc = (await frappeFetch(`/api/resource/Payment Entry/${encodeURIComponent(peName)}`)).data;
    oldPeDocs[peName] = peDoc;
    if (peDoc.docstatus === 1) {
      await frappeFetch(`/api/resource/Payment Entry/${encodeURIComponent(peName)}`, {
        method: 'PUT',
        body: JSON.stringify({ docstatus: 2 })
      });
      console.log('Cancelled PE:', peName);
    } else {
      console.log('PE already docstatus =', peDoc.docstatus, peName);
    }
  }

  // Step 2: Cancel the 4 active Sales Invoices
  console.log('Step 2: Cancelling active Sales Invoices...');
  for (const sinvName of oldSinvNames) {
    const sinvDoc = (await frappeFetch(`/api/resource/Sales Invoice/${encodeURIComponent(sinvName)}`)).data;
    if (sinvDoc.docstatus === 1) {
      await frappeFetch(`/api/resource/Sales Invoice/${encodeURIComponent(sinvName)}`, {
        method: 'PUT',
        body: JSON.stringify({ docstatus: 2 })
      });
      console.log('Cancelled SINV:', sinvName);
    } else {
      console.log('SINV already docstatus =', sinvDoc.docstatus, sinvName);
    }
  }

  // Step 3: Cancel old Sales Order & create amended ₹28,000 Sales Order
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

  console.log('Creating amended ₹28,000 Sales Order...');
  const newSoPayload = {
    doctype: 'Sales Order',
    amended_from: oldSoName,
    customer: customerName,
    student: studentId,
    company,
    custom_academic_year: oldSoDoc.custom_academic_year || '2026-2027',
    transaction_date: oldSoDoc.transaction_date || '2026-05-15',
    delivery_date: oldSoDoc.delivery_date || '2026-05-15',
    order_type: 'Sales',
    custom_plan: 'Advanced',
    custom_no_of_instalments: '4',
    docstatus: 1,
    items: [
      {
        item_code: itemCode,
        item_name: itemCode,
        qty: 4,
        rate: 7000, // 4 * 7000 = 28000
        cost_center: costCenter
      }
    ],
    payment_schedule: [
      { due_date: '2026-05-15', payment_amount: 10300, invoice_portion: 0 },
      { due_date: '2026-08-15', payment_amount: 7400, invoice_portion: 0 },
      { due_date: '2026-11-15', payment_amount: 7400, invoice_portion: 0 },
      { due_date: '2027-02-15', payment_amount: 2900, invoice_portion: 0 }
    ]
  };

  const newSo = (await frappeFetch('/api/resource/Sales Order', {
    method: 'POST',
    body: JSON.stringify(newSoPayload)
  })).data;
  console.log('Created & submitted SO:', newSo.name, 'grand_total:', newSo.grand_total);
  const soDetail = newSo.items[0].name;

  // Step 4: Create & submit 4 new Sales Invoices (10300, 7400, 7400, 2900)
  console.log('Step 4: Creating 4 new Sales Invoices...');
  const schedule = [
    { posting: '2026-05-15', due: '2026-05-15', rate: 10300, label: 'Q1' },
    { posting: '2026-06-15', due: '2026-08-15', rate: 7400, label: 'Q2' },
    { posting: '2026-06-15', due: '2026-11-15', rate: 7400, label: 'Q3' },
    { posting: '2026-06-15', due: '2027-02-15', rate: 2900, label: 'Q4' }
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
      posting_date: item.posting,
      set_posting_time: 1,
      posting_time: '00:00:00',
      due_date: item.due,
      debit_to: debitTo,
      docstatus: 1,
      items: [
        {
          item_code: itemCode,
          item_name: itemCode,
          description: `${item.label} - ${itemCode}`,
          qty: 1,
          rate: item.rate,
          amount: item.rate,
          income_account: incomeAccount,
          cost_center: costCenter,
          sales_order: newSo.name,
          so_detail: soDetail
        }
      ]
    };

    const invData = (await frappeFetch('/api/resource/Sales Invoice', {
      method: 'POST',
      body: JSON.stringify(invPayload)
    })).data;
    createdInvoices.push(invData);
    console.log(`Created ${item.label}: ${invData.name} | posting: ${invData.posting_date} | due: ${invData.due_date} | amount: ${invData.grand_total}`);
  }

  // Step 5: Re-create 3 Payment Entries preserving EXACT posting_date, mode_of_payment, paid_to, reference_no, reference_date
  console.log('Step 5: Re-creating 3 Payment Entries with original dates and modes...');

  const buildPePayload = (oldPeName, targetInv, outstandingBefore, allocatedAmount) => {
    const oldPe = oldPeDocs[oldPeName];
    const payload = {
      doctype: 'Payment Entry',
      amended_from: oldPeName,
      payment_type: oldPe.payment_type,
      posting_date: oldPe.posting_date,
      company: oldPe.company,
      party_type: oldPe.party_type,
      party: oldPe.party,
      paid_from: oldPe.paid_from,
      paid_to: oldPe.paid_to,
      paid_amount: oldPe.paid_amount,
      received_amount: oldPe.received_amount,
      target_exchange_rate: 1,
      source_exchange_rate: 1,
      docstatus: 1,
      references: [
        {
          reference_doctype: 'Sales Invoice',
          reference_name: targetInv.name,
          due_date: targetInv.due_date,
          total_amount: targetInv.grand_total,
          outstanding_amount: outstandingBefore,
          allocated_amount: allocatedAmount
        }
      ]
    };
    if (oldPe.mode_of_payment) payload.mode_of_payment = oldPe.mode_of_payment;
    if (oldPe.reference_no) payload.reference_no = oldPe.reference_no;
    if (oldPe.reference_date) payload.reference_date = oldPe.reference_date;
    return payload;
  };

  // PE 1: ACC-PAY-2026-05905-1 (₹5,000, 2026-05-15, mode unset, Cash - SU EDPLY) -> Q1
  const pe1 = (await frappeFetch('/api/resource/Payment Entry', {
    method: 'POST',
    body: JSON.stringify(buildPePayload('ACC-PAY-2026-05905-1', createdInvoices[0], 10300, 5000))
  })).data;
  console.log('Created PE 1:', pe1.name, '| date:', pe1.posting_date, '| mode:', pe1.mode_of_payment ?? '(unset)', '| paid_to:', pe1.paid_to, '| amount:', pe1.paid_amount);

  // PE 2: ACC-PAY-2026-06458 (₹5,300, 2026-07-07, UPI) -> Q1
  const pe2 = (await frappeFetch('/api/resource/Payment Entry', {
    method: 'POST',
    body: JSON.stringify(buildPePayload('ACC-PAY-2026-06458', createdInvoices[0], 5300, 5300))
  })).data;
  console.log('Created PE 2:', pe2.name, '| date:', pe2.posting_date, '| mode:', pe2.mode_of_payment ?? '(unset)', '| paid_to:', pe2.paid_to, '| amount:', pe2.paid_amount);

  // PE 3: ACC-PAY-2026-09056 (₹7,400, 2026-09-22, UPI) -> Q2
  const pe3 = (await frappeFetch('/api/resource/Payment Entry', {
    method: 'POST',
    body: JSON.stringify(buildPePayload('ACC-PAY-2026-09056', createdInvoices[1], 7400, 7400))
  })).data;
  console.log('Created PE 3:', pe3.name, '| date:', pe3.posting_date, '| mode:', pe3.mode_of_payment ?? '(unset)', '| paid_to:', pe3.paid_to, '| amount:', pe3.paid_amount);

  console.log('\n--- LIKHA K NAIR CONVERSION COMPLETE ---');
}

convertLikha().catch(err => {
  console.error('CONVERSION FAILED:', err);
  process.exit(1);
});
