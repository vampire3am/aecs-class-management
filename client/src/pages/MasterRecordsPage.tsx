import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Download,
  RefreshCw,
  UserPlus,
  CreditCard,
  Mail,
  Edit2,
  FileText,
  CheckCircle2,
  AlertCircle,
  Eye
} from 'lucide-react';
import { Enrollment, Payment } from '../types/types';
import { api } from '../services/api';
import { Badge } from '../components/Badge';
import { formatMoney } from '../components/KPIStats';

interface MasterRecordsPageProps {
  onOpenEnrollment: (course?: string, editEnrollment?: Enrollment) => void;
  onOpenPaymentForEnrollment: (enrollment: Enrollment) => void;
  onViewReceiptByNo: (receiptNo: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const MasterRecordsPage: React.FC<MasterRecordsPageProps> = ({
  onOpenEnrollment,
  onOpenPaymentForEnrollment,
  onViewReceiptByNo,
  onShowToast,
}) => {
  const [records, setRecords] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [courseFilter, setCourseFilter] = useState<string>('All');
  const [levelFilter, setLevelFilter] = useState<string>('All');
  const [paymentFilter, setPaymentFilter] = useState<string>('All');
  const [classFilter, setClassFilter] = useState<string>('All');
  const [examFilter, setExamFilter] = useState<string>('All');

  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [emailSendingId, setEmailSendingId] = useState<string | null>(null);

  const loadRecords = async () => {
    try {
      setRefreshing(true);
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (courseFilter !== 'All') params.course = courseFilter;
      if (levelFilter !== 'All') params.level = levelFilter;
      if (paymentFilter !== 'All') params.payment_status = paymentFilter;
      if (classFilter !== 'All') params.class_status = classFilter;
      if (examFilter !== 'All') params.exam_booked = examFilter;

      const data = await api.getMasterRecords(params);
      setRecords(data);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load master records', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, [courseFilter, levelFilter, paymentFilter, classFilter, examFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadRecords();
  };

  const handleSendEmail = async (enrollment: Enrollment) => {
    setEmailSendingId(enrollment.enrollment_id);
    try {
      const res = await api.sendMasterReceipt(enrollment.enrollment_id);
      onShowToast(res.message, 'success');
      loadRecords();
    } catch (err: any) {
      onShowToast(err.message || 'Failed to send receipt email', 'error');
    } finally {
      setEmailSendingId(null);
    }
  };

  const handleRefreshMaster = async () => {
    try {
      const res = await api.refreshMaster();
      onShowToast(res.message, 'success');
      loadRecords();
    } catch (err: any) {
      onShowToast(err.message || 'Refresh failed', 'error');
    }
  };

  return (
    <div>
      {/* Page Title & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            Master Class Records
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
            Consolidated live repository across IELTS, PTE, Duolingo & German programs
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={handleRefreshMaster} title="Sync & Recalculate All">
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
            <span>Sync Master</span>
          </button>

          <a href={api.getExportCSVUrl('master')} className="btn btn-secondary" download>
            <Download size={14} />
            <span>Export CSV</span>
          </a>

          <button className="btn btn-primary" onClick={() => onOpenEnrollment()}>
            <UserPlus size={14} />
            <span>New Enrollment</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <form onSubmit={handleSearchSubmit} className="filter-bar">
        <div className="filter-group">
          <div className="search-input-wrapper">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Student, ID, Email, Phone..."
            />
          </div>

          <button type="submit" className="btn btn-secondary btn-sm">
            Search
          </button>
        </div>

        <div className="filter-group">
          <select
            className="form-select"
            style={{ width: 'auto', fontSize: '12.5px' }}
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="All">All Courses</option>
            <option value="IELTS">IELTS</option>
            <option value="PTE">PTE</option>
            <option value="Duolingo">Duolingo</option>
            <option value="German">German</option>
          </select>

          {courseFilter === 'German' && (
            <select
              className="form-select"
              style={{ width: 'auto', fontSize: '12.5px' }}
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
            >
              <option value="All">All German Levels</option>
              <option value="A1">A1 Foundation</option>
              <option value="A2">A2</option>
              <option value="B1">B1</option>
              <option value="B2">B2</option>
            </select>
          )}

          <select
            className="form-select"
            style={{ width: 'auto', fontSize: '12.5px' }}
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
          >
            <option value="All">All Payment Status</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Due">Due</option>
          </select>

          <select
            className="form-select"
            style={{ width: 'auto', fontSize: '12.5px' }}
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option value="All">All Class Status</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Dropped">Dropped</option>
            <option value="On Hold">On Hold</option>
          </select>

          <select
            className="form-select"
            style={{ width: 'auto', fontSize: '12.5px' }}
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
          >
            <option value="All">Exam Booked (All)</option>
            <option value="Yes">Exam Booked: Yes</option>
            <option value="No">Exam Booked: No</option>
          </select>
        </div>
      </form>

      {/* Master Data Grid */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '45px' }}>S.N.</th>
                <th>Student Details</th>
                <th>Course & Level</th>
                <th>Batch & Timing</th>
                <th>Teacher</th>
                <th>Mode</th>
                <th className="numeric">Net Fee</th>
                <th className="numeric">Total Paid</th>
                <th className="numeric">Due Amount</th>
                <th>Payment Status</th>
                <th>Class Status</th>
                <th>Exam Info</th>
                <th>Email Receipt Status</th>
                <th style={{ textAlign: 'center', width: '130px' }}>Row Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, idx) => (
                <tr key={r.enrollment_id}>
                  <td style={{ color: 'var(--text-subtle)', textAlign: 'center', fontWeight: 600 }}>
                    {idx + 1}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-main)' }}>
                      {r.student_name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
                      ID: <strong>{r.student_id}</strong> | Enr: {r.enrollment_id}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
                      📞 {r.mobile_number || '—'} {r.email ? `• ✉️ ${r.email}` : ''}
                    </div>
                  </td>

                  <td>
                    <strong style={{ color: 'var(--aecs-primary)' }}>{r.course}</strong>
                    {r.level && <span className="badge badge-neutral" style={{ marginLeft: '4px' }}>{r.level}</span>}
                    <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
                      Enrolled: {r.enrollment_date || '—'}
                    </div>
                  </td>

                  <td>
                    <div style={{ fontWeight: 600 }}>{r.batch_name || '—'}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
                      {r.class_time || 'Timing TBD'}
                    </div>
                  </td>

                  <td>{r.teacher_name || '—'}</td>

                  <td>
                    <span className="badge badge-neutral">{r.class_mode || 'Physical'}</span>
                  </td>

                  <td className="numeric" style={{ fontWeight: 600 }}>
                    {formatMoney(r.net_fee)}
                    {r.discount > 0 && (
                      <div style={{ fontSize: '10.5px', color: 'var(--color-success)' }}>
                        Disc: -{formatMoney(r.discount)}
                      </div>
                    )}
                  </td>

                  <td className="numeric" style={{ color: 'var(--color-success)', fontWeight: 700 }}>
                    {formatMoney(r.total_paid)}
                  </td>

                  <td className="numeric" style={{ color: r.due_amount > 0 ? 'var(--color-danger)' : 'var(--color-success)', fontWeight: 800 }}>
                    {formatMoney(r.due_amount)}
                  </td>

                  <td>
                    <Badge status={r.payment_status} type="payment" />
                  </td>

                  <td>
                    <Badge status={r.class_status} type="class" />
                  </td>

                  <td>
                    {r.exam_booked === 'Yes' ? (
                      <div>
                        <span className="badge badge-upcoming">Exam: {r.exam_date || 'Booked'}</span>
                        {r.assessment_score && (
                          <div style={{ fontSize: '11px', color: 'var(--text-subtle)', marginTop: '2px' }}>
                            Score: {r.assessment_score}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-subtle)', fontSize: '12px' }}>No Exam</span>
                    )}
                  </td>

                  <td>
                    {r.last_receipt_no ? (
                      <div>
                        <span className="badge badge-sent">
                          Receipt #{r.last_receipt_no}
                        </span>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-subtle)', marginTop: '2px' }}>
                          {r.last_receipt_sent_date ? `Sent ${r.last_receipt_sent_date}` : 'Recorded'}
                        </div>
                      </div>
                    ) : (
                      <span className="badge badge-neutral">No Payment</span>
                    )}
                  </td>

                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                      {r.due_amount > 0 && (
                        <button
                          className="btn btn-sm btn-success btn-icon"
                          title="Record Payment"
                          onClick={() => onOpenPaymentForEnrollment(r)}
                        >
                          <CreditCard size={13} />
                        </button>
                      )}

                      {r.last_receipt_no && (
                        <button
                          className="btn btn-sm btn-outline btn-icon"
                          title="View Official Receipt"
                          onClick={() => onViewReceiptByNo(r.last_receipt_no!)}
                        >
                          <FileText size={13} />
                        </button>
                      )}

                      <button
                        className="btn btn-sm btn-secondary btn-icon"
                        title="Send Receipt Email"
                        disabled={emailSendingId === r.enrollment_id || !r.last_receipt_no}
                        onClick={() => handleSendEmail(r)}
                      >
                        <Mail size={13} />
                      </button>

                      <button
                        className="btn btn-sm btn-secondary btn-icon"
                        title="Edit Student Details"
                        onClick={() => onOpenEnrollment(r.course, r)}
                      >
                        <Edit2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && records.length === 0 && (
                <tr>
                  <td colSpan={14} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                    No matching class records found. Use "+ New Enrollment" to register students.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
