import React, { useState } from 'react';
import { X, Printer, Mail, CheckCircle, ShieldCheck, Download } from 'lucide-react';
import { Payment } from '../types/types';
import { api } from '../services/api';
import { formatMoney } from './KPIStats';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: Payment | null;
  onResentEmail?: (msg: string) => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  payment,
  onResentEmail,
}) => {
  const [resending, setResending] = useState<boolean>(false);
  const [resendSuccess, setResendSuccess] = useState<string>('');
  const [resendError, setResendError] = useState<string>('');

  if (!isOpen || !payment) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleResend = async () => {
    setResending(true);
    setResendSuccess('');
    setResendError('');
    try {
      const res = await api.resendPaymentReceipt(payment.receipt_no);
      setResendSuccess(res.message);
      if (onResentEmail) onResentEmail(res.message);
    } catch (err: any) {
      setResendError(err.message || 'Failed to resend receipt email');
    } finally {
      setResending(false);
    }
  };

  const isFullPaid = Number(payment.due_amount_after) <= 0.009;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog lg" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '740px' }}>
        <div className="modal-header no-print">
          <h2>Official Student Payment Receipt</h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-content printable-receipt-area" style={{ padding: '0', background: '#ffffff' }}>
          {/* Printable Receipt Canvas */}
          <div
            style={{
              padding: '28px',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
              color: '#0f172a',
            }}
          >
            {/* Receipt Header */}
            <div
              style={{
                borderBottom: '2px solid #1F4E78',
                paddingBottom: '16px',
                marginBottom: '18px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      background: '#1F4E78',
                      color: '#ffffff',
                      fontWeight: 900,
                      fontSize: '18px',
                      padding: '4px 10px',
                      borderRadius: '4px',
                    }}
                  >
                    AECS
                  </div>
                  <h1 style={{ fontSize: '18px', fontWeight: 800, color: '#1F4E78', margin: 0 }}>
                    Abroad Education Consultancy Services Pvt. Ltd.
                  </h1>
                </div>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '6px' }}>
                  Adwait Marga, Purano Buspark, Bagbazar, Kathmandu, Nepal
                </div>
                <div style={{ fontSize: '12px', color: '#475569' }}>
                  Contact: +977-1-422XXXX / info@aecs.edu.np • Academic Session 2083/84
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div
                  style={{
                    display: 'inline-block',
                    background: '#1F4E78',
                    color: '#ffffff',
                    padding: '4px 12px',
                    borderRadius: '4px',
                    fontWeight: 800,
                    fontSize: '13px',
                  }}
                >
                  OFFICIAL RECEIPT
                </div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginTop: '6px' }}>
                  {payment.receipt_no}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  Date: <strong>{payment.payment_date}</strong>
                </div>
              </div>
            </div>

            {/* Student & Course Summary Table */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '16px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                padding: '14px 18px',
                marginBottom: '20px',
                fontSize: '13px',
              }}
            >
              <div>
                <div style={{ marginBottom: '6px' }}>
                  <span style={{ color: '#64748b', width: '110px', display: 'inline-block' }}>Student Name:</span>
                  <strong style={{ color: '#0f172a', fontSize: '14px' }}>{payment.student_name}</strong>
                </div>
                <div style={{ marginBottom: '6px' }}>
                  <span style={{ color: '#64748b', width: '110px', display: 'inline-block' }}>Student ID:</span>
                  <strong>{payment.student_id}</strong>
                </div>
                <div style={{ marginBottom: '6px' }}>
                  <span style={{ color: '#64748b', width: '110px', display: 'inline-block' }}>Enrollment ID:</span>
                  <strong>{payment.enrollment_id}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', width: '110px', display: 'inline-block' }}>Email:</span>
                  <span>{payment.email || '—'}</span>
                </div>
              </div>

              <div>
                <div style={{ marginBottom: '6px' }}>
                  <span style={{ color: '#64748b', width: '110px', display: 'inline-block' }}>Course & Level:</span>
                  <strong style={{ color: '#1F4E78' }}>
                    {payment.course} {payment.level ? `(${payment.level})` : ''}
                  </strong>
                </div>
                <div style={{ marginBottom: '6px' }}>
                  <span style={{ color: '#64748b', width: '110px', display: 'inline-block' }}>Batch:</span>
                  <strong>{payment.batch_name || '—'}</strong>
                </div>
                <div style={{ marginBottom: '6px' }}>
                  <span style={{ color: '#64748b', width: '110px', display: 'inline-block' }}>Teacher:</span>
                  <span>{payment.teacher_name || '—'}</span>
                </div>
                <div>
                  <span style={{ color: '#64748b', width: '110px', display: 'inline-block' }}>Class Time:</span>
                  <span>{payment.class_time || '—'}</span>
                </div>
              </div>
            </div>

            {/* Financial Ledger Table */}
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13.5px',
                marginBottom: '20px',
              }}
            >
              <thead>
                <tr style={{ background: '#1F4E78', color: '#ffffff' }}>
                  <th style={{ padding: '8px 12px', textAlign: 'left', borderRadius: '4px 0 0 0' }}>Description</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right', borderRadius: '0 4px 0 0' }}>Amount (NPR)</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '8px 12px' }}>Total Course Tuition Fee</td>
                  <td style={{ padding: '8px 12px', textAlign: 'right' }}>{formatMoney(payment.course_fee)}</td>
                </tr>
                {payment.discount > 0 && (
                  <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#16a34a' }}>
                    <td style={{ padding: '8px 12px' }}>Scholarship / Special Discount Applied</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right' }}>- {formatMoney(payment.discount)}</td>
                  </tr>
                )}
                <tr style={{ borderBottom: '2px solid #cbd5e1', fontWeight: 600, background: '#f8fafc' }}>
                  <td style={{ padding: '8px 12px' }}>Net Course Fee Payable</td>
                  <td style={{ padding: '8px 12px', textAlign: 'right' }}>{formatMoney(payment.net_fee)}</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#ecfdf5', color: '#15803d', fontWeight: 700 }}>
                  <td style={{ padding: '10px 12px', fontSize: '14px' }}>
                    AMOUNT RECEIVED THIS TRANSACTION ({payment.payment_method})
                  </td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', fontSize: '15px' }}>
                    {formatMoney(payment.payment_amount)}
                  </td>
                </tr>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '8px 12px', color: '#64748b' }}>Cumulative Total Paid After Transaction</td>
                  <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 600 }}>
                    {formatMoney(payment.total_paid_after)}
                  </td>
                </tr>
                <tr
                  style={{
                    borderTop: '2px solid #1F4E78',
                    fontWeight: 800,
                    fontSize: '14.5px',
                    background: isFullPaid ? '#f0fdf4' : '#fffbeb',
                  }}
                >
                  <td style={{ padding: '10px 12px' }}>
                    OUTSTANDING DUE BALANCE
                    {isFullPaid ? (
                      <span style={{ color: '#16a34a', marginLeft: '10px', fontSize: '12px' }}>[CLEARED / FULLY PAID]</span>
                    ) : (
                      <span style={{ color: '#d97706', marginLeft: '10px', fontSize: '12px' }}>[PARTIAL PAYMENT]</span>
                    )}
                  </td>
                  <td
                    style={{
                      padding: '10px 12px',
                      textAlign: 'right',
                      color: isFullPaid ? '#16a34a' : '#b45309',
                    }}
                  >
                    {formatMoney(payment.due_amount_after)}
                  </td>
                </tr>
              </tbody>
            </table>

            {payment.remarks && (
              <div
                style={{
                  fontSize: '12px',
                  color: '#475569',
                  background: '#f8fafc',
                  border: '1px dashed #cbd5e1',
                  padding: '8px 12px',
                  borderRadius: '4px',
                  marginBottom: '20px',
                }}
              >
                <strong>Remarks / Reference:</strong> {payment.remarks}
              </div>
            )}

            {/* Verification Stamp & Signatures */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                marginTop: '32px',
                paddingTop: '20px',
                borderTop: '1px solid #e2e8f0',
              }}
            >
              <div style={{ fontSize: '11px', color: '#64748b', maxWidth: '340px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#16a34a', fontWeight: 700, marginBottom: '4px' }}>
                  <ShieldCheck size={14} />
                  <span>Computer Generated Official AECS Receipt</span>
                </div>
                This receipt is system validated and electronically verified. For any billing questions, present receipt number {payment.receipt_no} at the admissions counter.
              </div>

              <div style={{ textAlign: 'center', width: '200px' }}>
                <div
                  style={{
                    borderBottom: '1px solid #0f172a',
                    marginBottom: '6px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#1F4E78',
                    fontFamily: 'cursive',
                    fontWeight: 700,
                  }}
                >
                  Authorized Signature
                </div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>
                  Accounts & Admissions Officer
                </div>
                <div style={{ fontSize: '10.5px', color: '#64748b' }}>AECS Kathmandu</div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Action Controls (Hidden on Print) */}
        <div className="modal-footer no-print">
          {resendSuccess && (
            <span style={{ color: 'var(--color-success)', fontSize: '12.5px', marginRight: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <CheckCircle size={14} />
              <span>{resendSuccess}</span>
            </span>
          )}
          {resendError && (
            <span style={{ color: 'var(--color-danger)', fontSize: '12.5px', marginRight: 'auto' }}>
              {resendError}
            </span>
          )}

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleResend}
            disabled={resending || !payment.email}
            title="Resend receipt email to student"
          >
            <Mail size={14} />
            <span>{resending ? 'Sending Email...' : 'Resend Receipt Email'}</span>
          </button>

          <button type="button" className="btn btn-primary" onClick={handlePrint}>
            <Printer size={15} />
            <span>Print Official Receipt</span>
          </button>

          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
