import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserPlus, CreditCard, LogOut, Clock, ShieldCheck, User as UserIcon } from 'lucide-react';

interface HeaderProps {
  onOpenEnrollment: () => void;
  onOpenPayment: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenEnrollment, onOpenPayment }) => {
  const { user, logout } = useAuth();
  const [nepalTime, setNepalTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Asia/Kathmandu',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      };
      setNepalTime(new Intl.DateTimeFormat('en-US', options).format(new Date()));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="app-header">
      <div className="header-brand">
        <div className="header-logo-badge">AECS</div>
        <div className="header-title-box">
          <h1>Abroad Education Consultancy Services</h1>
          <p>Class Management System • Bagbazar, Kathmandu, Nepal</p>
        </div>
        <span className="session-tag">BS 2083/84</span>
      </div>

      <div className="header-actions">
        <div className="header-clock-tag" title="Kathmandu Time (NPT)">
          <Clock size={13} />
          <span>{nepalTime || 'NPT'}</span>
        </div>

        <button
          className="btn btn-primary"
          style={{ background: '#2563eb', borderColor: '#1d4ed8' }}
          onClick={onOpenEnrollment}
          title="Fast Student Enrollment"
        >
          <UserPlus size={15} />
          <span>New Enrollment</span>
        </button>

        <button
          className="btn btn-success"
          onClick={onOpenPayment}
          title="Collect Fee & Send Receipt"
        >
          <CreditCard size={15} />
          <span>Record Payment</span>
        </button>

        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '6px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(255, 255, 255, 0.12)',
                padding: '4px 10px',
                borderRadius: '4px',
                fontSize: '12px',
              }}
            >
              <UserIcon size={14} color="#D9EAF7" />
              <span style={{ fontWeight: 600 }}>{user.name}</span>
              <span
                style={{
                  background: user.role === 'admin' ? '#f59e0b' : '#3b82f6',
                  color: user.role === 'admin' ? '#78350f' : '#ffffff',
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '1px 5px',
                  borderRadius: '3px',
                  textTransform: 'uppercase',
                }}
              >
                {user.role}
              </span>
            </div>

            <button
              className="btn btn-outline"
              style={{ borderColor: 'rgba(255,255,255,0.3)', color: '#ffffff', padding: '5px 10px' }}
              onClick={logout}
              title="Sign Out"
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
