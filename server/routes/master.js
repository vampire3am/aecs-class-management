const express = require('express');
const router = express.Router();
const { db, recalculateEnrollmentFinancials } = require('../db');
const { sendReceiptEmail } = require('../receiptService');

// GET /api/master
router.get('/', (req, res) => {
  const { course, level, batch_id, payment_status, class_status, exam_booked, search, sort_by = 'created_at', order = 'DESC' } = req.query;

  let query = 'SELECT * FROM enrollments';
  const conditions = [];
  const params = [];

  if (course && course !== 'All') {
    conditions.push('course = ?');
    params.push(course);
  }
  if (level && level !== 'All') {
    conditions.push('level = ?');
    params.push(level);
  }
  if (batch_id) {
    conditions.push('batch_id = ?');
    params.push(batch_id);
  }
  if (payment_status && payment_status !== 'All') {
    conditions.push('lower(payment_status) = ?');
    params.push(payment_status.toLowerCase());
  }
  if (class_status && class_status !== 'All') {
    conditions.push('lower(class_status) = ?');
    params.push(class_status.toLowerCase());
  }
  if (exam_booked && exam_booked !== 'All') {
    conditions.push('exam_booked = ?');
    params.push(exam_booked);
  }
  if (search) {
    conditions.push('(student_name LIKE ? OR enrollment_id LIKE ? OR student_id LIKE ? OR email LIKE ? OR mobile_number LIKE ? OR batch_name LIKE ? OR teacher_name LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term, term, term, term, term);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  const validSortCols = ['created_at', 'enrollment_date', 'student_name', 'course', 'net_fee', 'total_paid', 'due_amount', 'last_receipt_sent_date'];
  const sortCol = validSortCols.includes(sort_by) ? sort_by : 'created_at';
  const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  query += ` ORDER BY ${sortCol} ${sortOrder}`;

  const records = db.prepare(query).all(...params);

  // Map to Master sheet representation
  const enriched = records.map(r => {
    const latestPayment = db.prepare('SELECT * FROM payments WHERE enrollment_id = ? ORDER BY payment_date DESC, created_at DESC LIMIT 1').get(r.enrollment_id);
    return {
      ...r,
      latest_payment: latestPayment || null,
      email_status: latestPayment ? latestPayment.receipt_email_status : (r.last_receipt_no ? 'SENT' : 'NO PAYMENT'),
      email_sent_at: latestPayment ? latestPayment.email_sent_date : r.last_receipt_sent_date
    };
  });

  res.json(enriched);
});

// POST /api/master/send-receipt
router.post('/send-receipt', async (req, res) => {
  try {
    const { enrollment_id } = req.body;
    if (!enrollment_id) return res.status(400).json({ error: 'Enrollment ID is required' });

    const enrollment = db.prepare('SELECT * FROM enrollments WHERE enrollment_id = ?').get(enrollment_id);
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });

    if (!enrollment.email) {
      return res.status(400).json({ error: 'Student does not have a valid email address configured' });
    }

    const latestPayment = db.prepare('SELECT * FROM payments WHERE enrollment_id = ? ORDER BY payment_date DESC, created_at DESC LIMIT 1').get(enrollment_id);
    if (!latestPayment) {
      return res.status(400).json({ error: 'No payments found for this enrollment. Record a payment first.' });
    }

    // Send latest payment receipt
    const paymentData = {
      ...latestPayment,
      email: enrollment.email
    };

    await sendReceiptEmail(paymentData);
    const sentDate = new Date().toISOString().replace('T', ' ').substring(0, 19);

    db.prepare('UPDATE payments SET receipt_email_status = ?, email_sent_date = ? WHERE receipt_no = ?').run(
      'SENT', sentDate, latestPayment.receipt_no
    );

    db.prepare('UPDATE enrollments SET last_receipt_sent_date = ?, last_receipt_no = ? WHERE enrollment_id = ?').run(
      sentDate, latestPayment.receipt_no, enrollment_id
    );

    res.json({
      success: true,
      message: `Receipt ${latestPayment.receipt_no} sent successfully to ${enrollment.email}`,
      receipt_no: latestPayment.receipt_no,
      sent_date: sentDate
    });
  } catch (err) {
    console.error('Error sending receipt from Master:', err);
    res.status(500).json({ error: 'Failed to send receipt', details: err.message });
  }
});

// POST /api/master/refresh
router.post('/refresh', (req, res) => {
  try {
    const enrollments = db.prepare('SELECT enrollment_id FROM enrollments').all();
    for (const e of enrollments) {
      recalculateEnrollmentFinancials(e.enrollment_id);
    }
    res.json({ success: true, count: enrollments.length, message: `Refreshed ${enrollments.length} class records.` });
  } catch (err) {
    console.error('Error refreshing master records:', err);
    res.status(500).json({ error: 'Failed to refresh master records', details: err.message });
  }
});

module.exports = router;
