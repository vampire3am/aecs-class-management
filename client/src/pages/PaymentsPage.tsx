import React, { useState, useEffect } from 'react';
import {
  Search,
  Download,
  RefreshCw,
  CreditCard,
  FileText,
  Mail,
  Trash2,
  Calendar,
  Wallet
} from 'lucide-react';
import { Payment } from '../types/types';
import { api } from '../services/api';
import { Badge } from '../components/Badge';
import { formatMoney } from '../components/KPIStats';

interface PaymentsPageProps {
  onOpenPayment: () => void;
  onViewReceipt: (payment: Payment) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const PaymentsPage: React.FC<PaymentsPageProps> = ({
  onOpenPayment,
  onViewReceipt,
  onShowToast,
}) => {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [courseFilter, setCourseFilter] = useState<string>('All');
  const [methodFilter, setMethodFilter] = useState<string>('All');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const [resendingReceiptNo, setResendingReceiptNo] = useState<string | null>(null);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (courseFilter !== 'All') params.course = courseFilter;
      if (methodFilter !== 'All') params.payment_method = methodFilter;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const data = await api.getPayments(params);
      setPayments(data);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load payments', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, [courseFilter, methodFilter, startDate, endDate]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadPayments();
  };

  const handleResend = async (payment: Payment) => {
    setResendingReceiptNo(payment.receipt_no);
    try {
      const res = await api.resendPaymentReceipt(payment.receipt_no);
      onShowToast(res.message, 'success');
      loadPayments();
    } catch (err: any) {
      onShowToast(err.message || 'Failed to resend receipt email', 'error');
    } finally {
      setResendingReceiptNo(null);
    }
  };

  const handleDelete = async (receiptNo: string, amount: number) => {
    if (!window.confirm(`Are you sure you want to reverse / delete payment receipt ${receiptNo} (${formatMoney(amount)})?`)) {
      return;
    }
    try {
      await api.deletePayment(receiptNo);
      onShowToast(`Receipt ${receiptNo} deleted and balance recalculated`, 'success');
      loadPayments();
    } catch (err: any) {
      onShowToast(err.message || 'Failed to delete payment', 'error');
    }
  };

  const totalFilteredAmount = payments.reduce((sum, p) => sum + Number(p.payment_amount || 0), 0);

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            Student Fee Payments & Official Receipts Ledger
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
            Complete audit trail of all tuition receipts, digital wallet transfers, and email dispatch status
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={loadPayments}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          <a href={api.getExportCSVUrl('payments')} className="btn btn-secondary" download>
            <Download size={14} />
            <span>Export Payments CSV</span>
          </a>

          <button className="btn btn-success" onClick={onOpenPayment}>
            <CreditCard size={14} />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1F4E78 0%, #173b5c 100%)',
          color: '#ffffff',
          borderRadius: 'var(--radius-lg)',
          padding: '16px 20px',
          marginBottom: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ background: 'rgba(255,255,255,0.15)', padding: '10px', borderRadius: 'var(--radius-md)' }}>
            <Wallet size={24} />
          </div>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--aecs-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Filtered Collections Total
            </span>
            <div style={{ fontSize: '24px', fontWeight: 800 }}>
              {formatMoney(totalFilteredAmount)}
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right', fontSize: '13px', color: '#e2e8f0' }}>
          Total Transactions: <strong style={{ color: '#ffffff', fontSize: '16px' }}>{payments.length}</strong>
        </div>
      </div>

      {/* Filters Bar */}
      <form onSubmit={handleSearch} className="filter-bar">
        <div className="filter-group">
          <div className="search-input-wrapper">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Receipt #, Student Name, Email..."
            />
          </div>
          <button type="submit" className="btn btn-secondary btn-sm">Search</button>
        </div>

        <div className="filter-group">
          <select
            className="form-select"
            style={{ width: 'auto' }}
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="All">All Courses</option>
            <option value="IELTS">IELTS</option>
            <option value="PTE">PTE</option>
            <option value="Duolingo">Duolingo</option>
            <option value="German">German</option>
          </select>

          <select
            className="form-select"
            style={{ width: 'auto' }}
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
          >
            <option value="All">All Payment Methods</option>
            <option value="Cash">Cash</option>
            <option value="eSewa">eSewa</option>
            <option value="Khalti">Khalti</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Card">Card</option>
            <option value="Other">Other</option>
          </select>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-subtle)' }}>
            <span>From:</span>
            <input
              type="date"
              className="form-input"
              style={{ width: 'auto', padding: '4px 8px', fontSize: '12px' }}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span>To:</span>
            <input
              type="date"
              className="form-input"
              style={{ width: 'auto', padding: '4px 8px', fontSize: '12px' }}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
      </form>

      {/* Payments Ledger Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Receipt No.</th>
                <th>Payment Date</th>
                <th>Student Details</th>
                <th>Course & Batch</th>
                <th>Teacher</th>
                <th className="numeric">Net Fee</th>
                <th className="numeric">Amount Received</th>
                <th className="numeric">Total Paid</th>
                <th className="numeric">Balance Due</th>
                <th>Payment Method</th>
                <th>Email Status</th>
                <th>Email Sent At</th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.receipt_no}>
                  <td>
                    <strong style={{ color: 'var(--aecs-primary)', fontSize: '13px' }}>{p.receipt_no}</strong>
                  </td>
                  <td>{p.payment_date}</td>
                  <td>
                    <strong style={{ color: 'var(--text-main)' }}>{p.student_name}</strong>
                    <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
                      ID: {p.student_id} | Enr: {p.enrollment_id}
                    </div>
                  </td>

                  <td>
                    <strong>{p.course} {p.level ? `(${p.level})` : ''}</strong>
                    <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>{p.batch_name || '—'}</div>
                  </td>

                  <td>{p.teacher_name || '—'}</td>

                  <td className="numeric">{formatMoney(p.net_fee)}</td>

                  <td className="numeric" style={{ fontWeight: 800, color: 'var(--color-success)', fontSize: '14px' }}>
                    {formatMoney(p.payment_amount)}
                  </td>

                  <td className="numeric" style={{ fontWeight: 600 }}>{formatMoney(p.total_paid_after)}</td>

                  <td
                    className="numeric"
                    style={{
                      fontWeight: 700,
                      color: Number(p.due_amount_after) > 0 ? 'var(--color-danger)' : 'var(--color-success)',
                    }}
                  >
                    {formatMoney(p.due_amount_after)}
                  </td>

                  <td><span className="badge badge-neutral">{p.payment_method}</span></td>

                  <td>
                    <Badge status={p.receipt_email_status} type="email" />
                  </td>

                  <td style={{ fontSize: '11.5px', color: 'var(--text-subtle)' }}>
                    {p.email_sent_date ? p.email_sent_date : '—'}
                  </td>

                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                      <button
                        className="btn btn-sm btn-primary btn-icon"
                        title="View Official Receipt"
                        onClick={() => onViewReceipt(p)}
                      >
                        <FileText size={13} />
                      </button>

                      <button
                        className="btn btn-sm btn-secondary btn-icon"
                        title="Resend Receipt Email"
                        disabled={resendingReceiptNo === p.receipt_no || !p.email}
                        onClick={() => handleResend(p)}
                      >
                        <Mail size={13} />
                      </button>

                      <button
                        className="btn btn-sm btn-danger btn-icon"
                        title="Delete / Reverse Payment"
                        onClick={() => handleDelete(p.receipt_no, p.payment_amount)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && payments.length === 0 && (
                <tr>
                  <td colSpan={13} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                    No payment records match your filters.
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
