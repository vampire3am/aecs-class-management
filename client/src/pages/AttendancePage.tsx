import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Users,
  Search,
  RefreshCw,
  Plus,
  Printer,
  Phone,
  MessageSquare
} from 'lucide-react';
import { Batch, AttendanceSummary } from '../types/types';
import { api } from '../services/api';
import { AttendanceModal } from '../components/AttendanceModal';

interface AttendancePageProps {
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const AttendancePage: React.FC<AttendancePageProps> = ({ onShowToast }) => {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [summaries, setSummaries] = useState<AttendanceSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState<boolean>(false);

  const loadBatches = async () => {
    try {
      setLoading(true);
      const bList = await api.getBatches({ status: 'Active' });
      setBatches(bList);
      if (bList.length > 0 && !selectedBatchId) {
        setSelectedBatchId(bList[0].batch_id);
      }
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load batches', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadSummaries = async (batchId: string) => {
    if (!batchId) return;
    try {
      const data = await api.getAttendanceSummary(batchId);
      setSummaries(data);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadBatches();
  }, []);

  useEffect(() => {
    if (selectedBatchId) {
      loadSummaries(selectedBatchId);
    }
  }, [selectedBatchId]);

  const selectedBatch = batches.find((b) => b.batch_id === selectedBatchId);

  const filteredSummaries = summaries.filter(
    (s) =>
      !search ||
      s.student_name.toLowerCase().includes(search.toLowerCase()) ||
      s.student_id.toLowerCase().includes(search.toLowerCase())
  );

  const handleSendWhatsAppAbsenceAlert = (studentName: string) => {
    const text = encodeURIComponent(
      `Dear ${studentName},\nThis is a notification from Abroad Education Consultancy Services (AECS), Bagbazar. We noticed you were absent from your ${selectedBatch?.course || 'scheduled'} class today. Please contact your instructor or admissions office for catch-up material.\n\nAECS Admissions Office\nAdwait Marga, Kathmandu`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            Class Attendance & Roster Tracking
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
            Daily attendance registers, participation rates, and automated parent absence notifications
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={() => selectedBatchId && loadSummaries(selectedBatchId)}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          <button className="btn btn-primary" onClick={() => setIsAttendanceModalOpen(true)}>
            <CheckCircle2 size={14} />
            <span>Take Daily Attendance</span>
          </button>
        </div>
      </div>

      {/* Batch Selector Bar */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <div className="card-body" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '280px' }}>
            <label style={{ fontSize: '13px', fontWeight: 700, color: 'var(--aecs-primary)', whiteSpace: 'nowrap' }}>
              Select Batch:
            </label>
            <select
              className="form-select"
              style={{ flex: 1, maxWidth: '400px' }}
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
            >
              {batches.map((b) => (
                <option key={b.batch_id} value={b.batch_id}>
                  {b.batch_name} ({b.course} - {b.class_time}) • Teacher: {b.teacher_name || 'TBD'}
                </option>
              ))}
            </select>
          </div>

          {selectedBatch && (
            <div style={{ display: 'flex', gap: '16px', fontSize: '12.5px', color: 'var(--text-subtle)' }}>
              <span>Mode: <strong>{selectedBatch.class_mode}</strong></span>
              <span>Schedule: <strong>{selectedBatch.class_days}</strong></span>
              <span>Time: <strong>{selectedBatch.class_time}</strong></span>
            </div>
          )}
        </div>
      </div>

      {/* Search & Filter */}
      <div className="filter-bar">
        <div className="filter-group">
          <div className="search-input-wrapper">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student in batch..."
            />
          </div>
        </div>
      </div>

      {/* Attendance Summary Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th className="numeric">Recorded Sessions</th>
                <th className="numeric" style={{ color: 'var(--color-success)' }}>Present Days</th>
                <th className="numeric" style={{ color: 'var(--color-danger)' }}>Absent Days</th>
                <th className="numeric" style={{ color: 'var(--color-warning)' }}>Late Days</th>
                <th style={{ width: '180px' }}>Attendance Rate</th>
                <th style={{ textAlign: 'center' }}>Absence Alert</th>
              </tr>
            </thead>
            <tbody>
              {filteredSummaries.map((s) => (
                <tr key={s.enrollment_id}>
                  <td><strong>{s.student_id}</strong></td>
                  <td>
                    <strong style={{ fontSize: '13.5px' }}>{s.student_name}</strong>
                  </td>
                  <td className="numeric">{s.total_days}</td>
                  <td className="numeric" style={{ fontWeight: 700, color: 'var(--color-success)' }}>
                    {s.present_days}
                  </td>
                  <td className="numeric" style={{ fontWeight: 700, color: s.absent_days > 0 ? 'var(--color-danger)' : 'var(--text-subtle)' }}>
                    {s.absent_days}
                  </td>
                  <td className="numeric" style={{ color: 'var(--color-warning)', fontWeight: 600 }}>
                    {s.late_days}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className="progress-bar-container" style={{ flex: 1 }}>
                        <div
                          className="progress-bar-fill"
                          style={{
                            width: `${Math.min(100, s.attendance_percentage)}%`,
                            background: s.attendance_percentage >= 80 ? 'var(--color-success)' : s.attendance_percentage >= 60 ? 'var(--color-warning)' : 'var(--color-danger)',
                          }}
                        />
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 800, minWidth: '36px' }}>
                        {s.attendance_percentage}%
                      </span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      className="btn btn-sm btn-outline"
                      title="Send WhatsApp Absence Alert"
                      onClick={() => handleSendWhatsAppAbsenceAlert(s.student_name)}
                    >
                      <MessageSquare size={13} />
                      <span>WhatsApp Alert</span>
                    </button>
                  </td>
                </tr>
              ))}

              {filteredSummaries.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                    No attendance sessions logged yet for this batch. Click "Take Daily Attendance" to record sessions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance Modal */}
      <AttendanceModal
        isOpen={isAttendanceModalOpen}
        onClose={() => {
          setIsAttendanceModalOpen(false);
          if (selectedBatchId) loadSummaries(selectedBatchId);
        }}
        initialBatchId={selectedBatchId}
        onShowToast={onShowToast}
      />
    </div>
  );
};
