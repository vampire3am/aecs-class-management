import React from 'react';

interface BadgeProps {
  status: string;
  type?: 'payment' | 'class' | 'batch' | 'email' | 'general';
}

export const Badge: React.FC<BadgeProps> = ({ status, type = 'general' }) => {
  const norm = String(status || '').trim().toLowerCase();

  let badgeClass = 'badge-neutral';

  if (norm === 'paid' || norm === 'active' || norm === 'completed' || norm === 'sent' || norm === 'full time') {
    badgeClass = 'badge-paid';
  } else if (norm === 'partial' || norm === 'upcoming' || norm === 'pending' || norm === 'on hold' || norm === 'part time') {
    badgeClass = 'badge-partial';
  } else if (norm === 'due' || norm === 'dropped' || norm === 'failed' || norm === 'inactive' || norm === 'cancelled') {
    badgeClass = 'badge-due';
  }

  return (
    <span className={`badge ${badgeClass}`}>
      {status || '—'}
    </span>
  );
};
