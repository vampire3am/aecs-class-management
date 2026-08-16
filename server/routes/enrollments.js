const express = require('express');
const router = express.Router();
const { db, getNextId, findExistingStudent, recalculateEnrollmentFinancials, getSetting } = require('../db');
const { sendReceiptEmail } = require('../receiptService');

// GET /api/enrollments
router.get('/', (req, res) => {
  const { course, batch_id, payment_status, class_status, search, sort_by = 'created_at', order = 'DESC' } = req.query;

  let query = 'SELECT * FROM enrollments';
  const conditions = [];
  const params = [];

  if (course && course !== 'All') {
    conditions.push('course = ?');
    params.push(course);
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
  if (search) {
    conditions.push('(student_name LIKE ? OR enrollment_id LIKE ? OR student_id LIKE ? OR email LIKE ? OR mobile_number LIKE ? OR batch_name LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term, term, term, term);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  const validSortCols = ['created_at', 'enrollment_date', 'student_name', 'course_fee', 'due_amount', 'total_paid'];
  const sortCol = validSortCols.includes(sort_by) ? sort_by : 'created_at';
  const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  query += ` ORDER BY ${sortCol} ${sortOrder}`;

  const enrollments = db.prepare(query).all(...params);
  res.json(enrollments);
});

// GET /api/enrollments/:id
router.get('/:id', (req, res) => {
  const enrollment = db.prepare('SELECT * FROM enrollments WHERE enrollment_id = ?').get(req.params.id);
  if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });

  const payments = db.prepare('SELECT * FROM payments WHERE enrollment_id = ? ORDER BY payment_date DESC, created_at DESC').all(enrollment.enrollment_id);
  const student = db.prepare('SELECT * FROM students WHERE student_id = ?').get(enrollment.student_id);

  res.json({
    ...enrollment,
    payments,
    student
  });
});

// POST /api/enrollments
router.post('/', async (req, res) => {
  try {
    const {
      student_name, mobile_number, whatsapp_number, email, address,
      course, level, batch_id, batch_name, class_time, teacher_name,
      class_mode, enrollment_date, start_date, expected_end_date,
      course_fee, discount, class_status, exam_booked, exam_date,
      assessment_score, remarks,
      // Optional initial payment
      initial_payment_amount, payment_method, send_receipt_email
    } = req.body;

    if (!student_name || !course) {
      return res.status(400).json({ error: 'Student Name and Course are required' });
    }

    // 1. Resolve Student ID
    let student = null;
    if (email || mobile_number) {
      student = findExistingStudent(email, mobile_number);
    }

    let student_id = student ? student.student_id : null;
    if (!student_id) {
      const stuPrefix = getSetting('Student ID Prefix', 'AECS-STU-');
      const stuPad = parseInt(getSetting('Student Pad', '4'), 10);
      student_id = getNextId('STUDENT', stuPrefix, stuPad);

      db.prepare(`
        INSERT INTO students (student_id, student_name, mobile_number, whatsapp_number, email, address)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        student_id,
        String(student_name).trim(),
        String(mobile_number || '').trim(),
        String(whatsapp_number || mobile_number || '').trim(),
        String(email || '').trim().toLowerCase(),
        String(address || '').trim()
      );
    }

    // 2. Resolve Batch details if batch selected
    let resolvedBatchId = batch_id || null;
    let resolvedBatchName = batch_name || '';
    let resolvedTeacher = teacher_name || '';
    let resolvedTime = class_time || '';
    let resolvedMode = class_mode || 'Physical';
    let resolvedStart = start_date || null;
    let resolvedEnd = expected_end_date || null;
    let resolvedLevel = level || '';

    if (resolvedBatchId) {
      const b = db.prepare('SELECT * FROM batches WHERE batch_id = ?').get(resolvedBatchId);
      if (b) {
        resolvedBatchName = b.batch_name;
        if (!resolvedTeacher) resolvedTeacher = b.teacher_name;
        if (!resolvedTime) resolvedTime = b.class_time;
        if (!class_mode) resolvedMode = b.class_mode;
        if (!resolvedStart) resolvedStart = b.start_date;
        if (!resolvedEnd) resolvedEnd = b.expected_end_date;
        if (!resolvedLevel && b.level) resolvedLevel = b.level;
      }
    } else if (resolvedBatchName) {
      const b = db.prepare('SELECT * FROM batches WHERE batch_name = ?').get(resolvedBatchName);
      if (b) {
        resolvedBatchId = b.batch_id;
        if (!resolvedTeacher) resolvedTeacher = b.teacher_name;
        if (!resolvedTime) resolvedTime = b.class_time;
        if (!class_mode) resolvedMode = b.class_mode;
        if (!resolvedStart) resolvedStart = b.start_date;
        if (!resolvedEnd) resolvedEnd = b.expected_end_date;
        if (!resolvedLevel && b.level) resolvedLevel = b.level;
      }
    }

    // 3. Resolve Fees
    let parsedFee = Number(course_fee);
    if (isNaN(parsedFee) || parsedFee <= 0) {
      const defaultFee = Number(getSetting(`${course} Default Fee`, '0'));
      parsedFee = defaultFee > 0 ? defaultFee : 0;
    }
    const parsedDiscount = Math.max(0, Number(discount) || 0);
    const netFee = Math.max(0, parsedFee - parsedDiscount);

    // 4. Generate Enrollment ID
    const enrPrefix = getSetting('Enrollment ID Prefix', 'AECS-ENR-');
    const enrPad = parseInt(getSetting('Enrollment Pad', '4'), 10);
    const enrollment_id = getNextId('ENROLLMENT', enrPrefix, enrPad);

    const enrollDate = enrollment_date || new Date().toISOString().split('T')[0];

    db.prepare(`
      INSERT INTO enrollments (
        enrollment_id, student_id, student_name, mobile_number, whatsapp_number, email,
        course, level, batch_id, batch_name, class_time, teacher_name, class_mode,
        enrollment_date, start_date, expected_end_date, course_fee, discount, net_fee,
        total_paid, due_amount, payment_status, class_status, exam_booked, exam_date,
        assessment_score, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      enrollment_id,
      student_id,
      String(student_name).trim(),
      String(mobile_number || '').trim(),
      String(whatsapp_number || mobile_number || '').trim(),
      String(email || '').trim().toLowerCase(),
      String(course).trim(),
      resolvedLevel,
      resolvedBatchId,
      resolvedBatchName,
      resolvedTime,
      resolvedTeacher,
      resolvedMode,
      enrollDate,
      resolvedStart,
      resolvedEnd,
      parsedFee,
      parsedDiscount,
      netFee,
      0,
      netFee,
      netFee > 0 ? 'Due' : 'Paid',
      class_status || 'Active',
      exam_booked || 'No',
      exam_date || null,
      assessment_score || '',
      remarks || ''
    );

    // 5. Handle initial payment if provided
    let paymentResult = null;
    const initialAmount = Number(initial_payment_amount) || 0;
    if (initialAmount > 0) {
      if (initialAmount > netFee) {
        return res.status(400).json({ error: `Payment amount (${initialAmount}) exceeds net fee (${netFee})` });
      }

      const rcpPrefix = getSetting('Receipt Prefix', 'AECS-RCP-');
      const rcpPad = parseInt(getSetting('Receipt Pad', '5'), 10);
      const receipt_no = getNextId('RECEIPT', rcpPrefix, rcpPad);
      const paymentDate = new Date().toISOString().split('T')[0];
      const dueAfter = Math.max(0, netFee - initialAmount);

      const paymentRecord = {
        receipt_no,
        payment_date: paymentDate,
        enrollment_id,
        student_id,
        student_name: String(student_name).trim(),
        course: String(course).trim(),
        level: resolvedLevel,
        batch_name: resolvedBatchName,
        batch_id: resolvedBatchId,
        teacher_name: resolvedTeacher,
        class_time: resolvedTime,
        course_fee: parsedFee,
        discount: parsedDiscount,
        net_fee: netFee,
        payment_amount: initialAmount,
        total_paid_after: initialAmount,
        due_amount_after: dueAfter,
        payment_method: payment_method || 'Cash',
        email: String(email || '').trim().toLowerCase(),
        source_sheet: course,
        remarks: 'Initial enrollment payment'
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
        paymentDate,
        enrollment_id,
        student_id,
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

      if (send_receipt_email && paymentRecord.email) {
        try {
          await sendReceiptEmail(paymentRecord);
          emailStatus = 'SENT';
          sentDate = new Date().toISOString().replace('T', ' ').substring(0, 19);
          db.prepare('UPDATE payments SET receipt_email_status = ?, email_sent_date = ? WHERE receipt_no = ?').run(
            'SENT', sentDate, receipt_no
          );
        } catch (mailErr) {
          console.error('Initial payment receipt email error:', mailErr);
          emailStatus = 'FAILED';
          db.prepare('UPDATE payments SET receipt_email_status = ? WHERE receipt_no = ?').run('FAILED', receipt_no);
        }
      }

      db.prepare(`
        UPDATE enrollments
        SET last_receipt_no = ?, last_receipt_sent_date = ?, updated_at = CURRENT_TIMESTAMP
        WHERE enrollment_id = ?
      `).run(receipt_no, sentDate, enrollment_id);

      recalculateEnrollmentFinancials(enrollment_id);
    }

    const created = db.prepare('SELECT * FROM enrollments WHERE enrollment_id = ?').get(enrollment_id);
    res.status(201).json(created);
  } catch (err) {
    console.error('Error creating enrollment:', err);
    res.status(500).json({ error: 'Failed to create enrollment', details: err.message });
  }
});

// PUT /api/enrollments/:id
router.put('/:id', (req, res) => {
  try {
    const enrollment_id = req.params.id;
    const existing = db.prepare('SELECT * FROM enrollments WHERE enrollment_id = ?').get(enrollment_id);
    if (!existing) return res.status(404).json({ error: 'Enrollment not found' });

    const {
      student_name, mobile_number, whatsapp_number, email,
      course, level, batch_id, batch_name, class_time, teacher_name,
      class_mode, enrollment_date, start_date, expected_end_date,
      course_fee, discount, class_status, exam_booked, exam_date,
      assessment_score, remarks
    } = req.body;

    const newFee = course_fee !== undefined ? Number(course_fee) : existing.course_fee;
    const newDiscount = discount !== undefined ? Math.max(0, Number(discount)) : existing.discount;

    db.prepare(`
      UPDATE enrollments
      SET student_name = ?, mobile_number = ?, whatsapp_number = ?, email = ?,
          course = ?, level = ?, batch_id = ?, batch_name = ?, class_time = ?,
          teacher_name = ?, class_mode = ?, enrollment_date = ?, start_date = ?,
          expected_end_date = ?, course_fee = ?, discount = ?, class_status = ?,
          exam_booked = ?, exam_date = ?, assessment_score = ?, remarks = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE enrollment_id = ?
    `).run(
      student_name !== undefined ? String(student_name).trim() : existing.student_name,
      mobile_number !== undefined ? String(mobile_number).trim() : existing.mobile_number,
      whatsapp_number !== undefined ? String(whatsapp_number).trim() : existing.whatsapp_number,
      email !== undefined ? String(email).trim().toLowerCase() : existing.email,
      course || existing.course,
      level !== undefined ? level : existing.level,
      batch_id !== undefined ? batch_id : existing.batch_id,
      batch_name !== undefined ? batch_name : existing.batch_name,
      class_time !== undefined ? class_time : existing.class_time,
      teacher_name !== undefined ? teacher_name : existing.teacher_name,
      class_mode !== undefined ? class_mode : existing.class_mode,
      enrollment_date || existing.enrollment_date,
      start_date !== undefined ? start_date : existing.start_date,
      expected_end_date !== undefined ? expected_end_date : existing.expected_end_date,
      newFee,
      newDiscount,
      class_status || existing.class_status,
      exam_booked !== undefined ? exam_booked : existing.exam_booked,
      exam_date !== undefined ? exam_date : existing.exam_date,
      assessment_score !== undefined ? assessment_score : existing.assessment_score,
      remarks !== undefined ? remarks : existing.remarks,
      enrollment_id
    );

    const updated = recalculateEnrollmentFinancials(enrollment_id);
    res.json(updated);
  } catch (err) {
    console.error('Error updating enrollment:', err);
    res.status(500).json({ error: 'Failed to update enrollment', details: err.message });
  }
});

// DELETE /api/enrollments/:id
router.delete('/:id', (req, res) => {
  const enrollment_id = req.params.id;
  db.prepare('DELETE FROM enrollments WHERE enrollment_id = ?').run(enrollment_id);
  res.json({ success: true });
});

module.exports = router;
