import React, { useState, useEffect } from 'react';
import { X, UserCheck, Sparkles, AlertCircle } from 'lucide-react';
import { Batch, Enrollment } from '../types/types';
import { api } from '../services/api';
import { formatMoney } from './KPIStats';

interface EnrollmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (enrollment: Enrollment) => void;
  initialCourse?: string;
  editEnrollment?: Enrollment | null;
}

export const EnrollmentModal: React.FC<EnrollmentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialCourse = 'IELTS',
  editEnrollment = null,
}) => {
  const [course, setCourse] = useState<string>(initialCourse);
  const [level, setLevel] = useState<string>('');
  const [studentName, setStudentName] = useState<string>('');
  const [mobileNumber, setMobileNumber] = useState<string>('');
  const [whatsappNumber, setWhatsappNumber] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  
  const [matchedStudent, setMatchedStudent] = useState<{ student_id: string; student_name: string } | null>(null);
  
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [batchName, setBatchName] = useState<string>('');
  const [teacherName, setTeacherName] = useState<string>('');
  const [classTime, setClassTime] = useState<string>('');
  const [classMode, setClassMode] = useState<string>('Physical');
  const [startDate, setStartDate] = useState<string>('');
  const [expectedEndDate, setExpectedEndDate] = useState<string>('');
  
  const [courseFee, setCourseFee] = useState<number>(12500);
  const [discount, setDiscount] = useState<number>(0);
  const [enrollmentDate, setEnrollmentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [classStatus, setClassStatus] = useState<string>('Active');
  const [examBooked, setExamBooked] = useState<string>('No');
  const [examDate, setExamDate] = useState<string>('');
  const [assessmentScore, setAssessmentScore] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');

  // Initial Payment fields (only for new enrollment)
  const [collectPayment, setCollectPayment] = useState<boolean>(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [sendReceiptEmail, setSendReceiptEmail] = useState<boolean>(true);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Load batches for course
  useEffect(() => {
    if (!isOpen) return;
    async function loadBatches() {
      try {
        const list = await api.getActiveBatchesByCourse(course);
        setBatches(list);
      } catch (err) {
        console.error('Error fetching batches:', err);
      }
    }
    loadBatches();
  }, [course, isOpen]);

  // Load settings default fee when creating new
  useEffect(() => {
    if (editEnrollment || !isOpen) return;
    async function loadFee() {
      try {
        const { settings } = await api.getSettings();
        const feeKey = `${course} Default Fee`;
        if (settings[feeKey]) {
          setCourseFee(Number(settings[feeKey]));
        }
      } catch (e) {}
    }
    loadFee();
  }, [course, editEnrollment, isOpen]);

  // Initialize or reset form
  useEffect(() => {
    if (editEnrollment) {
      setCourse(editEnrollment.course);
      setLevel(editEnrollment.level || '');
      setStudentName(editEnrollment.student_name);
      setMobileNumber(editEnrollment.mobile_number || '');
      setWhatsappNumber(editEnrollment.whatsapp_number || '');
      setEmail(editEnrollment.email || '');
      setSelectedBatchId(editEnrollment.batch_id || '');
      setBatchName(editEnrollment.batch_name || '');
      setTeacherName(editEnrollment.teacher_name || '');
      setClassTime(editEnrollment.class_time || '');
      setClassMode(editEnrollment.class_mode || 'Physical');
      setStartDate(editEnrollment.start_date || '');
      setExpectedEndDate(editEnrollment.expected_end_date || '');
      setCourseFee(editEnrollment.course_fee);
      setDiscount(editEnrollment.discount);
      setEnrollmentDate(editEnrollment.enrollment_date || '');
      setClassStatus(editEnrollment.class_status);
      setExamBooked(editEnrollment.exam_booked);
      setExamDate(editEnrollment.exam_date || '');
      setAssessmentScore(editEnrollment.assessment_score || '');
      setRemarks(editEnrollment.remarks || '');
      setCollectPayment(false);
    } else {
      setCourse(initialCourse || 'IELTS');
      setLevel('');
      setStudentName('');
      setMobileNumber('');
      setWhatsappNumber('');
      setEmail('');
      setAddress('');
      setMatchedStudent(null);
      setSelectedBatchId('');
      setBatchName('');
      setTeacherName('');
      setClassTime('');
      setClassMode('Physical');
      setStartDate('');
      setExpectedEndDate('');
      setDiscount(0);
      setEnrollmentDate(new Date().toISOString().split('T')[0]);
      setClassStatus('Active');
      setExamBooked('No');
      setExamDate('');
      setAssessmentScore('');
      setRemarks('');
      setCollectPayment(false);
      setPaymentAmount(0);
      setPaymentMethod('Cash');
      setSendReceiptEmail(true);
      setError('');
    }
  }, [editEnrollment, initialCourse, isOpen]);

  // Auto lookup student by mobile/email
  const handleLookup = async (mobileVal?: string, emailVal?: string) => {
    const mob = mobileVal !== undefined ? mobileVal : mobileNumber;
    const em = emailVal !== undefined ? emailVal : email;
    if (!mob && !em) return;

    try {
      const res = await api.lookupStudent(mob, em);
      if (res.found && res.student) {
        setMatchedStudent({
          student_id: res.student.student_id,
          student_name: res.student.student_name,
        });
        if (!studentName) setStudentName(res.student.student_name);
        if (!whatsappNumber) setWhatsappNumber(res.student.whatsapp_number || res.student.mobile_number);
        if (!email && res.student.email) setEmail(res.student.email);
        if (!address && res.student.address) setAddress(res.student.address);
      } else {
        setMatchedStudent(null);
      }
    } catch (e) {
      console.warn('Student lookup failed:', e);
    }
  };

  const handleBatchSelect = (batchId: string) => {
    setSelectedBatchId(batchId);
    const b = batches.find((item) => item.batch_id === batchId);
    if (b) {
      setBatchName(b.batch_name);
      setTeacherName(b.teacher_name || '');
      setClassTime(b.class_time || '');
      setClassMode(b.class_mode || 'Physical');
      setStartDate(b.start_date || '');
      setExpectedEndDate(b.expected_end_date || '');
      if (b.level) setLevel(b.level);
    }
  };

  const netFee = Math.max(0, (Number(courseFee) || 0) - (Number(discount) || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      setError('Student Name is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload = {
        student_name: studentName.trim(),
        mobile_number: mobileNumber.trim(),
        whatsapp_number: (whatsappNumber || mobileNumber).trim(),
        email: email.trim(),
        address: address.trim(),
        course,
        level: course === 'German' ? level : level || '',
        batch_id: selectedBatchId || undefined,
        batch_name: batchName,
        teacher_name: teacherName,
        class_time: classTime,
        class_mode: classMode,
        enrollment_date: enrollmentDate,
        start_date: startDate || undefined,
        expected_end_date: expectedEndDate || undefined,
        course_fee: Number(courseFee) || 0,
        discount: Number(discount) || 0,
        class_status: classStatus as any,
        exam_booked: examBooked as any,
        exam_date: examDate || undefined,
        assessment_score: assessmentScore,
        remarks,
        initial_payment_amount: collectPayment ? Number(paymentAmount) : 0,
        payment_method: paymentMethod,
        send_receipt_email: sendReceiptEmail,
      };

      let result: Enrollment;
      if (editEnrollment) {
        result = await api.updateEnrollment(editEnrollment.enrollment_id, payload as any);
      } else {
        result = await api.createEnrollment(payload);
      }

      onSuccess(result);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save enrollment');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            {editEnrollment ? `Edit Enrollment (${editEnrollment.enrollment_id})` : `New Student Enrollment – ${course}`}
          </h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div className="modal-content">
            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: '6px', marginBottom: '14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {matchedStudent && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: '8px 12px', borderRadius: '6px', marginBottom: '14px', fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <UserCheck size={16} />
                <span>Returning Student identified: <strong>{matchedStudent.student_name}</strong> (ID: {matchedStudent.student_id})</span>
              </div>
            )}

            {/* Section 1: Student Information */}
            <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--aecs-primary)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '4px', marginBottom: '12px' }}>
              1. STUDENT DETAILS
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Student Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g. Bikash Karki"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mobile Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  onBlur={() => handleLookup(mobileNumber, email)}
                  placeholder="e.g. 9841XXXXXX"
                />
              </div>

              <div className="form-group">
                <label className="form-label">WhatsApp Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="Same as mobile"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Email Address (for Official Receipts) *</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => handleLookup(mobileNumber, email)}
                  placeholder="student@example.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Address / Location</label>
                <input
                  type="text"
                  className="form-input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Koteshwor, Kathmandu"
                />
              </div>
            </div>

            {/* Section 2: Course & Batch Selection */}
            <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--aecs-primary)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '4px', margin: '14px 0 12px 0' }}>
              2. COURSE & BATCH ASSIGNMENT
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Course *</label>
                <select
                  className="form-select"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  disabled={!!editEnrollment}
                >
                  <option value="IELTS">IELTS</option>
                  <option value="PTE">PTE</option>
                  <option value="Duolingo">Duolingo</option>
                  <option value="German">German</option>
                </select>
              </div>

              {course === 'German' && (
                <div className="form-group">
                  <label className="form-label">German CEFR Level *</label>
                  <select
                    className="form-select"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                  >
                    <option value="">Select Level</option>
                    <option value="A1">A1 Foundation</option>
                    <option value="A2">A2 Elementary</option>
                    <option value="B1">B1 Intermediate</option>
                    <option value="B2">B2 Advanced</option>
                  </select>
                </div>
              )}

              <div className="form-group" style={{ gridColumn: course === 'German' ? 'span 1' : 'span 2' }}>
                <label className="form-label">Select Batch (Auto-populates Teacher & Timing)</label>
                <select
                  className="form-select"
                  value={selectedBatchId}
                  onChange={(e) => handleBatchSelect(e.target.value)}
                >
                  <option value="">-- Choose Active Batch --</option>
                  {batches.map((b) => (
                    <option key={b.batch_id} value={b.batch_id}>
                      {b.batch_name} ({b.class_time}) — {b.available_seats || 0} seats left
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Teacher</label>
                <input
                  type="text"
                  className="form-input"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  placeholder="Assigned Instructor"
                />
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

              <div className="form-group">
                <label className="form-label">Class Mode</label>
                <select
                  className="form-select"
                  value={classMode}
                  onChange={(e) => setClassMode(e.target.value)}
                >
                  <option value="Physical">Physical (In-person)</option>
                  <option value="Online">Online</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
            </div>

            {/* Section 3: Financials */}
            <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--aecs-primary)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '4px', margin: '14px 0 12px 0' }}>
              3. COURSE FEES & CALCULATION
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Course Fee (NPR) *</label>
                <input
                  type="number"
                  className="form-input"
                  value={courseFee}
                  onChange={(e) => setCourseFee(Number(e.target.value))}
                  min="0"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Discount / Scholarship (NPR)</label>
                <input
                  type="number"
                  className="form-input"
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  min="0"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Calculated Net Course Fee</label>
                <div
                  style={{
                    padding: '7px 11px',
                    background: 'var(--aecs-sub)',
                    color: 'var(--aecs-primary)',
                    fontWeight: 800,
                    fontSize: '14px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid #bfdbfe',
                  }}
                >
                  {formatMoney(netFee)}
                </div>
              </div>
            </div>

            {/* Optional Immediate Payment Collection for New Enrollment */}
            {!editEnrollment && (
              <div style={{ background: '#f8fafc', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '14px', marginTop: '12px' }}>
                <label className="form-checkbox-label" style={{ fontWeight: 700, color: 'var(--aecs-primary)' }}>
                  <input
                    type="checkbox"
                    checked={collectPayment}
                    onChange={(e) => {
                      setCollectPayment(e.target.checked);
                      if (e.target.checked && paymentAmount === 0) {
                        setPaymentAmount(netFee);
                      }
                    }}
                  />
                  <span>Collect Initial Payment Immediately (Generate Official Receipt)</span>
                </label>

                {collectPayment && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed var(--border-color)' }}>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Received Amount (NPR)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(Number(e.target.value))}
                          max={netFee}
                          min="1"
                          required={collectPayment}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label">Payment Method</label>
                        <select
                          className="form-select"
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                        >
                          <option value="Cash">Cash</option>
                          <option value="eSewa">eSewa</option>
                          <option value="Khalti">Khalti</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                          <option value="Card">Card</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>

                      <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: '20px' }}>
                        <label className="form-checkbox-label" style={{ fontSize: '12.5px' }}>
                          <input
                            type="checkbox"
                            checked={sendReceiptEmail}
                            onChange={(e) => setSendReceiptEmail(e.target.checked)}
                          />
                          <span>Dispatch HTML Receipt Email</span>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Section 4: Progression & Remarks */}
            <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--aecs-primary)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '4px', margin: '14px 0 12px 0' }}>
              4. CLASS STATUS & EXAM BOOKING
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Class Status</label>
                <select
                  className="form-select"
                  value={classStatus}
                  onChange={(e) => setClassStatus(e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Dropped">Dropped</option>
                  <option value="On Hold">On Hold</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Official Exam Booked?</label>
                <select
                  className="form-select"
                  value={examBooked}
                  onChange={(e) => setExamBooked(e.target.value)}
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>

              {examBooked === 'Yes' && (
                <div className="form-group">
                  <label className="form-label">Exam Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Mock / Target Score</label>
                <input
                  type="text"
                  className="form-input"
                  value={assessmentScore}
                  onChange={(e) => setAssessmentScore(e.target.value)}
                  placeholder="e.g. Band 7.5 / 65+"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Internal Counselor Remarks</label>
              <textarea
                className="form-textarea"
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Student intake, target country, visa pathway notes..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving Record...' : editEnrollment ? 'Update Enrollment' : 'Enroll Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
