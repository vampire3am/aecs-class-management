import React, { useState, useEffect } from 'react';
import { X, Check, Calendar, Printer, Save, CheckCircle2, UserCheck, AlertCircle } from 'lucide-react';
import { Batch, AttendanceRecord } from '../types/types';
import { api } from '../services/api';

interface AttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialBatchId?: string;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const AttendanceModal: React.FC<AttendanceModalProps> = ({
  isOpen,
  onClose,
  initialBatchId = '',
  onShowToast,
}) => {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>(initialBatchId);
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);

  const [roster, setRoster] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    async function loadBatchesList() {
      try {
        const bList = await api.getBatches({ status: 'Active' });
        setBatches(bList);
        if (!selectedBatchId && bList.length > 0) {
          setSelectedBatchId(bList[0].batch_id);
        }
      } catch (err) {
        console.error('Failed to load batches:', err);
      }
    }
    loadBatchesList();
  }, [isOpen]);

  const loadRoster = async (bId: string, d: string) => {
    if (!bId) return;
    setLoading(true);
    try {
      const res = await api.getAttendance(bId, d);
      setRoster(res.roster);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load attendance roster', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedBatchId && isOpen) {
      loadRoster(selectedBatchId, date);
    }
  }, [selectedBatchId, date, isOpen]);

  const handleStatusChange = (enrollmentId: string, status: 'Present' | 'Absent' | 'Late' | 'Excused') => {
    setRoster((prev) =>
      prev.map((item) => (item.enrollment_id === enrollmentId ? { ...item, status } : item))
    );
  };

  const handleRemarksChange = (enrollmentId: string, remarks: string) => {
    setRoster((prev) =>
      prev.map((item) => (item.enrollment_id === enrollmentId ? { ...item, remarks } : item))
    );
  };

  const handleMarkAll = (status: 'Present' | 'Absent') => {
    setRoster((prev) => prev.map((item) => ({ ...item, status })));
  };

  const handleSave = async () => {
    if (!selectedBatchId || !roster.length) return;
    setSaving(true);
    try {
      await api.saveBatchAttendance(selectedBatchId, date, roster);
      onShowToast(`Attendance recorded for ${roster.length} students on ${date}`, 'success');
      onClose();
    } catch (err: any) {
      onShowToast(err.message || 'Failed to save attendance', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const selectedBatch = batches.find((b) => b.batch_id === selectedBatchId);

  if (!isOpen) return null;

  const presentCount = roster.filter((r) => r.status === 'Present').length;
  const absentCount = roster.filter((r) => r.status === 'Absent').length;
  const lateCount = roster.filter((r) => r.status === 'Late').length;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog lg" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '820px' }}>
        <div className="modal-header no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} />
            <h2>Class Attendance Register</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Filter Controls (Hidden on Print) */}
        <div style={{ background: '#f8fafc', padding: '14px 20px', borderBottom: '1px solid var(--border-color)' }} className="no-print">
          <div className="form-row" style={{ alignItems: 'flex-end' }}>
            <div className="form-group" style={{ flex: 2 }}>
              <label className="form-label">Select Active Batch</label>
              <select
                className="form-select"
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
              >
                {batches.map((b) => (
                  <option key={b.batch_id} value={b.batch_id}>
                    {b.batch_name} ({b.course} - {b.class_time})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Attendance Date</label>
              <input
                type="date"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => handleMarkAll('Present')}
                title="Mark all as Present"
              >
                All Present
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => handleMarkAll('Absent')}
                title="Mark all as Absent"
              >
                All Absent
              </button>
            </div>
          </div>
        </div>

        {/* Printable Area */}
        <div className="modal-content printable-receipt-area" style={{ padding: '20px' }}>
          {/* Header visible on paper print */}
          <div style={{ marginBottom: '14px', borderBottom: '2px solid var(--aecs-primary)', paddingBottom: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', color: 'var(--aecs-primary)', fontWeight: 800 }}>
                  Abroad Education Consultancy Services (AECS)
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--text-subtle)' }}>
                  Batch Attendance Register • Adwait Marga, Bagbazar, Kathmandu
                </div>
              </div>
              <div style={{ textAlign: 'right', fontSize: '13px' }}>
                <div>Date: <strong>{date}</strong></div>
                <div style={{ color: 'var(--text-subtle)', fontSize: '12px' }}>Session 2083/84</div>
              </div>
            </div>

            {selectedBatch && (
              <div style={{ marginTop: '8px', fontSize: '12.5px', background: '#f8fafc', padding: '6px 10px', borderRadius: '4px', display: 'flex', justifyContent: 'space-between' }}>
                <span>Batch: <strong>{selectedBatch.batch_name}</strong> ({selectedBatch.course})</span>
                <span>Teacher: <strong>{selectedBatch.teacher_name || 'Assigned'}</strong></span>
                <span>Time: <strong>{selectedBatch.class_time}</strong></span>
              </div>
            )}
          </div>

          {/* Attendance Stats Bar */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '12px', fontSize: '12.5px' }} className="no-print">
            <span style={{ fontWeight: 600 }}>Total: {roster.length}</span>
            <span style={{ color: 'var(--color-success)', fontWeight: 700 }}>✓ Present: {presentCount}</span>
            <span style={{ color: 'var(--color-danger)', fontWeight: 700 }}>✗ Absent: {absentCount}</span>
            <span style={{ color: 'var(--color-warning)', fontWeight: 700 }}>⏱ Late: {lateCount}</span>
          </div>

          {/* Roster Table */}
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>S.N.</th>
                  <th>Student ID</th>
                  <th>Student Name</th>
                  <th>Mobile Number</th>
                  <th style={{ textAlign: 'center' }}>Attendance Status</th>
                  <th>Remarks / Notes</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((r, idx) => (
                  <tr key={r.enrollment_id}>
                    <td style={{ textAlign: 'center', color: 'var(--text-subtle)' }}>{idx + 1}</td>
                    <td><strong>{r.student_id}</strong></td>
                    <td>
                      <strong style={{ fontSize: '13.5px' }}>{r.student_name}</strong>
                    </td>
                    <td style={{ fontSize: '12px' }}>{r.mobile_number || '—'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: '4px' }}>
                        {(['Present', 'Absent', 'Late', 'Excused'] as const).map((st) => {
                          const isSelected = r.status === st;
                          let bg = '#ffffff';
                          let fg = 'var(--text-muted)';
                          let border = '1px solid var(--border-color)';

                          if (isSelected) {
                            if (st === 'Present') { bg = '#dcfce7'; fg = '#166534'; border = '1px solid #bbf7d0'; }
                            if (st === 'Absent') { bg = '#fee2e2'; fg = '#991b1b'; border = '1px solid #fecaca'; }
                            if (st === 'Late') { bg = '#fef3c7'; fg = '#b45309'; border = '1px solid #fde68a'; }
                            if (st === 'Excused') { bg = '#e0f2fe'; fg = '#0369a1'; border = '1px solid #bae6fd'; }
                          }

                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleStatusChange(r.enrollment_id, st)}
                              style={{
                                background: bg,
                                color: fg,
                                border,
                                padding: '3px 8px',
                                borderRadius: '4px',
                                fontSize: '11px',
                                fontWeight: isSelected ? 800 : 500,
                                cursor: 'pointer',
                              }}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td>
                      <input
                        type="text"
                        className="form-input"
                        style={{ padding: '3px 6px', fontSize: '12px' }}
                        value={r.remarks || ''}
                        onChange={(e) => handleRemarksChange(r.enrollment_id, e.target.value)}
                        placeholder="e.g. excused leave / late 15m"
                      />
                    </td>
                  </tr>
                ))}

                {roster.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-subtle)' }}>
                      No active students enrolled in this batch.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="modal-footer no-print">
          <button type="button" className="btn btn-secondary" onClick={handlePrint}>
            <Printer size={14} />
            <span>Print Attendance Sheet</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving || !roster.length}>
            <Save size={14} />
            <span>{saving ? 'Saving Attendance...' : 'Save Daily Attendance'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
