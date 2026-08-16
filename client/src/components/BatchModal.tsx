import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Batch, Teacher } from '../types/types';
import { api } from '../services/api';

interface BatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (batch: Batch) => void;
  editBatch?: Batch | null;
  initialCourse?: string;
}

export const BatchModal: React.FC<BatchModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  editBatch = null,
  initialCourse = 'IELTS',
}) => {
  const [course, setCourse] = useState<string>(initialCourse);
  const [level, setLevel] = useState<string>('');
  const [batchName, setBatchName] = useState<string>('');
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherId, setTeacherId] = useState<string>('');
  const [teacherName, setTeacherName] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [expectedEndDate, setExpectedEndDate] = useState<string>('');
  const [classDays, setClassDays] = useState<string>('Sun - Fri');
  const [classTime, setClassTime] = useState<string>('');
  const [classMode, setClassMode] = useState<any>('Physical');
  const [roomOrLink, setRoomOrLink] = useState<string>('');
  const [capacity, setCapacity] = useState<number>(20);
  const [batchStatus, setBatchStatus] = useState<any>('Active');
  const [remarks, setRemarks] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    async function loadTeachers() {
      try {
        const list = await api.getActiveTeachers();
        setTeachers(list);
      } catch (err) {
        console.error('Error fetching teachers:', err);
      }
    }
    loadTeachers();
  }, [isOpen]);

  useEffect(() => {
    if (editBatch) {
      setCourse(editBatch.course);
      setLevel(editBatch.level || '');
      setBatchName(editBatch.batch_name);
      setTeacherId(editBatch.teacher_id || '');
      setTeacherName(editBatch.teacher_name || '');
      setStartDate(editBatch.start_date || '');
      setExpectedEndDate(editBatch.expected_end_date || '');
      setClassDays(editBatch.class_days || 'Sun - Fri');
      setClassTime(editBatch.class_time || '');
      setClassMode(editBatch.class_mode || 'Physical');
      setRoomOrLink(editBatch.room_or_link || '');
      setCapacity(editBatch.capacity || 20);
      setBatchStatus(editBatch.batch_status || 'Active');
      setRemarks(editBatch.remarks || '');
    } else {
      setCourse(initialCourse || 'IELTS');
      setLevel('');
      setBatchName('');
      setTeacherId('');
      setTeacherName('');
      setStartDate(new Date().toISOString().split('T')[0]);
      setExpectedEndDate('');
      setClassDays('Sun - Fri');
      setClassTime('7:00 AM - 8:30 AM');
      setClassMode('Physical');
      setRoomOrLink('');
      setCapacity(20);
      setBatchStatus('Active');
      setRemarks('');
    }
    setError('');
  }, [editBatch, initialCourse, isOpen]);

  const handleTeacherSelect = (tId: string) => {
    setTeacherId(tId);
    const t = teachers.find((item) => item.teacher_id === tId);
    if (t) {
      setTeacherName(t.teacher_name);
    } else {
      setTeacherName('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim() || !course) {
      setError('Course and Batch Name are required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = {
        course,
        level: course === 'German' ? level : level || '',
        batch_name: batchName.trim(),
        teacher_id: teacherId || undefined,
        teacher_name: teacherName || '',
        start_date: startDate || undefined,
        expected_end_date: expectedEndDate || undefined,
        class_days: classDays,
        class_time: classTime,
        class_mode: classMode,
        room_or_link: roomOrLink.trim(),
        capacity: Number(capacity) || 20,
        batch_status: batchStatus,
        remarks: remarks.trim(),
      };

      let res: Batch;
      if (editBatch) {
        res = await api.updateBatch(editBatch.batch_id, payload as any);
      } else {
        res = await api.createBatch(payload as any);
      }

      onSuccess(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save batch');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{editBatch ? `Edit Batch (${editBatch.batch_id})` : `Create New Batch – ${course}`}</h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-content">
            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: '6px', marginBottom: '14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="form-select"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  disabled={!!editBatch}
                >
                  <option value="IELTS">IELTS</option>
                  <option value="PTE">PTE</option>
                  <option value="Duolingo">Duolingo</option>
                  <option value="German">German</option>
                </select>
              </div>

              {course === 'German' && (
                <div className="form-group">
                  <label className="form-label">Level</label>
                  <select
                    className="form-select"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                  >
                    <option value="">General</option>
                    <option value="A1">A1 Foundation</option>
                    <option value="A2">A2 Elementary</option>
                    <option value="B1">B1 Intermediate</option>
                    <option value="B2">B2 Advanced</option>
                  </select>
                </div>
              )}

              <div className="form-group" style={{ gridColumn: course === 'German' ? 'span 1' : 'span 2' }}>
                <label className="form-label">Batch Name / Code *</label>
                <input
                  type="text"
                  className="form-input"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="e.g. IELTS Morning Intensive (7:00 AM)"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Assigned Teacher</label>
                <select
                  className="form-select"
                  value={teacherId}
                  onChange={(e) => handleTeacherSelect(e.target.value)}
                >
                  <option value="">-- Choose Instructor --</option>
                  {teachers.map((t) => (
                    <option key={t.teacher_id} value={t.teacher_id}>
                      {t.teacher_name} ({t.courses || 'General'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Class Timing</label>
                <input
                  type="text"
                  className="form-input"
                  value={classTime}
                  onChange={(e) => setClassTime(e.target.value)}
                  placeholder="e.g. 7:00 AM - 8:30 AM"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Expected End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={expectedEndDate}
                  onChange={(e) => setExpectedEndDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Class Days</label>
                <input
                  type="text"
                  className="form-input"
                  value={classDays}
                  onChange={(e) => setClassDays(e.target.value)}
                  placeholder="Sun - Fri"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Class Delivery Mode</label>
                <select
                  className="form-select"
                  value={classMode}
                  onChange={(e) => setClassMode(e.target.value)}
                >
                  <option value="Physical">Physical (In-Person)</option>
                  <option value="Online">Online (Zoom/Meet)</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Room / Online Link</label>
                <input
                  type="text"
                  className="form-input"
                  value={roomOrLink}
                  onChange={(e) => setRoomOrLink(e.target.value)}
                  placeholder="Room 101 or Zoom URL"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Capacity (Max Seats)</label>
                <input
                  type="number"
                  className="form-input"
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  min="1"
                  max="100"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Batch Status</label>
                <select
                  className="form-select"
                  value={batchStatus}
                  onChange={(e) => setBatchStatus(e.target.value)}
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Active">Active (In Session)</option>
                  <option value="Completed">Completed</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Remarks</label>
                <input
                  type="text"
                  className="form-input"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Batch prerequisites, target exam dates, notes..."
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : editBatch ? 'Update Batch' : 'Create Batch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
