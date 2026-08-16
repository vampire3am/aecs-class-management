import React from 'react';
import { Users, GraduationCap, CheckCircle2, DollarSign, Wallet, AlertCircle, TrendingUp } from 'lucide-react';

interface KPIStatsProps {
  summary: {
    unique_students: number;
    total_enrollments: number;
    active_enrollments: number;
    total_net_fees: number;
    total_paid: number;
    outstanding_due: number;
    today_collections: number;
  };
}

export function formatMoney(amount: number): string {
  const n = Number(amount) || 0;
  const parts = n.toFixed(2).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return 'NPR ' + parts.join('.');
}

export const KPIStats: React.FC<KPIStatsProps> = ({ summary }) => {
  return (
    <div className="kpi-grid">
      <div className="kpi-card">
        <div className="kpi-card-header">
          <span>Unique Students</span>
          <div className="kpi-icon-box" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
            <Users size={17} />
          </div>
        </div>
        <div className="kpi-value">{summary.unique_students}</div>
        <div className="kpi-sub">Across all courses</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-card-header">
          <span>Total Enrollments</span>
          <div className="kpi-icon-box" style={{ background: '#e0e7ff', color: '#4338ca' }}>
            <GraduationCap size={17} />
          </div>
        </div>
        <div className="kpi-value">{summary.total_enrollments}</div>
        <div className="kpi-sub">Active: {summary.active_enrollments} students</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-card-header">
          <span>Total Net Fees</span>
          <div className="kpi-icon-box" style={{ background: '#fef3c7', color: '#b45309' }}>
            <DollarSign size={17} />
          </div>
        </div>
        <div className="kpi-value" style={{ color: '#1F4E78' }}>
          {formatMoney(summary.total_net_fees)}
        </div>
        <div className="kpi-sub">After applied discounts</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-card-header">
          <span>Total Collections</span>
          <div className="kpi-icon-box" style={{ background: '#dcfce7', color: '#15803d' }}>
            <Wallet size={17} />
          </div>
        </div>
        <div className="kpi-value" style={{ color: '#16a34a' }}>
          {formatMoney(summary.total_paid)}
        </div>
        <div className="kpi-sub">
          {summary.total_net_fees > 0
            ? `${((summary.total_paid / summary.total_net_fees) * 100).toFixed(1)}% collected`
            : '0%'}
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-card-header">
          <span>Outstanding Due</span>
          <div className="kpi-icon-box" style={{ background: '#fee2e2', color: '#b91c1c' }}>
            <AlertCircle size={17} />
          </div>
        </div>
        <div className="kpi-value" style={{ color: summary.outstanding_due > 0 ? '#dc2626' : '#16a34a' }}>
          {formatMoney(summary.outstanding_due)}
        </div>
        <div className="kpi-sub">Pending student balances</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-card-header">
          <span>Today's Collections</span>
          <div className="kpi-icon-box" style={{ background: '#ccfbf1', color: '#0f766e' }}>
            <TrendingUp size={17} />
          </div>
        </div>
        <div className="kpi-value" style={{ color: '#0d9488' }}>
          {formatMoney(summary.today_collections)}
        </div>
        <div className="kpi-sub">Processed today in Kathmandu</div>
      </div>
    </div>
  );
};
