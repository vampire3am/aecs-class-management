import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, AlertCircle, ShieldCheck, ArrowRight } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState<string>('admin@aecs.edu.np');
  const [password, setPassword] = useState<string>('Admin@123');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (u: string, p: string) => {
    setEmail(u);
    setPassword(p);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at top, #1F4E78 0%, #0f172a 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-xl)',
          width: '100%',
          maxWidth: '440px',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{ background: 'var(--aecs-primary)', color: '#ffffff', padding: '28px 24px', textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-block',
              background: '#ffffff',
              color: 'var(--aecs-primary)',
              fontWeight: 900,
              fontSize: '22px',
              padding: '6px 14px',
              borderRadius: 'var(--radius-sm)',
              marginBottom: '10px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            AECS
          </div>
          <h1 style={{ fontSize: '18px', fontWeight: 800, margin: 0, lineHeight: 1.2 }}>
            Abroad Education Consultancy Services
          </h1>
          <p style={{ fontSize: '12px', color: 'var(--aecs-sub)', marginTop: '4px' }}>
            Class Management System • Session 2083/84
          </p>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>
            Adwait Marga, Bagbazar, Kathmandu, Nepal
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '24px' }}>
          <form onSubmit={handleSubmit}>
            {error && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#dc2626',
                  padding: '10px 14px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@aecs.edu.np"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '10px', fontSize: '14px', marginTop: '10px' }}
              disabled={loading}
            >
              {loading ? 'Authenticating...' : 'Sign In to AECS System'}
              <ArrowRight size={15} />
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div
            style={{
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px dashed var(--border-subtle)',
              fontSize: '12px',
              color: 'var(--text-subtle)',
            }}
          >
            <span style={{ fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: '6px' }}>
              Demo Login Accounts:
            </span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => handleQuickFill('admin@aecs.edu.np', 'Admin@123')}
                style={{ fontSize: '11px' }}
              >
                Administrator
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => handleQuickFill('counselor@aecs.edu.np', 'Staff@123')}
                style={{ fontSize: '11px' }}
              >
                Admission Counselor
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ background: '#f8fafc', padding: '10px 24px', fontSize: '11.5px', color: 'var(--text-subtle)', textAlign: 'center', borderTop: '1px solid var(--border-subtle)' }}>
          AECS Secure Portal • Asia/Kathmandu
        </div>
      </div>
    </div>
  );
};
