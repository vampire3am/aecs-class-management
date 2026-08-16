const express = require('express');
const router = express.Router();
const { db } = require('../db');

// GET /api/mocktests
router.get('/', (req, res) => {
  const { course, enrollment_id, student_id } = req.query;
  let query = 'SELECT * FROM mock_tests';
  const conditions = [];
  const params = [];

  if (course && course !== 'All') {
    conditions.push('course = ?');
    params.push(course);
  }
  if (enrollment_id) {
    conditions.push('enrollment_id = ?');
    params.push(enrollment_id);
  }
  if (student_id) {
    conditions.push('student_id = ?');
    params.push(student_id);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY test_date DESC, created_at DESC';
  const tests = db.prepare(query).all(...params);
  res.json(tests);
});

// POST /api/mocktests
router.post('/', (req, res) => {
  const {
    enrollment_id, course, test_date,
    section_1, section_2, section_3, section_4,
    overall_score, teacher_feedback
  } = req.body;

  if (!enrollment_id) return res.status(400).json({ error: 'enrollment_id is required' });

  const enrollment = db.prepare('SELECT student_id, student_name, course FROM enrollments WHERE enrollment_id = ?').get(enrollment_id);
  if (!enrollment) return res.status(404).json({ error: 'Enrollment not found' });

  const testDate = test_date || new Date().toISOString().split('T')[0];
  const testCourse = course || enrollment.course;

  const result = db.prepare(`
    INSERT INTO mock_tests (
      enrollment_id, student_id, student_name, course, test_date,
      section_1, section_2, section_3, section_4, overall_score, teacher_feedback
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    enrollment_id,
    enrollment.student_id,
    enrollment.student_name,
    testCourse,
    testDate,
    Number(section_1) || 0,
    Number(section_2) || 0,
    Number(section_3) || 0,
    Number(section_4) || 0,
    Number(overall_score) || 0,
    teacher_feedback || ''
  );

  // Sync latest score to enrollment's assessment_score
  let scoreSummary = `Score: ${overall_score}`;
  if (testCourse === 'IELTS') {
    scoreSummary = `Band ${overall_score} (L:${section_1} R:${section_2} W:${section_3} S:${section_4})`;
  } else if (testCourse === 'PTE') {
    scoreSummary = `Score ${overall_score} (SW:${section_1} R:${section_2} L:${section_3})`;
  } else if (testCourse === 'German') {
    scoreSummary = `Score ${overall_score}/100 (${overall_score >= 60 ? 'Passed' : 'Pending'})`;
  }

  db.prepare('UPDATE enrollments SET assessment_score = ?, updated_at = CURRENT_TIMESTAMP WHERE enrollment_id = ?').run(
    scoreSummary,
    enrollment_id
  );

  const created = db.prepare('SELECT * FROM mock_tests WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

// DELETE /api/mocktests/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM mock_tests WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
