import React, { useState, useEffect } from 'react';
import { Search, UserCheck, RefreshCw, Eye, BookOpen, CreditCard, X } from 'lucide-react';
import { Student, Enrollment, Payment } from '../types/types';
import { api } from '../services/api';
import { formatMoney } from '../components/KPIStats';
import { Badge } from '../components/Badge';

interface StudentsPageProps {
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
  onOpenEnrollment: (course?: string) => void;
  onViewReceiptByNo: (receiptNo: string) => void;
}

export const StudentsPage: React.FC<StudentsPageProps> = ({
  onShowToast,
  onOpenEnrollment,
  onViewReceiptByNo,
}) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  const [selectedStudent, setSelectedStudent] = useState<Student & { enrollments: Enrollment[]; payments: Payment[] } | null>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const data = await api.getStudents({ search });
      setStudents(data);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load students', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadStudents();
  };

  const handleOpenDetails = async (studentId: string) => {
    try {
      setDetailsLoading(true);
      const full = await api.getStudent(studentId);
      setSelectedStudent(full);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to fetch student details', 'error');
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            Universal Student Directory
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
            Central student profiles, cross-course history, contact data, and multi-program billing
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={loadStudents}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
          <button className="btn btn-primary" onClick={() => onOpenEnrollment()}>
            <UserCheck size={14} />
            <span>+ Enroll New Student</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <form onSubmit={handleSearch} className="filter-bar">
        <div className="filter-group">
          <div className="search-input-wrapper" style={{ minWidth: '320px' }}>
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by student name, ID, phone, or email..."
            />
          </div>
          <button type="submit" className="btn btn-secondary btn-sm">Search</button>
        </div>
      </form>

      {/* Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Full Name</th>
                <th>Mobile Number</th>
                <th>WhatsApp</th>
                <th>Email Address</th>
                <th>Address</th>
                <th className="numeric">Enrollments</th>
                <th className="numeric">Total Tuition</th>
                <th className="numeric">Total Paid</th>
                <th className="numeric">Outstanding Due</th>
                <th style={{ textAlign: 'center' }}>Profile</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.student_id}>
                  <td>
                    <strong style={{ color: 'var(--aecs-primary)' }}>{s.student_id}</strong>
                  </td>
                  <td>
                    <strong style={{ color: 'var(--text-main)', fontSize: '13.5px' }}>{s.student_name}</strong>
                  </td>
                  <td>{s.mobile_number || '—'}</td>
                  <td>{s.whatsapp_number || '—'}</td>
                  <td>{s.email || '—'}</td>
                  <td style={{ color: 'var(--text-subtle)', fontSize: '12px' }}>{s.address || '—'}</td>
                  <td className="numeric">
                    <span className="badge badge-neutral">{s.total_enrollments || 0} Programs</span>
                  </td>
                  <td className="numeric" style={{ fontWeight: 600 }}>{formatMoney(s.total_net_fee || 0)}</td>
                  <td className="numeric" style={{ color: 'var(--color-success)', fontWeight: 700 }}>
                    {formatMoney(s.total_paid || 0)}
                  </td>
                  <td
                    className="numeric"
                    style={{
                      fontWeight: 800,
                      color: Number(s.total_due) > 0 ? 'var(--color-danger)' : 'var(--color-success)',
                    }}
                  >
                    {formatMoney(s.total_due || 0)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => handleOpenDetails(s.student_id)}
                      title="View Full Profile & History"
                    >
                      <Eye size={13} />
                      <span>History</span>
                    </button>
                  </td>
                </tr>
              ))}

              {!loading && students.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                    No students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Profile & History Modal */}
      {selectedStudent && (
        <div className="modal-backdrop" onClick={() => setSelectedStudent(null)}>
          <div className="modal-dialog lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Student Dossier: {selectedStudent.student_name} ({selectedStudent.student_id})</h2>
              <button className="modal-close-btn" onClick={() => setSelectedStudent(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-content">
              {/* Contact Summary */}
              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '6px', border: '1px solid var(--border-subtle)', marginBottom: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', fontSize: '13px' }}>
                <div>
                  <span style={{ color: 'var(--text-subtle)' }}>Mobile:</span>
                  <div><strong>{selectedStudent.mobile_number || '—'}</strong></div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-subtle)' }}>WhatsApp:</span>
                  <div><strong>{selectedStudent.whatsapp_number || '—'}</strong></div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-subtle)' }}>Email:</span>
                  <div><strong>{selectedStudent.email || '—'}</strong></div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-subtle)' }}>Location:</span>
                  <div><strong>{selectedStudent.address || '—'}</strong></div>
                </div>
              </div>

              {/* Course Enrollments Section */}
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--aecs-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BookOpen size={16} />
                <span>Enrolled Programs & Classes ({selectedStudent.enrollments.length})</span>
              </h3>

              <div className="table-container" style={{ marginBottom: '16px' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Enrollment ID</th>
                      <th>Course</th>
                      <th>Batch</th>
                      <th>Class Time</th>
                      <th className="numeric">Net Fee</th>
                      <th className="numeric">Paid</th>
                      <th className="numeric">Due</th>
                      <th>Payment Status</th>
                      <th>Class Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStudent.enrollments.map((enr) => (
                      <tr key={enr.enrollment_id}>
                        <td><strong>{enr.enrollment_id}</strong></td>
                        <td><strong>{enr.course} {enr.level ? `(${enr.level})` : ''}</strong></td>
                        <td>{enr.batch_name || '—'}</td>
                        <td>{enr.class_time || '—'}</td>
                        <td className="numeric">{formatMoney(enr.net_fee)}</td>
                        <td className="numeric" style={{ color: 'var(--color-success)', fontWeight: 700 }}>
                          {formatMoney(enr.total_paid)}
                        </td>
                        <td className="numeric" style={{ color: enr.due_amount > 0 ? 'var(--color-danger)' : 'var(--color-success)', fontWeight: 800 }}>
                          {formatMoney(enr.due_amount)}
                        </td>
                        <td><Badge status={enr.payment_status} type="payment" /></td>
                        <td><Badge status={enr.class_status} type="class" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Payment History Section */}
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--aecs-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CreditCard size={16} />
                <span>Payment Receipts & Ledger ({selectedStudent.payments.length})</span>
              </h3>

              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Receipt No.</th>
                      <th>Date</th>
                      <th>Course</th>
                      <th className="numeric">Amount Paid</th>
                      <th>Method</th>
                      <th>Email Status</th>
                      <th style={{ textAlign: 'center' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedStudent.payments.map((p) => (
                      <tr key={p.receipt_no}>
                        <td><strong>{p.receipt_no}</strong></td>
                        <td>{p.payment_date}</td>
                        <td>{p.course}</td>
                        <td className="numeric" style={{ color: 'var(--color-success)', fontWeight: 700 }}>
                          {formatMoney(p.payment_amount)}
                        </td>
                        <td><span className="badge badge-neutral">{p.payment_method}</span></td>
                        <td><Badge status={p.receipt_email_status} type="email" /></td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={() => {
                              setSelectedStudent(null);
                              onViewReceiptByNo(p.receipt_no);
                            }}
                          >
                            View Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                    {selectedStudent.payments.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '16px', color: 'var(--text-subtle)' }}>
                          No payments recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedStudent(null)}>
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
