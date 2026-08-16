const express = require('express');
const router = express.Router();
const { db, getNextId, recalculateEnrollmentFinancials, getSetting } = require('../db');
const { sendReceiptEmail, generateReceiptEmail, formatMoney } = require('../receiptService');

// GET /api/payments
router.get('/', (req, res) => {
  const { search, course, payment_method, start_date, end_date, sort_by = 'created_at', order = 'DESC' } = req.query;

  let query = 'SELECT * FROM payments';
  const conditions = [];
  const params = [];

  if (course && course !== 'All') {
    conditions.push('course = ?');
    params.push(course);
  }
  if (payment_method && payment_method !== 'All') {
    conditions.push('payment_method = ?');
    params.push(payment_method);
  }
  if (start_date) {
    conditions.push('payment_date >= ?');
    params.push(start_date);
  }
  if (end_date) {
    conditions.push('payment_date <= ?');
    params.push(end_date);
  }
  if (search) {
    conditions.push('(receipt_no LIKE ? OR student_name LIKE ? OR student_id LIKE ? OR enrollment_id LIKE ? OR email LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term, term, term);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  const validSortCols = ['created_at', 'payment_date', 'payment_amount', 'receipt_no'];
  const sortCol = validSortCols.includes(sort_by) ? sort_by : 'created_at';
  const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  query += ` ORDER BY ${sortCol} ${sortOrder}`;

  const payments = db.prepare(query).all(...params);
  res.json(payments);
});

// GET /api/payments/:receipt_no
router.get('/:receipt_no', (req, res) => {
  const payment = db.prepare('SELECT * FROM payments WHERE receipt_no = ?').get(req.params.receipt_no);
  if (!payment) return res.status(404).json({ error: 'Receipt not found' });

  const emailPreview = generateReceiptEmail(payment);
  const enrollment = db.prepare('SELECT * FROM enrollments WHERE enrollment_id = ?').get(payment.enrollment_id);

  res.json({
    payment,
    emailPreview,
    enrollment
  });
});

// POST /api/payments
router.post('/', async (req, res) => {
  try {
    const { enrollment_id, payment_amount, payment_method, payment_date, remarks, send_email = true } = req.body;

    if (!enrollment_id) return res.status(400).json({ error: 'Enrollment ID is required' });

    const amount = Number(payment_amount);
    if (isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Enter a valid positive payment amount' });
    }

    if (!payment_method) {
      return res.status(400).json({ error: 'Payment Method is required' });
    }

    const enrollment = db.prepare('SELECT * FROM enrollments WHERE enrollment_id = ?').get(enrollment_id);
    if (!enrollment) {
      return res.status(404).json({ error: 'Enrollment record not found' });
    }

    const currentDue = Number(enrollment.due_amount) || 0;
    if (amount - currentDue > 0.009) {
      return res.status(400).json({
        error: `Payment amount (${formatMoney(amount)}) exceeds current outstanding due balance of ${formatMoney(currentDue)}`
      });
    }

    const payDate = payment_date || new Date().toISOString().split('T')[0];
    const rcpPrefix = getSetting('Receipt Prefix', 'AECS-RCP-');
    const rcpPad = parseInt(getSetting('Receipt Pad', '5'), 10);
    const receipt_no = getNextId('RECEIPT', rcpPrefix, rcpPad);

    const totalBefore = Number(enrollment.total_paid) || 0;
    const totalAfter = totalBefore + amount;
    const dueAfter = Math.max(0, Number(enrollment.net_fee) - totalAfter);

    const paymentRecord = {
      receipt_no,
      payment_date: payDate,
      enrollment_id: enrollment.enrollment_id,
      student_id: enrollment.student_id,
      student_name: enrollment.student_name,
      course: enrollment.course,
      level: enrollment.level || '',
      batch_name: enrollment.batch_name || '',
      batch_id: enrollment.batch_id || '',
      teacher_name: enrollment.teacher_name || '',
      class_time: enrollment.class_time || '',
      course_fee: Number(enrollment.course_fee) || 0,
      discount: Number(enrollment.discount) || 0,
      net_fee: Number(enrollment.net_fee) || 0,
      payment_amount: amount,
      total_paid_after: totalAfter,
      due_amount_after: dueAfter,
      payment_method: String(payment_method).trim(),
      email: String(enrollment.email || '').trim().toLowerCase(),
      source_sheet: enrollment.course,
      remarks: String(remarks || '').trim()
    };

    db.prepare(`
      INSERT INTO payments (
        receipt_no, payment_date, enrollment_id, student_id, student_name,
        course, level, batch_name, batch_id, teacher_name, class_time,
        course_fee, discount, net_fee, payment_amount, total_paid_after, due_amount_after,
        payment_method, email, receipt_email_status, email_sent_date, source_sheet, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      receipt_no,
      payDate,
      paymentRecord.enrollment_id,
      paymentRecord.student_id,
      paymentRecord.student_name,
      paymentRecord.course,
      paymentRecord.level,
      paymentRecord.batch_name,
      paymentRecord.batch_id,
      paymentRecord.teacher_name,
      paymentRecord.class_time,
      paymentRecord.course_fee,
      paymentRecord.discount,
      paymentRecord.net_fee,
      paymentRecord.payment_amount,
      paymentRecord.total_paid_after,
      paymentRecord.due_amount_after,
      paymentRecord.payment_method,
      paymentRecord.email,
      'PENDING',
      null,
      paymentRecord.source_sheet,
      paymentRecord.remarks
    );

    let emailStatus = 'RECORDED';
    let sentDate = null;
    let emailError = null;

    if (send_email && paymentRecord.email) {
      try {
        await sendReceiptEmail(paymentRecord);
        emailStatus = 'SENT';
        sentDate = new Date().toISOString().replace('T', ' ').substring(0, 19);
        db.prepare('UPDATE payments SET receipt_email_status = ?, email_sent_date = ? WHERE receipt_no = ?').run(
          'SENT', sentDate, receipt_no
        );
      } catch (err) {
        console.error('Payment receipt email dispatch failed:', err);
        emailStatus = 'FAILED';
        emailError = err.message;
        db.prepare('UPDATE payments SET receipt_email_status = ? WHERE receipt_no = ?').run('FAILED', receipt_no);
      }
    }

    db.prepare(`
      UPDATE enrollments
      SET last_receipt_no = ?, last_receipt_sent_date = ?, updated_at = CURRENT_TIMESTAMP
      WHERE enrollment_id = ?
    `).run(receipt_no, sentDate, enrollment_id);

    const updatedEnrollment = recalculateEnrollmentFinancials(enrollment_id);
    const createdPayment = db.prepare('SELECT * FROM payments WHERE receipt_no = ?').get(receipt_no);

    res.status(201).json({
      payment: createdPayment,
      enrollment: updatedEnrollment,
      email_status: emailStatus,
      email_error: emailError
    });
  } catch (err) {
    console.error('Error processing payment:', err);
    res.status(500).json({ error: 'Failed to record payment', details: err.message });
  }
});

// POST /api/payments/:receipt_no/resend
router.post('/:receipt_no/resend', async (req, res) => {
  try {
    const payment = db.prepare('SELECT * FROM payments WHERE receipt_no = ?').get(req.params.receipt_no);
    if (!payment) return res.status(404).json({ error: 'Payment receipt not found' });

    const overrideEmail = req.body.email;
    if (overrideEmail) {
      payment.email = String(overrideEmail).trim().toLowerCase();
    }

    if (!payment.email) {
      return res.status(400).json({ error: 'Valid student email address is required to dispatch receipt' });
    }

    await sendReceiptEmail(payment);
    const sentDate = new Date().toISOString().replace('T', ' ').substring(0, 19);

    db.prepare('UPDATE payments SET receipt_email_status = ?, email_sent_date = ? WHERE receipt_no = ?').run(
      'SENT', sentDate, payment.receipt_no
    );

    db.prepare('UPDATE enrollments SET last_receipt_sent_date = ? WHERE enrollment_id = ?').run(
      sentDate, payment.enrollment_id
    );

    res.json({
      success: true,
      message: `Receipt ${payment.receipt_no} emailed successfully to ${payment.email}`,
      sent_date: sentDate
    });
  } catch (err) {
    console.error('Error resending receipt email:', err);
    res.status(500).json({ error: 'Failed to resend receipt email', details: err.message });
  }
});

// DELETE /api/payments/:receipt_no
router.delete('/:receipt_no', (req, res) => {
  const payment = db.prepare('SELECT * FROM payments WHERE receipt_no = ?').get(req.params.receipt_no);
  if (!payment) return res.status(404).json({ error: 'Payment not found' });

  const enrollment_id = payment.enrollment_id;
  db.prepare('DELETE FROM payments WHERE receipt_no = ?').run(payment.receipt_no);

  const updatedEnrollment = recalculateEnrollmentFinancials(enrollment_id);
  res.json({ success: true, enrollment: updatedEnrollment });
});

module.exports = router;
