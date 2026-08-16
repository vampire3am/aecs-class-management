export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'counselor' | 'teacher';
  created_at?: string;
}

export interface Student {
  student_id: string;
  student_name: string;
  mobile_number: string;
  whatsapp_number?: string;
  email: string;
  address?: string;
  created_at?: string;
  updated_at?: string;
  total_enrollments?: number;
  total_net_fee?: number;
  total_paid?: number;
  total_due?: number;
}

export interface Teacher {
  teacher_id: string;
  teacher_name: string;
  mobile_number?: string;
  email?: string;
  courses?: string;
  specialization?: string;
  joining_date?: string;
  employment_type?: 'Full Time' | 'Part Time' | 'Contract' | 'Visiting';
  status?: 'Active' | 'Inactive' | 'On Leave';
  remarks?: string;
  assigned_batches?: number;
  total_students?: number;
}

export interface Batch {
  batch_id: string;
  course: string;
  level?: string;
  batch_name: string;
  teacher_id?: string;
  teacher_name?: string;
  start_date?: string;
  expected_end_date?: string;
  class_days?: string;
  class_time?: string;
  class_mode?: 'Physical' | 'Online' | 'Hybrid';
  room_or_link?: string;
  capacity?: number;
  batch_status?: 'Upcoming' | 'Active' | 'Completed' | 'On Hold' | 'Cancelled';
  remarks?: string;
  enrolled_students?: number;
  available_seats?: number;
}

export interface Enrollment {
  enrollment_id: string;
  student_id: string;
  student_name: string;
  mobile_number?: string;
  whatsapp_number?: string;
  email?: string;
  course: string;
  level?: string;
  batch_id?: string;
  batch_name?: string;
  class_time?: string;
  teacher_name?: string;
  class_mode?: 'Physical' | 'Online' | 'Hybrid';
  enrollment_date?: string;
  start_date?: string;
  expected_end_date?: string;
  course_fee: number;
  discount: number;
  net_fee: number;
  total_paid: number;
  due_amount: number;
  payment_status: 'Paid' | 'Partial' | 'Due';
  class_status: 'Active' | 'Completed' | 'Dropped' | 'On Hold';
  exam_booked: 'Yes' | 'No';
  exam_date?: string;
  assessment_score?: string;
  remarks?: string;
  last_receipt_no?: string;
  last_receipt_sent_date?: string;
  created_at?: string;
  updated_at?: string;
  // Master record enriched fields
  latest_payment?: Payment;
  email_status?: string;
  email_sent_at?: string;
}

export interface Payment {
  receipt_no: string;
  payment_date: string;
  enrollment_id: string;
  student_id: string;
  student_name: string;
  course: string;
  level?: string;
  batch_name?: string;
  batch_id?: string;
  teacher_name?: string;
  class_time?: string;
  course_fee: number;
  discount: number;
  net_fee: number;
  payment_amount: number;
  total_paid_after: number;
  due_amount_after: number;
  payment_method: 'Cash' | 'Bank Transfer' | 'eSewa' | 'Khalti' | 'Card' | 'Other';
  email?: string;
  receipt_email_status: 'SENT' | 'RECORDED' | 'FAILED' | 'PENDING';
  email_sent_date?: string;
  source_sheet?: string;
  remarks?: string;
  created_at?: string;
}

export interface EmailLog {
  id: number;
  recipient: string;
  subject: string;
  html_body?: string;
  plain_body?: string;
  status: string;
  error_message?: string;
  receipt_no?: string;
  enrollment_id?: string;
  sent_at: string;
}

export interface DashboardData {
  summary: {
    unique_students: number;
    total_enrollments: number;
    active_enrollments: number;
    total_net_fees: number;
    total_paid: number;
    outstanding_due: number;
    today_collections: number;
  };
  course_stats: {
    course: string;
    enrollments: number;
    active: number;
    net_fees: number;
    paid: number;
    due: number;
  }[];
  batch_utilization: Batch[];
  recent_payments: Payment[];
  upcoming_exams: {
    enrollment_id: string;
    student_name: string;
    course: string;
    level?: string;
    batch_name?: string;
    exam_date: string;
    assessment_score?: string;
    phone_or_email?: string;
  }[];
  payment_status_distribution: {
    payment_status: string;
    count: number;
    total_due: number;
  }[];
}

export interface SystemSettings {
  [key: string]: any;
}

export interface AttendanceRecord {
  enrollment_id: string;
  student_id: string;
  student_name: string;
  mobile_number?: string;
  status: 'Present' | 'Absent' | 'Late' | 'Excused';
  remarks?: string;
  attendance_id?: number | null;
  attendance_date: string;
}

export interface AttendanceBatchRoster {
  batch_id: string;
  date: string;
  total_students: number;
  roster: AttendanceRecord[];
}

export interface AttendanceSummary {
  enrollment_id: string;
  student_id: string;
  student_name: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  excused_days: number;
  attendance_percentage: number;
}

export interface MockTest {
  id?: number;
  enrollment_id: string;
  student_id?: string;
  student_name?: string;
  course: string;
  test_date: string;
  section_1: number;
  section_2: number;
  section_3: number;
  section_4: number;
  overall_score: number;
  teacher_feedback?: string;
  created_at?: string;
}
