import React, { useState, useEffect } from 'react';
import { Mail, Search, RefreshCw, Eye, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import { EmailLog } from '../types/types';
import { api } from '../services/api';
import { EmailPreviewModal } from '../components/EmailPreviewModal';

interface EmailOutboxPageProps {
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const EmailOutboxPage: React.FC<EmailOutboxPageProps> = ({ onShowToast }) => {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  const [selectedLog, setSelectedLog] = useState<EmailLog | null>(null);
  const [testEmail, setTestEmail] = useState<string>('');
  const [sendingTest, setSendingTest] = useState<boolean>(false);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const data = await api.getEmailLogs({ search });
      setLogs(data);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load email outbox logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs();
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmail) return;

    setSendingTest(true);
    try {
      const res = await api.sendTestEmail(testEmail);
      onShowToast(res.message, res.success ? 'success' : 'warning');
      setTestEmail('');
      loadLogs();
    } catch (err: any) {
      onShowToast(err.message || 'Failed to send test email', 'error');
    } finally {
      setSendingTest(false);
    }
  };

  const handleViewLog = async (id: number) => {
    try {
      const full = await api.getEmailLog(id);
      setSelectedLog(full);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load email preview', 'error');
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            Automated Email Outbox & Dispatcher Logs
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
            Real-time tracking of sent official student payment receipts and test dispatches
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={loadLogs}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh Outbox</span>
          </button>
        </div>
      </div>

      {/* Test Email Dispatch Card */}
      <div className="card" style={{ marginBottom: '16px', background: '#f8fafc' }}>
        <div className="card-body" style={{ padding: '14px 18px' }}>
          <form onSubmit={handleSendTest} style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, color: 'var(--aecs-primary)' }}>
              <Send size={15} />
              <span>Send Test Email Dispatch:</span>
            </div>
            <input
              type="email"
              className="form-input"
              style={{ flex: 1, minWidth: '220px', maxWidth: '380px' }}
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="recipient@example.com"
              required
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={sendingTest}>
              {sendingTest ? 'Dispatching...' : 'Dispatch Test Email'}
            </button>
            <span style={{ fontSize: '11.5px', color: 'var(--text-subtle)' }}>
              (Logged immediately in outbox; relayed to SMTP server if configured in Settings)
            </span>
          </form>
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
              placeholder="Search recipient email, subject, receipt #..."
            />
          </div>
          <button type="submit" className="btn btn-secondary btn-sm">Search</button>
        </div>
      </form>

      {/* Outbox Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Log ID</th>
                <th>Recipient Email</th>
                <th>Subject Line</th>
                <th>Linked Receipt No.</th>
                <th>Status</th>
                <th>Sent At</th>
                <th style={{ textAlign: 'center' }}>Inspect Email</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td><strong>#{l.id}</strong></td>
                  <td>
                    <strong style={{ color: 'var(--text-main)' }}>{l.recipient}</strong>
                  </td>
                  <td>
                    <div style={{ maxWidth: '340px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {l.subject}
                    </div>
                  </td>
                  <td>
                    {l.receipt_no ? (
                      <span className="badge badge-neutral">{l.receipt_no}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <span
                      className="badge"
                      style={{
                        background: l.status === 'SENT' ? '#dcfce7' : '#fee2e2',
                        color: l.status === 'SENT' ? '#166534' : '#991b1b',
                      }}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--text-subtle)' }}>{l.sent_at}</td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => handleViewLog(l.id)}
                      title="Inspect Rendered HTML Email"
                    >
                      <Eye size={13} />
                      <span>Preview</span>
                    </button>
                  </td>
                </tr>
              ))}

              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                    No dispatched email logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Email Preview Modal */}
      <EmailPreviewModal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        emailLog={selectedLog}
      />
    </div>
  );
};
