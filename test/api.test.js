const http = require('http');

// Lightweight test runner without heavy test framework dependencies
async function runTests() {
  console.log('--- Starting AECS API Test Suite ---');
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  function request(method, path, body = null, token = null) {
    return new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : null;
      const headers = { 'Content-Type': 'application/json' };
      if (payload) headers['Content-Length'] = Buffer.byteLength(payload);
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const req = http.request({
        hostname: 'localhost',
        port: 5000,
        path,
        method,
        headers
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const json = data ? JSON.parse(data) : {};
            resolve({ status: res.statusCode, data: json });
          } catch (e) {
            resolve({ status: res.statusCode, text: data });
          }
        });
      });

      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  }

  try {
    // 1. Health check
    const health = await request('GET', '/api/health');
    assert(health.status === 200 && health.data.status === 'online', 'Health endpoint reports online status');

    // 2. Auth Login
    const login = await request('POST', '/api/auth/login', {
      email: 'admin@aecs.edu.np',
      password: 'Admin@123'
    });
    assert(login.status === 200 && login.data.token, 'Admin authentication returns JWT token');
    const token = login.data.token;

    // 3. Dashboard summary check
    const dashboard = await request('GET', '/api/dashboard');
    assert(dashboard.status === 200, 'Dashboard endpoint responds with HTTP 200');
    assert(dashboard.data.summary.total_enrollments >= 5, `Dashboard aggregates total enrollments (${dashboard.data.summary.total_enrollments})`);
    assert(dashboard.data.course_stats.length === 4, 'Dashboard returns all 4 courses (IELTS, PTE, Duolingo, German)');

    // 4. Student lookup & deduplication check
    const lookup = await request('GET', '/api/students/lookup?mobile=9841112233');
    assert(lookup.status === 200 && lookup.data.found && lookup.data.student.student_name === 'Bikash Karki', 'Existing student lookup matches by mobile number');

    // 5. Create new enrollment with dynamic batch auto-population & initial payment
    const newEnrollment = await request('POST', '/api/enrollments', {
      student_name: 'Manish Adhikari',
      mobile_number: '9841998877',
      whatsapp_number: '9841998877',
      email: 'manish.adhikari@example.com',
      course: 'IELTS',
      batch_id: 'IELTS-001',
      course_fee: 12500,
      discount: 1500,
      initial_payment_amount: 5000,
      payment_method: 'eSewa',
      send_receipt_email: true
    });

    assert(newEnrollment.status === 201, 'New enrollment created successfully (HTTP 201)');
    const enr = newEnrollment.data;
    assert(enr.student_name === 'Manish Adhikari', 'Enrollment stores student name');
    assert(enr.net_fee === 11000, `Net fee correctly calculated (12500 - 1500 = ${enr.net_fee})`);
    assert(enr.total_paid === 5000, `Total paid updated to ${enr.total_paid}`);
    assert(enr.due_amount === 6000, `Due amount correctly calculated (11000 - 5000 = ${enr.due_amount})`);
    assert(enr.payment_status === 'Partial', `Payment status marked as Partial (${enr.payment_status})`);
    assert(enr.teacher_name === 'Ramesh Sharma', `Batch auto-populates teacher (${enr.teacher_name})`);

    // 6. Record remaining payment and verify receipt generation
    const payment = await request('POST', '/api/payments', {
      enrollment_id: enr.enrollment_id,
      payment_amount: 6000,
      payment_method: 'Bank Transfer',
      remarks: 'Final installment paid',
      send_email: true
    });

    assert(payment.status === 201, 'Second payment recorded successfully');
    assert(payment.data.enrollment.payment_status === 'Paid', 'Enrollment transitions to Paid when due is 0');
    assert(payment.data.enrollment.due_amount === 0, 'Due amount reaches 0');
    assert(payment.data.payment.receipt_no.startsWith('AECS-RCP-'), `Official receipt number generated: ${payment.data.payment.receipt_no}`);

    // 7. Verify email log recorded in virtual outbox
    const emails = await request('GET', '/api/emails');
    assert(emails.status === 200 && emails.data.length > 0, `Email logs stored in outbox (${emails.data.length} logs found)`);

    // 8. Verify Master Class Records aggregation
    const master = await request('GET', '/api/master');
    assert(master.status === 200 && master.data.some(r => r.student_name === 'Manish Adhikari'), 'Master Class Records includes new enrollment');

    // 9. Verify Attendance API
    const attRoster = await request('GET', `/api/attendance?batch_id=${enr.batch_id}`);
    assert(attRoster.status === 200 && attRoster.data.roster.length > 0, 'Attendance roster fetched for active batch');

    const saveAtt = await request('POST', '/api/attendance/batch', {
      batch_id: enr.batch_id,
      date: '2026-08-16',
      records: [
        {
          enrollment_id: enr.enrollment_id,
          student_id: enr.student_id,
          student_name: enr.student_name,
          status: 'Present',
          remarks: 'On time'
        }
      ]
    });
    assert(saveAtt.status === 200 && saveAtt.data.success, 'Attendance saved successfully for batch');

    const attSummary = await request('GET', `/api/attendance/summary?batch_id=${enr.batch_id}`);
    assert(attSummary.status === 200 && attSummary.data.length > 0, 'Attendance summary calculates participation percentage');

    // 10. Verify Mock Test Assessment API
    const mockRes = await request('POST', '/api/mocktests', {
      enrollment_id: enr.enrollment_id,
      course: 'IELTS',
      test_date: '2026-08-16',
      section_1: 7.5,
      section_2: 8.0,
      section_3: 6.5,
      section_4: 7.0,
      overall_score: 7.5,
      teacher_feedback: 'Strong reading comprehension. Maintain writing speed.'
    });
    assert(mockRes.status === 201 && mockRes.data.overall_score === 7.5, 'Mock test recorded with modular scores');

    const updatedEnr = await request('GET', `/api/enrollments/${enr.enrollment_id}`);
    assert(updatedEnr.data.assessment_score.includes('Band 7.5'), 'Student enrollment auto-synced with latest mock test band score');

    console.log(`\nTest Results: ${passed} passed, ${failed} failed.`);
    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

// If invoked directly
if (require.main === module) {
  runTests();
}

module.exports = { runTests };
