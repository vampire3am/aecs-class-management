const express = require('express');
const router = express.Router();
const { db } = require('../db');

// GET /api/attendance?batch_id=...&date=...
router.get('/', (req, res) => {
  const { batch_id, date } = req.query;
  if (!batch_id) return res.status(400).json({ error: 'batch_id is required' });

  const queryDate = date || new Date().toISOString().split('T')[0];

  // Get active students enrolled in this batch
  const enrollments = db.prepare(`
    SELECT enrollment_id, student_id, student_name, mobile_number, email, class_status
    FROM enrollments
    WHERE batch_id = ? AND lower(class_status) = 'active'
    ORDER BY student_name ASC
  `).all(batch_id);

  // Get existing attendance records for this batch and date
  const records = db.prepare(`
    SELECT * FROM attendance
    WHERE batch_id = ? AND attendance_date = ?
  `).all(batch_id, queryDate);

  const recordsMap = {};
  records.forEach(r => recordsMap[r.enrollment_id] = r);

  const roster = enrollments.map(e => {
    const existing = recordsMap[e.enrollment_id];
    return {
      enrollment_id: e.enrollment_id,
      student_id: e.student_id,
      student_name: e.student_name,
      mobile_number: e.mobile_number,
      status: existing ? existing.status : 'Present',
      remarks: existing ? existing.remarks : '',
      attendance_id: existing ? existing.id : null,
      attendance_date: queryDate
    };
  });

  res.json({
    batch_id,
    date: queryDate,
    total_students: enrollments.length,
    roster
  });
});

// POST /api/attendance/batch
router.post('/batch', (req, res) => {
  const { batch_id, date, records } = req.body;
  if (!batch_id || !date || !Array.isArray(records)) {
    return res.status(400).json({ error: 'batch_id, date and records array are required' });
  }

  const upsert = db.prepare(`
    INSERT INTO attendance (batch_id, enrollment_id, student_id, student_name, attendance_date, status, remarks)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(batch_id, enrollment_id, attendance_date)
    DO UPDATE SET status = excluded.status, remarks = excluded.remarks, created_at = CURRENT_TIMESTAMP
  `);

  const transaction = db.transaction(() => {
    for (const r of records) {
      upsert.run(
        batch_id,
        r.enrollment_id,
        r.student_id,
        r.student_name,
        date,
        r.status || 'Present',
        r.remarks || ''
      );
    }
  });

  transaction();
  res.json({ success: true, count: records.length, message: `Attendance saved for ${records.length} students on ${date}` });
});

// GET /api/attendance/summary?batch_id=...
router.get('/summary', (req, res) => {
  const { batch_id } = req.query;
  if (!batch_id) return res.status(400).json({ error: 'batch_id is required' });

  const summary = db.prepare(`
    SELECT 
      enrollment_id,
      student_id,
      student_name,
      count(*) as total_days,
      SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_days,
      SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent_days,
      SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) as late_days,
      SUM(CASE WHEN status = 'Excused' THEN 1 ELSE 0 END) as excused_days
    FROM attendance
    WHERE batch_id = ?
    GROUP BY enrollment_id
    ORDER BY student_name ASC
  `).all(batch_id);

  const enriched = summary.map(s => {
    const rate = s.total_days > 0 ? Math.round(((s.present_days + s.late_days * 0.5) / s.total_days) * 100) : 100;
    return {
      ...s,
      attendance_percentage: rate
    };
  });

  res.json(enriched);
});

// GET /api/attendance/student/:enrollment_id
router.get('/student/:enrollment_id', (req, res) => {
  const history = db.prepare(`
    SELECT * FROM attendance
    WHERE enrollment_id = ?
    ORDER BY attendance_date DESC
  `).all(req.params.enrollment_id);

  res.json(history);
});

module.exports = router;
