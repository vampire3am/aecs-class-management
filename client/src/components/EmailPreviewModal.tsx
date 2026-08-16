import React, { useState } from 'react';
import { X, Mail, CheckCircle2, Code, Eye } from 'lucide-react';
import { EmailLog } from '../types/types';

interface EmailPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  emailLog: EmailLog | null;
}

export const EmailPreviewModal: React.FC<EmailPreviewModalProps> = ({
  isOpen,
  onClose,
  emailLog,
}) => {
  const [viewMode, setViewMode] = useState<'html' | 'text'>('html');

  if (!isOpen || !emailLog) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog lg" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '780px' }}>
        <div className="modal-header">
          <h2>Email Preview: {emailLog.subject}</h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ background: '#f8fafc', padding: '12px 20px', borderBottom: '1px solid var(--border-color)', fontSize: '13px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <div>
              <span style={{ color: 'var(--text-subtle)', width: '70px', display: 'inline-block' }}>To:</span>
              <strong>{emailLog.recipient}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: 'var(--text-subtle)', fontSize: '12px' }}>{emailLog.sent_at}</span>
              <span
                style={{
                  background: emailLog.status === 'SENT' ? '#dcfce7' : '#fee2e2',
                  color: emailLog.status === 'SENT' ? '#166534' : '#991b1b',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {emailLog.status}
              </span>
            </div>
          </div>

          <div>
            <span style={{ color: 'var(--text-subtle)', width: '70px', display: 'inline-block' }}>Subject:</span>
            <span>{emailLog.subject}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px', gap: '6px' }}>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'html' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('html')}
            >
              <Eye size={13} />
              <span>Visual HTML View</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'text' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('text')}
            >
              <Code size={13} />
              <span>Plain Text View</span>
            </button>
          </div>
        </div>

        <div className="modal-content" style={{ padding: '0', height: '480px', overflowY: 'auto' }}>
          {viewMode === 'html' ? (
            <iframe
              srcDoc={emailLog.html_body || '<p>No HTML body available</p>'}
              title="Email HTML Preview"
              style={{ width: '100%', height: '100%', border: 'none' }}
              sandbox="allow-same-origin"
            />
          ) : (
            <pre style={{ padding: '20px', whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '12.5px', color: '#1e293b' }}>
              {emailLog.plain_body || 'No plain text content'}
            </pre>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};
