const express = require('express');
const router = express.Router();
const { db } = require('../db');

function toCSV(headers, rows) {
  const escapeCSV = (val) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const headerLine = headers.map(h => escapeCSV(h.label || h)).join(',');
  const dataLines = rows.map(row => {
    return headers.map(h => {
      const key = h.key || h;
      return escapeCSV(row[key]);
    }).join(',');
  });

  return [headerLine, ...dataLines].join('\r\n');
}

// GET /api/export/csv/:type
router.get('/csv/:type', (req, res) => {
  const type = req.params.type.toLowerCase();

  if (['master', 'ielts', 'pte', 'duolingo', 'german'].includes(type)) {
    let query = 'SELECT * FROM enrollments';
    const params = [];
    if (type !== 'master') {
      const courseMap = { ielts: 'IELTS', pte: 'PTE', duolingo: 'Duolingo', german: 'German' };
      query += ' WHERE course = ?';
      params.push(courseMap[type]);
    }
    query += ' ORDER BY created_at DESC';
    const rows = db.prepare(query).all(...params);

    const headers = [
      { key: 'enrollment_id', label: 'Enrollment ID' },
      { key: 'student_id', label: 'Student ID' },
      { key: 'enrollment_date', label: 'Enrollment Date' },
      { key: 'student_name', label: 'Student Name' },
      { key: 'mobile_number', label: 'Mobile Number' },
      { key: 'whatsapp_number', label: 'WhatsApp Number' },
      { key: 'email', label: 'Email' },
      { key: 'course', label: 'Course' },
      { key: 'level', label: 'Level' },
      { key: 'batch_name', label: 'Batch' },
      { key: 'class_time', label: 'Class Time' },
      { key: 'teacher_name', label: 'Teacher' },
      { key: 'class_mode', label: 'Class Mode' },
      { key: 'start_date', label: 'Start Date' },
      { key: 'expected_end_date', label: 'Expected End Date' },
      { key: 'course_fee', label: 'Course Fee' },
      { key: 'discount', label: 'Discount' },
      { key: 'net_fee', label: 'Net Course Fee' },
      { key: 'total_paid', label: 'Total Paid' },
      { key: 'due_amount', label: 'Due Amount' },
      { key: 'payment_status', label: 'Payment Status' },
      { key: 'class_status', label: 'Class Status' },
      { key: 'exam_booked', label: 'Exam Booked' },
      { key: 'exam_date', label: 'Exam Date' },
      { key: 'assessment_score', label: 'Assessment Score' },
      { key: 'last_receipt_no', label: 'Last Receipt No.' },
      { key: 'last_receipt_sent_date', label: 'Last Receipt Sent Date' },
      { key: 'remarks', label: 'Remarks' },
      { key: 'batch_id', label: 'Batch ID' }
    ];

    const csvContent = toCSV(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="AECS_${type.toUpperCase()}_Records_${new Date().toISOString().split('T')[0]}.csv"`);
    return res.send(csvContent);
  }

  if (type === 'payments') {
    const rows = db.prepare('SELECT * FROM payments ORDER BY payment_date DESC, created_at DESC').all();
    const headers = [
      { key: 'receipt_no', label: 'Receipt No.' },
      { key: 'payment_date', label: 'Payment Date' },
      { key: 'enrollment_id', label: 'Enrollment ID' },
      { key: 'student_id', label: 'Student ID' },
      { key: 'student_name', label: 'Student Name' },
      { key: 'course', label: 'Course' },
      { key: 'level', label: 'Level' },
      { key: 'batch_name', label: 'Batch' },
      { key: 'course_fee', label: 'Course Fee' },
      { key: 'discount', label: 'Discount' },
      { key: 'net_fee', label: 'Net Course Fee' },
      { key: 'payment_amount', label: 'Payment Amount' },
      { key: 'total_paid_after', label: 'Total Paid' },
      { key: 'due_amount_after', label: 'Due Amount' },
      { key: 'payment_method', label: 'Payment Method' },
      { key: 'email', label: 'Email' },
      { key: 'receipt_email_status', label: 'Receipt Email Status' },
      { key: 'email_sent_date', label: 'Email Sent Date' },
      { key: 'source_sheet', label: 'Source Sheet' },
      { key: 'remarks', label: 'Remarks' },
      { key: 'batch_id', label: 'Batch ID' },
      { key: 'teacher_name', label: 'Teacher' },
      { key: 'class_time', label: 'Class Time' }
    ];

    const csvContent = toCSV(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="AECS_Payments_Ledger_${new Date().toISOString().split('T')[0]}.csv"`);
    return res.send(csvContent);
  }

  if (type === 'teachers') {
    const rows = db.prepare('SELECT * FROM teachers ORDER BY teacher_name ASC').all();
    const headers = [
      { key: 'teacher_id', label: 'Teacher ID' },
      { key: 'teacher_name', label: 'Teacher Name' },
      { key: 'mobile_number', label: 'Mobile Number' },
      { key: 'email', label: 'Email' },
      { key: 'courses', label: 'Courses' },
      { key: 'specialization', label: 'Specialization / Level' },
      { key: 'joining_date', label: 'Joining Date' },
      { key: 'employment_type', label: 'Employment Type' },
      { key: 'status', label: 'Status' },
      { key: 'remarks', label: 'Remarks' }
    ];
    const csvContent = toCSV(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="AECS_Teachers_${new Date().toISOString().split('T')[0]}.csv"`);
    return res.send(csvContent);
  }

  if (type === 'batches') {
    const rows = db.prepare('SELECT * FROM batches ORDER BY course ASC, batch_name ASC').all();
    const headers = [
      { key: 'batch_id', label: 'Batch ID' },
      { key: 'course', label: 'Course' },
      { key: 'level', label: 'Level' },
      { key: 'batch_name', label: 'Batch Name' },
      { key: 'teacher_id', label: 'Teacher ID' },
      { key: 'teacher_name', label: 'Teacher Name' },
      { key: 'start_date', label: 'Start Date' },
      { key: 'expected_end_date', label: 'Expected End Date' },
      { key: 'class_days', label: 'Class Days' },
      { key: 'class_time', label: 'Class Time' },
      { key: 'class_mode', label: 'Class Mode' },
      { key: 'room_or_link', label: 'Room / Online Link' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'batch_status', label: 'Batch Status' },
      { key: 'remarks', label: 'Remarks' }
    ];
    const csvContent = toCSV(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="AECS_Batches_${new Date().toISOString().split('T')[0]}.csv"`);
    return res.send(csvContent);
  }

  res.status(400).json({ error: 'Unsupported export type. Available: master, ielts, pte, duolingo, german, payments, teachers, batches' });
});

// GET /api/export/backup (Full database JSON export)
router.get('/backup', (req, res) => {
  const backup = {
    exported_at: new Date().toISOString(),
    system: 'AECS Class Management 2083/84',
    students: db.prepare('SELECT * FROM students').all(),
    teachers: db.prepare('SELECT * FROM teachers').all(),
    batches: db.prepare('SELECT * FROM batches').all(),
    enrollments: db.prepare('SELECT * FROM enrollments').all(),
    payments: db.prepare('SELECT * FROM payments').all(),
    settings: db.prepare('SELECT * FROM settings').all()
  };

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="AECS_Full_Backup_${new Date().toISOString().split('T')[0]}.json"`);
  res.json(backup);
});

module.exports = router;
