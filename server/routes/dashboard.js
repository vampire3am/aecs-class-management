const express = require('express');
const router = express.Router();
const { db, getBatchCounts } = require('../db');

// GET /api/dashboard
router.get('/', (req, res) => {
  try {
    // Unique Students count
    const uniqueStudents = db.prepare('SELECT count(DISTINCT student_id) as cnt FROM enrollments').get().cnt;
    
    // Total Enrollments
    const totalEnrollments = db.prepare('SELECT count(*) as cnt FROM enrollments').get().cnt;
    
    // Active Enrollments
    const activeEnrollments = db.prepare("SELECT count(*) as cnt FROM enrollments WHERE lower(class_status) = 'active'").get().cnt;
    
    // Financial aggregates
    const financeTotals = db.prepare(`
      SELECT 
        COALESCE(SUM(net_fee), 0) as total_net_fee,
        COALESCE(SUM(total_paid), 0) as total_paid,
        COALESCE(SUM(due_amount), 0) as total_due
      FROM enrollments
    `).get();

    // Today's collections
    const today = new Date().toISOString().split('T')[0];
    const todayPayments = db.prepare(`
      SELECT COALESCE(SUM(payment_amount), 0) as today_total
      FROM payments
      WHERE payment_date LIKE ?
    `).get(`${today}%`);

    // Course breakdown
    const courses = ['IELTS', 'PTE', 'Duolingo', 'German'];
    const courseStats = courses.map(course => {
      const stats = db.prepare(`
        SELECT 
          count(*) as enrollments,
          SUM(CASE WHEN lower(class_status) = 'active' THEN 1 ELSE 0 END) as active,
          COALESCE(SUM(net_fee), 0) as net_fees,
          COALESCE(SUM(total_paid), 0) as paid,
          COALESCE(SUM(due_amount), 0) as due
        FROM enrollments
        WHERE course = ?
      `).get(course);

      return {
        course,
        enrollments: stats.enrollments || 0,
        active: stats.active || 0,
        net_fees: stats.net_fees || 0,
        paid: stats.paid || 0,
        due: stats.due || 0
      };
    });

    // Batch utilization
    const batches = getBatchCounts();

    // Recent payments (10 most recent)
    const recentPayments = db.prepare(`
      SELECT * FROM payments 
      ORDER BY created_at DESC 
      LIMIT 10
    `).all();

    // Upcoming exams
    const upcomingExams = db.prepare(`
      SELECT enrollment_id, student_name, course, level, batch_name, exam_date, assessment_score, phone_or_email
      FROM (
        SELECT enrollment_id, student_name, course, level, batch_name, exam_date, assessment_score,
               coalesce(mobile_number, email) as phone_or_email
        FROM enrollments
        WHERE exam_booked = 'Yes' AND exam_date IS NOT NULL AND exam_date != ''
      )
      ORDER BY exam_date ASC
      LIMIT 10
    `).all();

    // Payment Status Distribution
    const paymentStatusDistribution = db.prepare(`
      SELECT payment_status, count(*) as count, COALESCE(SUM(due_amount), 0) as total_due
      FROM enrollments
      GROUP BY payment_status
    `).all();

    res.json({
      summary: {
        unique_students: uniqueStudents,
        total_enrollments: totalEnrollments,
        active_enrollments: activeEnrollments,
        total_net_fees: financeTotals.total_net_fee,
        total_paid: financeTotals.total_paid,
        outstanding_due: financeTotals.total_due,
        today_collections: todayPayments.today_total
      },
      course_stats: courseStats,
      batch_utilization: batches,
      recent_payments: recentPayments,
      upcoming_exams: upcomingExams,
      payment_status_distribution: paymentStatusDistribution
    });
  } catch (err) {
    console.error('Error generating dashboard stats:', err);
    res.status(500).json({ error: 'Failed to generate dashboard data', details: err.message });
  }
});

module.exports = router;
