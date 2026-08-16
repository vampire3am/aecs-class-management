import React, { useState, useEffect } from 'react';
import {
  Search,
  UserPlus,
  CreditCard,
  Download,
  RefreshCw,
  Edit2,
  FileText,
  Mail,
  GraduationCap,
  Calendar
} from 'lucide-react';
import { Batch, Enrollment, Payment } from '../types/types';
import { api } from '../services/api';
import { Badge } from '../components/Badge';
import { formatMoney } from '../components/KPIStats';

interface CoursePageProps {
  courseName: 'IELTS' | 'PTE' | 'Duolingo' | 'German';
  onOpenEnrollment: (course: string, editEnrollment?: Enrollment) => void;
  onOpenPaymentForEnrollment: (enrollment: Enrollment) => void;
  onViewReceiptByNo: (receiptNo: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const CoursePage: React.FC<CoursePageProps> = ({
  courseName,
  onOpenEnrollment,
  onOpenPaymentForEnrollment,
  onViewReceiptByNo,
  onShowToast,
}) => {
  const [records, setRecords] = useState<Enrollment[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [paymentFilter, setPaymentFilter] = useState<string>('All');
  const [classFilter, setClassFilter] = useState<string>('All');

  const loadData = async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = { course: courseName };
      if (search) params.search = search;
      if (selectedBatchId !== 'All') params.batch_id = selectedBatchId;
      if (selectedLevel !== 'All') params.level = selectedLevel;
      if (paymentFilter !== 'All') params.payment_status = paymentFilter;
      if (classFilter !== 'All') params.class_status = classFilter;

      const [enrList, batchList] = await Promise.all([
        api.getEnrollments(params),
        api.getActiveBatchesByCourse(courseName),
      ]);

      setRecords(enrList);
      setBatches(batchList);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load course data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [courseName, selectedBatchId, selectedLevel, paymentFilter, classFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  // Quick stats calculation
  const totalEnrolled = records.length;
  const activeCount = records.filter((r) => r.class_status.toLowerCase() === 'active').length;
  const totalNet = records.reduce((sum, r) => sum + Number(r.net_fee || 0), 0);
  const totalPaid = records.reduce((sum, r) => sum + Number(r.total_paid || 0), 0);
  const totalDue = records.reduce((sum, r) => sum + Number(r.due_amount || 0), 0);

  return (
    <div>
      {/* Header & Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              background: 'var(--aecs-primary)',
              color: '#ffffff',
              padding: '8px 12px',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GraduationCap size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)', margin: 0 }}>
              {courseName} Class Records & Workspace
            </h2>
            <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
              Dedicated roster, attendance batches & fee collection for {courseName}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={loadData} title="Refresh Table">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          <a href={api.getExportCSVUrl(courseName.toLowerCase())} className="btn btn-secondary" download>
            <Download size={14} />
            <span>Export {courseName} CSV</span>
          </a>

          <button className="btn btn-primary" onClick={() => onOpenEnrollment(courseName)}>
            <UserPlus size={14} />
            <span>+ Enroll into {courseName}</span>
          </button>
        </div>
      </div>

      {/* Mini KPI Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div style={{ background: '#ffffff', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <span style={{ fontSize: '11.5px', color: 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase' }}>Enrolled Students</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)' }}>
            {totalEnrolled} <span style={{ fontSize: '12px', color: 'var(--color-success)', fontWeight: 600 }}>({activeCount} Active)</span>
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <span style={{ fontSize: '11.5px', color: 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase' }}>Net Tuition Fees</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--aecs-primary)' }}>{formatMoney(totalNet)}</div>
        </div>

        <div style={{ background: '#ffffff', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <span style={{ fontSize: '11.5px', color: 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase' }}>Fee Collected</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-success)' }}>{formatMoney(totalPaid)}</div>
        </div>

        <div style={{ background: '#ffffff', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-sm)' }}>
          <span style={{ fontSize: '11.5px', color: 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase' }}>Outstanding Due</span>
          <div style={{ fontSize: '18px', fontWeight: 800, color: totalDue > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
            {formatMoney(totalDue)}
          </div>
        </div>
      </div>

      {/* Active Batches Pills */}
      {batches.length > 0 && (
        <div style={{ background: '#ffffff', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '10px 14px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-subtle)', whiteSpace: 'nowrap' }}>
            Active Batches:
          </span>
          <button
            className={`btn btn-sm ${selectedBatchId === 'All' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSelectedBatchId('All')}
          >
            All ({records.length})
          </button>
          {batches.map((b) => (
            <button
              key={b.batch_id}
              className={`btn btn-sm ${selectedBatchId === b.batch_id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSelectedBatchId(b.batch_id)}
            >
              {b.batch_name} ({b.class_time}) • {b.available_seats || 0} seats left
            </button>
          ))}
        </div>
      )}

      {/* German CEFR Level Filter */}
      {courseName === 'German' && (
        <div className="tabs-nav">
          {['All', 'A1', 'A2', 'B1', 'B2'].map((lvl) => (
            <button
              key={lvl}
              className={`tab-btn ${selectedLevel === lvl ? 'active' : ''}`}
              onClick={() => setSelectedLevel(lvl)}
            >
              {lvl === 'All' ? 'All German Levels' : `German ${lvl}`}
            </button>
          ))}
        </div>
      )}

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
              placeholder={`Search ${courseName} students, phone, email...`}
            />
          </div>
          <button type="submit" className="btn btn-secondary btn-sm">Search</button>
        </div>

        <div className="filter-group">
          <select
            className="form-select"
            style={{ width: 'auto', fontSize: '12.5px' }}
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
          >
            <option value="All">Payment: All</option>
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
            <option value="All">Class Status: All</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Dropped">Dropped</option>
            <option value="On Hold">On Hold</option>
          </select>
        </div>
      </form>

      {/* Table Data Grid */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '45px' }}>S.N.</th>
                <th>Student ID</th>
                <th>Enrollment ID</th>
                <th>Student Name</th>
                <th>Mobile / WhatsApp</th>
                <th>Email</th>
                {courseName === 'German' && <th>Level</th>}
                <th>Batch</th>
                <th>Class Time</th>
                <th>Teacher</th>
                <th>Mode</th>
                <th className="numeric">Net Fee</th>
                <th className="numeric">Total Paid</th>
                <th className="numeric">Due Amount</th>
                <th>Payment Status</th>
                <th>Class Status</th>
                <th>Exam Date</th>
                <th>Receipt No.</th>
                <th style={{ textAlign: 'center', width: '130px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, idx) => (
                <tr key={r.enrollment_id}>
                  <td style={{ color: 'var(--text-subtle)', textAlign: 'center' }}>{idx + 1}</td>
                  <td><strong>{r.student_id}</strong></td>
                  <td style={{ color: 'var(--text-subtle)' }}>{r.enrollment_id}</td>
                  <td>
                    <strong style={{ color: 'var(--text-main)', fontSize: '13.5px' }}>{r.student_name}</strong>
                  </td>
                  <td>{r.mobile_number || r.whatsapp_number || '—'}</td>
                  <td>{r.email || '—'}</td>
                  {courseName === 'German' && (
                    <td><span className="badge badge-neutral">{r.level || 'A1'}</span></td>
                  )}
                  <td>{r.batch_name || '—'}</td>
                  <td>{r.class_time || '—'}</td>
                  <td>{r.teacher_name || '—'}</td>
                  <td><span className="badge badge-neutral">{r.class_mode || 'Physical'}</span></td>
                  <td className="numeric" style={{ fontWeight: 600 }}>{formatMoney(r.net_fee)}</td>
                  <td className="numeric" style={{ color: 'var(--color-success)', fontWeight: 700 }}>
                    {formatMoney(r.total_paid)}
                  </td>
                  <td className="numeric" style={{ color: r.due_amount > 0 ? 'var(--color-danger)' : 'var(--color-success)', fontWeight: 800 }}>
                    {formatMoney(r.due_amount)}
                  </td>
                  <td><Badge status={r.payment_status} type="payment" /></td>
                  <td><Badge status={r.class_status} type="class" /></td>
                  <td>{r.exam_date || '—'}</td>
                  <td>
                    {r.last_receipt_no ? (
                      <span className="badge badge-sent">{r.last_receipt_no}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                      {r.due_amount > 0 && (
                        <button
                          className="btn btn-sm btn-success btn-icon"
                          title="Collect Payment & Issue Receipt"
                          onClick={() => onOpenPaymentForEnrollment(r)}
                        >
                          <CreditCard size={13} />
                        </button>
                      )}

                      {r.last_receipt_no && (
                        <button
                          className="btn btn-sm btn-outline btn-icon"
                          title="View / Print Receipt"
                          onClick={() => onViewReceiptByNo(r.last_receipt_no!)}
                        >
                          <FileText size={13} />
                        </button>
                      )}

                      <button
                        className="btn btn-sm btn-secondary btn-icon"
                        title="Edit Student Info"
                        onClick={() => onOpenEnrollment(courseName, r)}
                      >
                        <Edit2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && records.length === 0 && (
                <tr>
                  <td colSpan={courseName === 'German' ? 19 : 18} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                    No {courseName} students found matching your filters.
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
