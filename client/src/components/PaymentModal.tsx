import React, { useState, useEffect } from 'react';
import { X, CreditCard, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Enrollment, Payment } from '../types/types';
import { api } from '../services/api';
import { formatMoney } from './KPIStats';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (payment: Payment, enrollment: Enrollment) => void;
  targetEnrollment?: Enrollment | null;
  onViewReceipt?: (payment: Payment) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  targetEnrollment = null,
  onViewReceipt,
}) => {
  const [allEnrollments, setAllEnrollments] = useState<Enrollment[]>([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>('');
  const [currentEnrollment, setCurrentEnrollment] = useState<Enrollment | null>(null);

  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState<string>('');
  const [sendEmail, setSendEmail] = useState<boolean>(true);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Load unpaid enrollments if no target passed
  useEffect(() => {
    if (!isOpen) return;
    if (targetEnrollment) {
      setCurrentEnrollment(targetEnrollment);
      setSelectedEnrollmentId(targetEnrollment.enrollment_id);
      setPaymentAmount(targetEnrollment.due_amount > 0 ? targetEnrollment.due_amount : 0);
    } else {
      async function loadUnpaid() {
        try {
          const list = await api.getEnrollments({ payment_status: 'All' });
          setAllEnrollments(list);
          const firstDue = list.find((e) => e.due_amount > 0);
          if (firstDue) {
            setSelectedEnrollmentId(firstDue.enrollment_id);
            setCurrentEnrollment(firstDue);
            setPaymentAmount(firstDue.due_amount);
          } else if (list.length > 0) {
            setSelectedEnrollmentId(list[0].enrollment_id);
            setCurrentEnrollment(list[0]);
            setPaymentAmount(list[0].due_amount);
          }
        } catch (err) {
          console.error('Error loading enrollments:', err);
        }
      }
      loadUnpaid();
    }
    setError('');
  }, [isOpen, targetEnrollment]);

  const handleEnrollmentSelect = (enrId: string) => {
    setSelectedEnrollmentId(enrId);
    const found = allEnrollments.find((e) => e.enrollment_id === enrId);
    if (found) {
      setCurrentEnrollment(found);
      setPaymentAmount(found.due_amount > 0 ? found.due_amount : 0);
    }
  };

  const handlePayFull = () => {
    if (currentEnrollment) {
      setPaymentAmount(currentEnrollment.due_amount);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEnrollment) {
      setError('Please select a student enrollment record');
      return;
    }

    const amount = Number(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Enter a valid payment amount greater than zero');
      return;
    }

    if (amount - currentEnrollment.due_amount > 0.009) {
      setError(`Payment amount cannot exceed current outstanding due balance of ${formatMoney(currentEnrollment.due_amount)}`);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.createPayment({
        enrollment_id: currentEnrollment.enrollment_id,
        payment_amount: amount,
        payment_method: paymentMethod,
        payment_date: paymentDate,
        remarks,
        send_email: sendEmail,
      });

      if (res.enrollment.due_amount <= 0.009) {
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch (_) {}
      }

      onSuccess(res.payment, res.enrollment);
      onClose();

      if (onViewReceipt) {
        onViewReceipt(res.payment);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to record payment');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Record Student Fee Payment</h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-content">
            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: '6px', marginBottom: '14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {!targetEnrollment && (
              <div className="form-group">
                <label className="form-label">Select Student / Enrollment</label>
                <select
                  className="form-select"
                  value={selectedEnrollmentId}
                  onChange={(e) => handleEnrollmentSelect(e.target.value)}
                  required
                >
                  <option value="">-- Choose Student Record --</option>
                  {allEnrollments.map((enr) => (
                    <option key={enr.enrollment_id} value={enr.enrollment_id}>
                      {enr.student_name} ({enr.course}) — Due: {formatMoney(enr.due_amount)} [{enr.enrollment_id}]
                    </option>
                  ))}
                </select>
              </div>
            )}

            {currentEnrollment && (
              <div
                style={{
                  background: 'var(--aecs-sub-light)',
                  border: '1px solid #bfdbfe',
                  borderRadius: 'var(--radius-md)',
                  padding: '14px',
                  marginBottom: '16px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
                      {currentEnrollment.student_name}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--text-subtle)', marginLeft: '8px' }}>
                      ({currentEnrollment.student_id})
                    </span>
                  </div>
                  <span
                    style={{
                      background: 'var(--aecs-primary)',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    {currentEnrollment.course} {currentEnrollment.level || ''}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', fontSize: '12.5px', marginTop: '6px' }}>
                  <div>
                    <span style={{ color: 'var(--text-subtle)' }}>Net Course Fee:</span>
                    <div style={{ fontWeight: 700 }}>{formatMoney(currentEnrollment.net_fee)}</div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-subtle)' }}>Total Paid So Far:</span>
                    <div style={{ fontWeight: 700, color: 'var(--color-success)' }}>{formatMoney(currentEnrollment.total_paid)}</div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-subtle)' }}>Outstanding Due:</span>
                    <div style={{ fontWeight: 800, color: currentEnrollment.due_amount > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                      {formatMoney(currentEnrollment.due_amount)}
                    </div>
                  </div>
                </div>

                {currentEnrollment.batch_name && (
                  <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-subtle)' }}>
                    Batch: <strong>{currentEnrollment.batch_name}</strong> | Teacher: <strong>{currentEnrollment.teacher_name || 'Assigned'}</strong>
                  </div>
                )}
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label">Payment Amount (NPR) *</label>
                  {currentEnrollment && currentEnrollment.due_amount > 0 && (
                    <button
                      type="button"
                      onClick={handlePayFull}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--aecs-primary)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Pay Full ({formatMoney(currentEnrollment.due_amount)})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  className="form-input"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  min="1"
                  max={currentEnrollment ? currentEnrollment.due_amount : undefined}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Payment Method *</label>
                <select
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  required
                >
                  <option value="Cash">Cash (Office Counter)</option>
                  <option value="eSewa">eSewa Mobile Wallet</option>
                  <option value="Khalti">Khalti Mobile Wallet</option>
                  <option value="Bank Transfer">Bank Direct Transfer / QR</option>
                  <option value="Card">POS Card Swipe</option>
                  <option value="Other">Other Digital Method</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Payment Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Transaction Reference / Remarks</label>
                <input
                  type="text"
                  className="form-input"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g. eSewa Ref ID #983214 / Cash slip #102"
                />
              </div>
            </div>

            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginTop: '4px' }}>
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                />
                <span>
                  Instantly dispatch official branded HTML receipt email to{' '}
                  <strong>{currentEnrollment?.email || 'student email'}</strong>
                </span>
              </label>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={loading}>
              <CreditCard size={15} />
              <span>{loading ? 'Recording Payment...' : 'Record Payment & Issue Receipt'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
