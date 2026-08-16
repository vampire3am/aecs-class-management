const express = require('express');
const router = express.Router();
const { db, getNextId, getSetting } = require('../db');

// GET /api/teachers
router.get('/', (req, res) => {
  const { search, status } = req.query;
  let query = `
    SELECT 
      t.*,
      count(DISTINCT b.batch_id) as assigned_batches,
      count(DISTINCT e.enrollment_id) as total_students
    FROM teachers t
    LEFT JOIN batches b ON t.teacher_id = b.teacher_id
    LEFT JOIN enrollments e ON t.teacher_name = e.teacher_name AND lower(e.class_status) = 'active'
  `;
  const params = [];
  const conditions = [];

  if (search) {
    conditions.push('(t.teacher_name LIKE ? OR t.teacher_id LIKE ? OR t.email LIKE ? OR t.courses LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }
  if (status) {
    conditions.push('t.status = ?');
    params.push(status);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' GROUP BY t.teacher_id ORDER BY t.created_at DESC';
  const teachers = db.prepare(query).all(...params);
  res.json(teachers);
});

// GET /api/teachers/active
router.get('/active', (req, res) => {
  const teachers = db.prepare("SELECT teacher_id, teacher_name, courses, email FROM teachers WHERE lower(status) = 'active' ORDER BY teacher_name ASC").all();
  res.json(teachers);
});

// GET /api/teachers/:id
router.get('/:id', (req, res) => {
  const teacher = db.prepare('SELECT * FROM teachers WHERE teacher_id = ?').get(req.params.id);
  if (!teacher) return res.status(404).json({ error: 'Teacher not found' });

  const batches = db.prepare('SELECT * FROM batches WHERE teacher_id = ? OR teacher_name = ?').all(teacher.teacher_id, teacher.teacher_name);
  res.json({ ...teacher, batches });
});

// POST /api/teachers
router.post('/', (req, res) => {
  const { teacher_name, mobile_number, email, courses, specialization, joining_date, employment_type, status, remarks } = req.body;
  if (!teacher_name) return res.status(400).json({ error: 'Teacher name is required' });

  const prefix = getSetting('Teacher ID Prefix', 'AECS-TCH-');
  const pad = parseInt(getSetting('Teacher Pad', '3'), 10);
  const teacher_id = getNextId('TEACHER', prefix, pad);

  db.prepare(`
    INSERT INTO teachers (
      teacher_id, teacher_name, mobile_number, email, courses,
      specialization, joining_date, employment_type, status, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    teacher_id,
    String(teacher_name).trim(),
    String(mobile_number || '').trim(),
    String(email || '').trim().toLowerCase(),
    String(courses || '').trim(),
    String(specialization || '').trim(),
    joining_date || new Date().toISOString().split('T')[0],
    employment_type || 'Full Time',
    status || 'Active',
    String(remarks || '').trim()
  );

  const created = db.prepare('SELECT * FROM teachers WHERE teacher_id = ?').get(teacher_id);
  res.status(201).json(created);
});

// PUT /api/teachers/:id
router.put('/:id', (req, res) => {
  const teacher_id = req.params.id;
  const existing = db.prepare('SELECT * FROM teachers WHERE teacher_id = ?').get(teacher_id);
  if (!existing) return res.status(404).json({ error: 'Teacher not found' });

  const { teacher_name, mobile_number, email, courses, specialization, joining_date, employment_type, status, remarks } = req.body;

  const newName = String(teacher_name || existing.teacher_name).trim();

  db.prepare(`
    UPDATE teachers
    SET teacher_name = ?, mobile_number = ?, email = ?, courses = ?, specialization = ?,
        joining_date = ?, employment_type = ?, status = ?, remarks = ?, updated_at = CURRENT_TIMESTAMP
    WHERE teacher_id = ?
  `).run(
    newName,
    String(mobile_number !== undefined ? mobile_number : existing.mobile_number).trim(),
    String(email !== undefined ? email : existing.email).trim().toLowerCase(),
    String(courses !== undefined ? courses : existing.courses).trim(),
    String(specialization !== undefined ? specialization : existing.specialization).trim(),
    joining_date || existing.joining_date,
    employment_type || existing.employment_type,
    status || existing.status,
    String(remarks !== undefined ? remarks : existing.remarks).trim(),
    teacher_id
  );

  // Sync teacher name in batches
  if (newName !== existing.teacher_name) {
    db.prepare('UPDATE batches SET teacher_name = ? WHERE teacher_id = ?').run(newName, teacher_id);
  }

  const updated = db.prepare('SELECT * FROM teachers WHERE teacher_id = ?').get(teacher_id);
  res.json(updated);
});

// DELETE /api/teachers/:id
router.delete('/:id', (req, res) => {
  const teacher_id = req.params.id;
  db.prepare('DELETE FROM teachers WHERE teacher_id = ?').run(teacher_id);
  res.json({ success: true });
});

module.exports = router;
