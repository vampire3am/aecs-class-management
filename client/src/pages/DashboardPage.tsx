import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  UserPlus,
  CreditCard,
  Download,
  GraduationCap,
  Calendar,
  ArrowRight,
  TrendingUp,
  Award
} from 'lucide-react';
import { DashboardData, Payment } from '../types/types';
import { api } from '../services/api';
import { KPIStats, formatMoney } from '../components/KPIStats';

interface DashboardPageProps {
  onOpenEnrollment: (course?: string) => void;
  onOpenPayment: () => void;
  onNavigateTab: (tab: string) => void;
  onViewReceipt: (payment: Payment) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onOpenEnrollment,
  onOpenPayment,
  onNavigateTab,
  onViewReceipt,
}) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadDashboard = async () => {
    try {
      setRefreshing(true);
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading || !data) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={32} className="spin" color="var(--aecs-primary)" />
          <p style={{ marginTop: '12px', color: 'var(--text-subtle)', fontWeight: 600 }}>
            Loading AECS Class Management Dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            Executive Class Management Dashboard
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-subtle)' }}>
            Abroad Education Consultancy Services • Session 2083/84
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn btn-secondary"
            onClick={loadDashboard}
            disabled={refreshing}
            title="Refresh All Figures"
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Figures'}</span>
          </button>

          <a href={api.getExportCSVUrl('master')} className="btn btn-secondary" download>
            <Download size={14} />
            <span>Export CSV</span>
          </a>

          <button className="btn btn-primary" onClick={() => onOpenEnrollment()}>
            <UserPlus size={14} />
            <span>Enroll Student</span>
          </button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <KPIStats summary={data.summary} />

      {/* Quick Action Launchpad */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <button
          className="btn btn-primary"
          style={{ padding: '12px 16px', justifyContent: 'flex-start', fontSize: '13px', borderRadius: 'var(--radius-md)' }}
          onClick={() => onOpenEnrollment()}
        >
          <UserPlus size={16} />
          <span>+ Enroll New Student</span>
        </button>

        <button
          className="btn btn-success"
          style={{ padding: '12px 16px', justifyContent: 'flex-start', fontSize: '13px', borderRadius: 'var(--radius-md)' }}
          onClick={onOpenPayment}
        >
          <CreditCard size={16} />
          <span>+ Collect Fee Payment</span>
        </button>

        <button
          className="btn btn-secondary"
          style={{ padding: '12px 16px', justifyContent: 'flex-start', fontSize: '13px', borderRadius: 'var(--radius-md)' }}
          onClick={() => onNavigateTab('attendance')}
        >
          <Calendar size={16} color="#0891b2" />
          <span>Take Daily Attendance</span>
        </button>

        <button
          className="btn btn-secondary"
          style={{ padding: '12px 16px', justifyContent: 'flex-start', fontSize: '13px', borderRadius: 'var(--radius-md)' }}
          onClick={() => onNavigateTab('assessments')}
        >
          <Award size={16} color="#7c3aed" />
          <span>Record Mock Test</span>
        </button>
      </div>

      {/* Course Breakdown Table */}
      <div className="card">
        <div className="card-header colored">
          <div className="card-title" style={{ color: 'var(--aecs-primary)' }}>
            <GraduationCap size={18} />
            <span>COURSE-WISE PERFORMANCE BREAKDOWN</span>
          </div>
        </div>
        <div className="card-body" style={{ padding: '0' }}>
          <div className="table-container" style={{ border: 'none' }}>
            <table className="data-table">
              <thead>
                <tr className="subhead-row">
                  <th>Course Category</th>
                  <th className="numeric">Total Enrollments</th>
                  <th className="numeric">Active Students</th>
                  <th className="numeric">Net Tuition Fee</th>
                  <th className="numeric">Fee Collected</th>
                  <th className="numeric">Outstanding Due</th>
                  <th className="numeric">Collection Rate</th>
                  <th style={{ textAlign: 'center' }}>Workspace</th>
                </tr>
              </thead>
              <tbody>
                {data.course_stats.map((c) => {
                  const collectionRate = c.net_fees > 0 ? Math.round((c.paid / c.net_fees) * 100) : 0;
                  return (
                    <tr key={c.course}>
                      <td>
                        <strong style={{ fontSize: '13.5px', color: 'var(--aecs-primary)' }}>
                          {c.course}
                        </strong>
                      </td>
                      <td className="numeric" style={{ fontWeight: 600 }}>{c.enrollments}</td>
                      <td className="numeric" style={{ color: 'var(--color-success)', fontWeight: 700 }}>
                        {c.active}
                      </td>
                      <td className="numeric" style={{ fontWeight: 700 }}>{formatMoney(c.net_fees)}</td>
                      <td className="numeric" style={{ color: 'var(--color-success)', fontWeight: 800 }}>
                        {formatMoney(c.paid)}
                      </td>
                      <td className="numeric" style={{ color: c.due > 0 ? 'var(--color-danger)' : 'var(--color-success)', fontWeight: 800 }}>
                        {formatMoney(c.due)}
                      </td>
                      <td className="numeric">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div className="progress-bar-container" style={{ flex: 1 }}>
                            <div
                              className="progress-bar-fill"
                              style={{
                                width: `${Math.min(100, collectionRate)}%`,
                                background: collectionRate >= 80 ? 'var(--color-success)' : 'var(--aecs-primary)',
                              }}
                            />
                          </div>
                          <span style={{ fontSize: '11.5px', fontWeight: 700, minWidth: '35px' }}>
                            {collectionRate}%
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => onNavigateTab(c.course.toLowerCase())}
                        >
                          <span>Open</span>
                          <ArrowRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Two-Column Grid: Batch Capacity Utilization & Recent Payments */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '20px' }}>
        {/* Batch Seat Utilization */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span>Active Batch Seat Utilization</span>
            </div>
            <button className="btn btn-sm btn-secondary" onClick={() => onNavigateTab('teachers-batches')}>
              Manage Batches
            </button>
          </div>
          <div className="card-body" style={{ padding: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {data.batch_utilization.slice(0, 6).map((b) => {
                const enrolled = b.enrolled_students || 0;
                const cap = b.capacity || 20;
                const pct = Math.min(100, Math.round((enrolled / cap) * 100));
                const isFull = pct >= 90;

                return (
                  <div
                    key={b.batch_id}
                    style={{
                      background: '#f8fafc',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <div>
                        <strong style={{ fontSize: '13.5px', color: 'var(--text-main)' }}>{b.batch_name}</strong>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-subtle)' }}>
                          {b.course} {b.level ? `(${b.level})` : ''} • {b.teacher_name || 'Assigned'} • {b.class_time}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: isFull ? '#dc2626' : 'var(--aecs-primary)' }}>
                          {enrolled} / {cap}
                        </span>
                        <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
                          {b.available_seats || 0} seats free
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div
                      style={{
                        height: '6px',
                        background: '#e2e8f0',
                        borderRadius: '3px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${pct}%`,
                          background: isFull ? '#dc2626' : pct > 60 ? '#f59e0b' : '#16a34a',
                          transition: 'width 0.3s ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Transactions & Payments */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <span>Recent Payment Collections</span>
            </div>
            <button className="btn btn-sm btn-secondary" onClick={() => onNavigateTab('payments')}>
              All Payments
            </button>
          </div>
          <div className="card-body" style={{ padding: '0' }}>
            <div className="table-container" style={{ border: 'none' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Receipt No.</th>
                    <th>Student Name</th>
                    <th>Course</th>
                    <th className="numeric">Amount</th>
                    <th>Method</th>
                    <th style={{ textAlign: 'center' }}>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_payments.slice(0, 6).map((p) => (
                    <tr key={p.receipt_no}>
                      <td>
                        <strong style={{ fontSize: '12px' }}>{p.receipt_no}</strong>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-subtle)' }}>{p.payment_date}</div>
                      </td>
                      <td>{p.student_name}</td>
                      <td>
                        <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{p.course}</span>
                      </td>
                      <td className="numeric" style={{ fontWeight: 700, color: 'var(--color-success)' }}>
                        {formatMoney(p.payment_amount)}
                      </td>
                      <td>
                        <span className="badge badge-neutral">{p.payment_method}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => onViewReceipt(p)}
                          title="View / Print Receipt"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!data.recent_payments.length && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '20px', color: 'var(--text-subtle)' }}>
                        No payment transactions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Exams Feed */}
      {data.upcoming_exams && data.upcoming_exams.length > 0 && (
        <div className="card" style={{ marginTop: '10px' }}>
          <div className="card-header">
            <div className="card-title">
              <Calendar size={17} color="#2563eb" />
              <span>Upcoming Official Exam Bookings</span>
            </div>
          </div>
          <div className="card-body" style={{ padding: '0' }}>
            <div className="table-container" style={{ border: 'none' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Course</th>
                    <th>Batch</th>
                    <th>Exam Date</th>
                    <th>Target / Mock Score</th>
                    <th>Contact Info</th>
                  </tr>
                </thead>
                <tbody>
                  {data.upcoming_exams.map((ex) => (
                    <tr key={ex.enrollment_id}>
                      <td>
                        <strong>{ex.student_name}</strong>
                      </td>
                      <td>{ex.course} {ex.level ? `(${ex.level})` : ''}</td>
                      <td>{ex.batch_name || '—'}</td>
                      <td>
                        <span className="badge badge-upcoming">{ex.exam_date}</span>
                      </td>
                      <td>{ex.assessment_score || '—'}</td>
                      <td style={{ color: 'var(--text-subtle)', fontSize: '12px' }}>
                        {ex.phone_or_email}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
