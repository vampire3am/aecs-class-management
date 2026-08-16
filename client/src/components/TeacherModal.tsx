import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Teacher } from '../types/types';
import { api } from '../services/api';

interface TeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (teacher: Teacher) => void;
  editTeacher?: Teacher | null;
}

export const TeacherModal: React.FC<TeacherModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  editTeacher = null,
}) => {
  const [name, setName] = useState<string>('');
  const [mobile, setMobile] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [courses, setCourses] = useState<string>('IELTS');
  const [specialization, setSpecialization] = useState<string>('');
  const [joiningDate, setJoiningDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [employmentType, setEmploymentType] = useState<any>('Full Time');
  const [status, setStatus] = useState<any>('Active');
  const [remarks, setRemarks] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (editTeacher) {
      setName(editTeacher.teacher_name);
      setMobile(editTeacher.mobile_number || '');
      setEmail(editTeacher.email || '');
      setCourses(editTeacher.courses || '');
      setSpecialization(editTeacher.specialization || '');
      setJoiningDate(editTeacher.joining_date || '');
      setEmploymentType(editTeacher.employment_type || 'Full Time');
      setStatus(editTeacher.status || 'Active');
      setRemarks(editTeacher.remarks || '');
    } else {
      setName('');
      setMobile('');
      setEmail('');
      setCourses('IELTS');
      setSpecialization('');
      setJoiningDate(new Date().toISOString().split('T')[0]);
      setEmploymentType('Full Time');
      setStatus('Active');
      setRemarks('');
    }
    setError('');
  }, [editTeacher, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Teacher name is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = {
        teacher_name: name.trim(),
        mobile_number: mobile.trim(),
        email: email.trim(),
        courses: courses.trim(),
        specialization: specialization.trim(),
        joining_date: joiningDate,
        employment_type: employmentType,
        status,
        remarks: remarks.trim(),
      };

      let res: Teacher;
      if (editTeacher) {
        res = await api.updateTeacher(editTeacher.teacher_id, payload);
      } else {
        res = await api.createTeacher(payload);
      }

      onSuccess(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save teacher');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{editTeacher ? `Edit Teacher (${editTeacher.teacher_id})` : 'Add New Faculty Member'}</h2>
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

            <div className="form-group">
              <label className="form-label">Teacher Full Name *</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Sharma"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Mobile Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="98XXXXXXXX"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teacher@aecs.edu.np"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Handled Courses</label>
                <input
                  type="text"
                  className="form-input"
                  value={courses}
                  onChange={(e) => setCourses(e.target.value)}
                  placeholder="e.g. IELTS, PTE, German"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Specialization / Certification</label>
                <input
                  type="text"
                  className="form-input"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  placeholder="e.g. IELTS Band 8.5 / Goethe C1"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select
                  className="form-select"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                >
                  <option value="Full Time">Full Time</option>
                  <option value="Part Time">Part Time</option>
                  <option value="Contract">Contract</option>
                  <option value="Visiting">Visiting</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Joining Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Remarks</label>
              <textarea
                className="form-textarea"
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Experience, shift availability, notes..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : editTeacher ? 'Update Teacher' : 'Save Teacher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
