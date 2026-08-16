import React, { useState, useEffect } from 'react';
import { X, Award, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { Enrollment, MockTest } from '../types/types';
import { api } from '../services/api';

interface MockTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetEnrollment?: Enrollment | null;
  onSuccess: (test: MockTest) => void;
}

export const MockTestModal: React.FC<MockTestModalProps> = ({
  isOpen,
  onClose,
  targetEnrollment,
  onSuccess,
}) => {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>('');
  const [testDate, setTestDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Dynamic score sections
  const [sec1, setSec1] = useState<number>(0);
  const [sec2, setSec2] = useState<number>(0);
  const [sec3, setSec3] = useState<number>(0);
  const [sec4, setSec4] = useState<number>(0);
  const [overallScore, setOverallScore] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    async function loadActiveStudents() {
      try {
        const enrList = await api.getEnrollments({ class_status: 'Active' });
        setEnrollments(enrList);
        if (targetEnrollment) {
          setSelectedEnrollmentId(targetEnrollment.enrollment_id);
        } else if (enrList.length > 0) {
          setSelectedEnrollmentId(enrList[0].enrollment_id);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadActiveStudents();
  }, [isOpen, targetEnrollment]);

  const currentEnrollment = enrollments.find((e) => e.enrollment_id === selectedEnrollmentId) || targetEnrollment;
  const course = currentEnrollment?.course || 'IELTS';

  // Auto calculate overall score based on course scoring schema
  useEffect(() => {
    if (course === 'IELTS') {
      const avg = (Number(sec1) + Number(sec2) + Number(sec3) + Number(sec4)) / 4;
      // Round to nearest 0.5
      const rounded = Math.round(avg * 2) / 2;
      setOverallScore(rounded);
    } else if (course === 'German') {
      const total = Number(sec1) + Number(sec2) + Number(sec3) + Number(sec4);
      setOverallScore(total);
    } else if (course === 'PTE') {
      const avg = Math.round((Number(sec1) + Number(sec2) + Number(sec3)) / 3);
      setOverallScore(avg);
    } else if (course === 'Duolingo') {
      const avg = Math.round((Number(sec1) + Number(sec2) + Number(sec3) + Number(sec4)) / 4);
      setOverallScore(avg);
    }
  }, [sec1, sec2, sec3, sec4, course]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnrollmentId) {
      setError('Please select a student');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await api.recordMockTest({
        enrollment_id: selectedEnrollmentId,
        course,
        test_date: testDate,
        section_1: Number(sec1),
        section_2: Number(sec2),
        section_3: Number(sec3),
        section_4: Number(sec4),
        overall_score: Number(overallScore),
        teacher_feedback: feedback,
      });

      onSuccess(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record mock test');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Award size={18} />
            <h2>Record Mock Test Assessment</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-content">
            {error && (
              <div style={{ background: '#fee2e2', color: '#991b1b', padding: '10px 14px', borderRadius: '6px', marginBottom: '16px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Student & Course Selector */}
            <div className="form-group">
              <label className="form-label">Student & Enrolled Course</label>
              <select
                className="form-select"
                value={selectedEnrollmentId}
                onChange={(e) => setSelectedEnrollmentId(e.target.value)}
                disabled={!!targetEnrollment}
              >
                {enrollments.map((enr) => (
                  <option key={enr.enrollment_id} value={enr.enrollment_id}>
                    {enr.student_name} — {enr.course} {enr.level ? `(${enr.level})` : ''} [{enr.enrollment_id}]
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Assessment / Test Date</label>
              <input
                type="date"
                className="form-input"
                value={testDate}
                onChange={(e) => setTestDate(e.target.value)}
                required
              />
            </div>

            {/* Course Specific Score Inputs */}
            <div style={{ background: '#f8fafc', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '16px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--aecs-primary)', marginBottom: '12px' }}>
                {course} Modular Score Breakdown
              </div>

              {course === 'IELTS' && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Listening (0-9)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="9"
                      className="form-input"
                      value={sec1}
                      onChange={(e) => setSec1(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reading (0-9)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="9"
                      className="form-input"
                      value={sec2}
                      onChange={(e) => setSec2(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Writing (0-9)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="9"
                      className="form-input"
                      value={sec3}
                      onChange={(e) => setSec3(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Speaking (0-9)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="9"
                      className="form-input"
                      value={sec4}
                      onChange={(e) => setSec4(Number(e.target.value))}
                    />
                  </div>
                </div>
              )}

              {course === 'German' && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Lesen (0-25)</label>
                    <input
                      type="number"
                      min="0"
                      max="25"
                      className="form-input"
                      value={sec1}
                      onChange={(e) => setSec1(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hören (0-25)</label>
                    <input
                      type="number"
                      min="0"
                      max="25"
                      className="form-input"
                      value={sec2}
                      onChange={(e) => setSec2(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Schreiben (0-25)</label>
                    <input
                      type="number"
                      min="0"
                      max="25"
                      className="form-input"
                      value={sec3}
                      onChange={(e) => setSec3(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Sprechen (0-25)</label>
                    <input
                      type="number"
                      min="0"
                      max="25"
                      className="form-input"
                      value={sec4}
                      onChange={(e) => setSec4(Number(e.target.value))}
                    />
                  </div>
                </div>
              )}

              {course === 'PTE' && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Speaking & Writing (10-90)</label>
                    <input
                      type="number"
                      min="10"
                      max="90"
                      className="form-input"
                      value={sec1}
                      onChange={(e) => setSec1(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reading (10-90)</label>
                    <input
                      type="number"
                      min="10"
                      max="90"
                      className="form-input"
                      value={sec2}
                      onChange={(e) => setSec2(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Listening (10-90)</label>
                    <input
                      type="number"
                      min="10"
                      max="90"
                      className="form-input"
                      value={sec3}
                      onChange={(e) => setSec3(Number(e.target.value))}
                    />
                  </div>
                </div>
              )}

              {course === 'Duolingo' && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Literacy (10-160)</label>
                    <input
                      type="number"
                      min="10"
                      max="160"
                      className="form-input"
                      value={sec1}
                      onChange={(e) => setSec1(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Comprehension</label>
                    <input
                      type="number"
                      min="10"
                      max="160"
                      className="form-input"
                      value={sec2}
                      onChange={(e) => setSec2(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Conversation</label>
                    <input
                      type="number"
                      min="10"
                      max="160"
                      className="form-input"
                      value={sec3}
                      onChange={(e) => setSec3(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Production</label>
                    <input
                      type="number"
                      min="10"
                      max="160"
                      className="form-input"
                      value={sec4}
                      onChange={(e) => setSec4(Number(e.target.value))}
                    />
                  </div>
                </div>
              )}

              {/* Overall Score Highlight */}
              <div style={{ marginTop: '12px', padding: '10px 14px', background: '#ffffff', borderRadius: '6px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>
                  Computed Overall Score:
                </span>
                <span style={{ fontSize: '18px', fontWeight: 900, color: 'var(--aecs-primary)' }}>
                  {course === 'IELTS' ? `Band ${overallScore}` : course === 'German' ? `${overallScore} / 100 (${overallScore >= 60 ? 'Passed' : 'Pending'})` : overallScore}
                </span>
              </div>
            </div>

            {/* Teacher Feedback */}
            <div className="form-group">
              <label className="form-label">Instructor Feedback & Action Items</label>
              <textarea
                className="form-textarea"
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="e.g. Excellent listening comprehension. Needs more practice with IELTS Writing Task 2 coherence..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Save size={14} />
              <span>{loading ? 'Saving...' : 'Save & Sync Score'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
