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

async function fixSairaEnrollment() {
  console.log('=== RESTORING PROGRAM ENROLLMENT FOR SAIRA FATHIMA T I (STU-SU CHL-26-188) ===');
  const studentId = 'STU-SU CHL-26-188';

  const existingPens = await frappeJson(
    `/api/resource/Program Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'program', 'student_batch_name', 'custom_plan', 'custom_fee_structure']))}`
  );

  if (existingPens.data && existingPens.data.length > 0) {
    console.log('Active Program Enrollment already exists:', JSON.stringify(existingPens.data));
    return;
  }

  const stuDoc = await frappeJson(`/api/resource/Student/${encodeURIComponent(studentId)}`);
  const origSrr = stuDoc.data?.custom_srr_id || '188';
  console.log(`Original custom_srr_id on ${studentId}: ${origSrr}`);

  // Temporarily set custom_srr_id to '188-CHL' so PEN and CEN autoname do not collide
  // with FAYZA V SHAMEER's PEN-10th-Chullickal 26-27-188 / CEN-...-188.
  await frappeJson(`/api/resource/Student/${encodeURIComponent(studentId)}`, {
    method: 'PUT',
    body: JSON.stringify({ custom_srr_id: '188-CHL' })
  });
  console.log(`Temporarily set ${studentId}.custom_srr_id = 188-CHL`);

  let createdPenName = null;
  try {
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

    const penPayload = {
      docstatus: 0,
      student: studentId,
      custom_student_srr: '188-CHL',
      student_name: 'SAIRA FATHIMA T I',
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

    const created = await frappeJson('/api/resource/Program Enrollment', {
      method: 'POST',
      body: JSON.stringify(penPayload)
    });
    createdPenName = created.data?.name;
    console.log('Created draft PEN:', createdPenName);
    await sleep(300);

    const submitted = await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent(createdPenName)}`, {
      method: 'PUT',
      body: JSON.stringify({ docstatus: 1 })
    });
    console.log('Submitted PEN:', submitted.data?.name, 'docstatus:', submitted.data?.docstatus);
    await sleep(300);

    // Ensure Course Enrollments have custom_batch_name set
    const ces = await frappeJson(
      `/api/resource/Course Enrollment?filters=${encodeURIComponent(JSON.stringify([['program_enrollment', '=', createdPenName]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'course', 'custom_batch_name']))}&limit_page_length=50`
    );
    console.log(`Auto-created Course Enrollments: ${(ces.data || []).length}`);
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

  // Final verification read-back
  console.log('\n=== VERIFICATION READ-BACK ===');
  const verStu = await frappeJson(`/api/resource/Student/${encodeURIComponent(studentId)}`);
  console.log('Saira Student:', JSON.stringify({
    name: verStu.data?.name,
    student_name: verStu.data?.student_name,
    custom_srr_id: verStu.data?.custom_srr_id,
    custom_branch: verStu.data?.custom_branch,
    enabled: verStu.data?.enabled
  }));

  const verPen = await frappeJson(
    `/api/resource/Program Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId], ['docstatus', '=', 1]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'program', 'student_batch_name', 'academic_year', 'custom_plan', 'custom_fee_structure', 'custom_no_of_instalments', 'custom_student_srr']))}`
  );
  console.log('Saira Active PEN:', JSON.stringify(verPen.data));

  const verCes = await frappeJson(
    `/api/resource/Course Enrollment?filters=${encodeURIComponent(JSON.stringify([['student', '=', studentId]]))}&fields=${encodeURIComponent(JSON.stringify(['name', 'course', 'program_enrollment', 'custom_batch_name']))}&limit_page_length=50`
  );
  console.log('Saira Course Enrollments count:', (verCes.data || []).length);

  const verFayzaPen = await frappeJson(`/api/resource/Program Enrollment/${encodeURIComponent('PEN-10th-Chullickal 26-27-188')}`);
  console.log('Fayza PEN untouched:', JSON.stringify({
    name: verFayzaPen.data?.name,
    student: verFayzaPen.data?.student,
    student_name: verFayzaPen.data?.student_name,
    docstatus: verFayzaPen.data?.docstatus
  }));
}

fixSairaEnrollment().catch(err => {
  console.error('FIX FAILED:', err);
  process.exit(1);
});
