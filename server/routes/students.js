const express = require('express');
const router = express.Router();
const { db, getNextId, findExistingStudent, getSetting } = require('../db');

// GET /api/students/lookup?email=...&mobile=...
router.get('/lookup', (req, res) => {
  const { email, mobile } = req.query;
  if (!email && !mobile) {
    return res.json({ found: false });
  }
  const student = findExistingStudent(email, mobile);
  if (student) {
    res.json({ found: true, student });
  } else {
    res.json({ found: false });
  }
});

// GET /api/students
router.get('/', (req, res) => {
  const { search } = req.query;
  let query = `
    SELECT 
      s.*,
      count(e.enrollment_id) as total_enrollments,
      COALESCE(SUM(e.net_fee), 0) as total_net_fee,
      COALESCE(SUM(e.total_paid), 0) as total_paid,
      COALESCE(SUM(e.due_amount), 0) as total_due
    FROM students s
    LEFT JOIN enrollments e ON s.student_id = e.student_id
  `;
  const params = [];

  if (search) {
    query += `
      WHERE s.student_name LIKE ? OR s.student_id LIKE ? OR s.email LIKE ? OR s.mobile_number LIKE ?
    `;
    const searchWildcard = `%${search}%`;
    params.push(searchWildcard, searchWildcard, searchWildcard, searchWildcard);
  }

  query += ` GROUP BY s.student_id ORDER BY s.created_at DESC`;
  const students = db.prepare(query).all(...params);
  res.json(students);
});

// GET /api/students/:id
router.get('/:id', (req, res) => {
  const student = db.prepare('SELECT * FROM students WHERE student_id = ?').get(req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const enrollments = db.prepare('SELECT * FROM enrollments WHERE student_id = ? ORDER BY created_at DESC').all(req.params.id);
  const payments = db.prepare('SELECT * FROM payments WHERE student_id = ? ORDER BY payment_date DESC').all(req.params.id);

  res.json({
    ...student,
    enrollments,
    payments
  });
});

// POST /api/students
router.post('/', (req, res) => {
  const { student_name, mobile_number, whatsapp_number, email, address } = req.body;
  if (!student_name) return res.status(400).json({ error: 'Student name is required' });

  const prefix = getSetting('Student ID Prefix', 'AECS-STU-');
  const pad = parseInt(getSetting('Student Pad', '4'), 10);
  const student_id = getNextId('STUDENT', prefix, pad);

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

  const created = db.prepare('SELECT * FROM students WHERE student_id = ?').get(student_id);
  res.status(201).json(created);
});

// PUT /api/students/:id
router.put('/:id', (req, res) => {
  const { student_name, mobile_number, whatsapp_number, email, address } = req.body;
  const student_id = req.params.id;

  const existing = db.prepare('SELECT * FROM students WHERE student_id = ?').get(student_id);
  if (!existing) return res.status(404).json({ error: 'Student not found' });

  db.prepare(`
    UPDATE students 
    SET student_name = ?, mobile_number = ?, whatsapp_number = ?, email = ?, address = ?, updated_at = CURRENT_TIMESTAMP
    WHERE student_id = ?
  `).run(
    String(student_name || existing.student_name).trim(),
    String(mobile_number || existing.mobile_number || '').trim(),
    String(whatsapp_number || existing.whatsapp_number || '').trim(),
    String(email || existing.email || '').trim().toLowerCase(),
    String(address || existing.address || '').trim(),
    student_id
  );

  // Sync student name and contact across their enrollments
  db.prepare(`
    UPDATE enrollments 
    SET student_name = ?, mobile_number = ?, whatsapp_number = ?, email = ?, updated_at = CURRENT_TIMESTAMP
    WHERE student_id = ?
  `).run(
    String(student_name || existing.student_name).trim(),
    String(mobile_number || existing.mobile_number || '').trim(),
    String(whatsapp_number || existing.whatsapp_number || '').trim(),
    String(email || existing.email || '').trim().toLowerCase(),
    student_id
  );

  const updated = db.prepare('SELECT * FROM students WHERE student_id = ?').get(student_id);
  res.json(updated);
});

module.exports = router;
