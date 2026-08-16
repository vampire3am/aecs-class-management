const express = require('express');
const router = express.Router();
const { db, generateBatchId, getBatchCounts } = require('../db');

// GET /api/batches
router.get('/', (req, res) => {
  const { course, status, search } = req.query;
  const allBatches = getBatchCounts();

  let filtered = allBatches;
  if (course) {
    filtered = filtered.filter(b => b.course.toLowerCase() === course.toLowerCase());
  }
  if (status) {
    filtered = filtered.filter(b => b.batch_status.toLowerCase() === status.toLowerCase());
  }
  if (search) {
    const s = search.toLowerCase();
    filtered = filtered.filter(b =>
      b.batch_name.toLowerCase().includes(s) ||
      b.batch_id.toLowerCase().includes(s) ||
      (b.teacher_name && b.teacher_name.toLowerCase().includes(s))
    );
  }

  res.json(filtered);
});

// GET /api/batches/active/:course
router.get('/active/:course', (req, res) => {
  const { course } = req.params;
  const batches = getBatchCounts().filter(b =>
    b.course.toLowerCase() === course.toLowerCase() &&
    ['active', 'upcoming'].includes(b.batch_status.toLowerCase())
  );
  res.json(batches);
});

// GET /api/batches/:id
router.get('/:id', (req, res) => {
  const batch = db.prepare('SELECT * FROM batches WHERE batch_id = ?').get(req.params.id);
  if (!batch) return res.status(404).json({ error: 'Batch not found' });

  const enrolled = db.prepare(`
    SELECT * FROM enrollments 
    WHERE batch_id = ? 
    ORDER BY enrollment_date DESC
  `).all(batch.batch_id);

  const capacity = Number(batch.capacity) || 0;
  const activeCount = enrolled.filter(e => e.class_status.toLowerCase() === 'active').length;

  res.json({
    ...batch,
    enrolled_students: activeCount,
    available_seats: capacity > 0 ? Math.max(0, capacity - activeCount) : 0,
    students: enrolled
  });
});

// POST /api/batches
router.post('/', (req, res) => {
  const {
    course, level, batch_name, teacher_id, teacher_name,
    start_date, expected_end_date, class_days, class_time,
    class_mode, room_or_link, capacity, batch_status, remarks
  } = req.body;

  if (!course || !batch_name) {
    return res.status(400).json({ error: 'Course and Batch Name are required' });
  }

  const batch_id = generateBatchId(course, level);

  // Auto-resolve teacher ID/name
  let resolvedTeacherId = teacher_id || null;
  let resolvedTeacherName = teacher_name || '';

  if (resolvedTeacherName && !resolvedTeacherId) {
    const t = db.prepare('SELECT teacher_id FROM teachers WHERE lower(teacher_name) = ?').get(resolvedTeacherName.toLowerCase());
    if (t) resolvedTeacherId = t.teacher_id;
  } else if (resolvedTeacherId && !resolvedTeacherName) {
    const t = db.prepare('SELECT teacher_name FROM teachers WHERE teacher_id = ?').get(resolvedTeacherId);
    if (t) resolvedTeacherName = t.teacher_name;
  }

  db.prepare(`
    INSERT INTO batches (
      batch_id, course, level, batch_name, teacher_id, teacher_name,
      start_date, expected_end_date, class_days, class_time, class_mode,
      room_or_link, capacity, batch_status, remarks
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    batch_id,
    String(course).trim(),
    String(level || '').trim(),
    String(batch_name).trim(),
    resolvedTeacherId,
    resolvedTeacherName,
    start_date || null,
    expected_end_date || null,
    class_days || 'Sun - Fri',
    class_time || '',
    class_mode || 'Physical',
    room_or_link || '',
    parseInt(capacity || '20', 10),
    batch_status || 'Active',
    remarks || ''
  );

  const created = db.prepare('SELECT * FROM batches WHERE batch_id = ?').get(batch_id);
  res.status(201).json(created);
});

// PUT /api/batches/:id
router.put('/:id', (req, res) => {
  const batch_id = req.params.id;
  const existing = db.prepare('SELECT * FROM batches WHERE batch_id = ?').get(batch_id);
  if (!existing) return res.status(404).json({ error: 'Batch not found' });

  const {
    course, level, batch_name, teacher_id, teacher_name,
    start_date, expected_end_date, class_days, class_time,
    class_mode, room_or_link, capacity, batch_status, remarks,
    sync_to_enrollments
  } = req.body;

  let resolvedTeacherId = teacher_id !== undefined ? teacher_id : existing.teacher_id;
  let resolvedTeacherName = teacher_name !== undefined ? teacher_name : existing.teacher_name;

  if (resolvedTeacherName && (!resolvedTeacherId || resolvedTeacherId === existing.teacher_id)) {
    const t = db.prepare('SELECT teacher_id FROM teachers WHERE lower(teacher_name) = ?').get(resolvedTeacherName.toLowerCase());
    if (t) resolvedTeacherId = t.teacher_id;
  }

  db.prepare(`
    UPDATE batches
    SET course = ?, level = ?, batch_name = ?, teacher_id = ?, teacher_name = ?,
        start_date = ?, expected_end_date = ?, class_days = ?, class_time = ?, class_mode = ?,
        room_or_link = ?, capacity = ?, batch_status = ?, remarks = ?, updated_at = CURRENT_TIMESTAMP
    WHERE batch_id = ?
  `).run(
    course || existing.course,
    level !== undefined ? level : existing.level,
    batch_name || existing.batch_name,
    resolvedTeacherId,
    resolvedTeacherName,
    start_date !== undefined ? start_date : existing.start_date,
    expected_end_date !== undefined ? expected_end_date : existing.expected_end_date,
    class_days !== undefined ? class_days : existing.class_days,
    class_time !== undefined ? class_time : existing.class_time,
    class_mode !== undefined ? class_mode : existing.class_mode,
    room_or_link !== undefined ? room_or_link : existing.room_or_link,
    capacity !== undefined ? parseInt(capacity, 10) : existing.capacity,
    batch_status || existing.batch_status,
    remarks !== undefined ? remarks : existing.remarks,
    batch_id
  );

  // Sync batch details to enrollments if requested (or default sync)
  if (sync_to_enrollments !== false) {
    db.prepare(`
      UPDATE enrollments
      SET batch_name = ?, teacher_name = ?, class_time = ?, class_mode = ?,
          start_date = ?, expected_end_date = ?, level = coalesce(?, level), updated_at = CURRENT_TIMESTAMP
      WHERE batch_id = ?
    `).run(
      batch_name || existing.batch_name,
      resolvedTeacherName,
      class_time !== undefined ? class_time : existing.class_time,
      class_mode !== undefined ? class_mode : existing.class_mode,
      start_date !== undefined ? start_date : existing.start_date,
      expected_end_date !== undefined ? expected_end_date : existing.expected_end_date,
      level || null,
      batch_id
    );
  }

  const updated = db.prepare('SELECT * FROM batches WHERE batch_id = ?').get(batch_id);
  res.json(updated);
});

// DELETE /api/batches/:id
router.delete('/:id', (req, res) => {
  const batch_id = req.params.id;
  db.prepare('DELETE FROM batches WHERE batch_id = ?').run(batch_id);
  res.json({ success: true });
});

module.exports = router;
