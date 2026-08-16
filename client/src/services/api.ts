import {
  DashboardData,
  Enrollment,
  Payment,
  Student,
  Teacher,
  Batch,
  EmailLog,
  User,
  AttendanceRecord,
  AttendanceBatchRoster,
  AttendanceSummary,
  MockTest
} from '../types/types';

const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('aecs_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMsg = `Error ${response.status}: ${response.statusText}`;
    try {
      const errJson = await response.json();
      if (errJson && errJson.error) errorMsg = errJson.error;
    } catch (_) {}
    throw new Error(errorMsg);
  }

  return response.json();
}

export const api = {
  // Auth
  login: (credentials: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  getMe: () => request<User>('/auth/me'),
  getUsers: () => request<User[]>('/auth/users'),
  createUser: (user: Partial<User> & { password?: string }) =>
    request<User>('/auth/users', { method: 'POST', body: JSON.stringify(user) }),
  deleteUser: (id: number) =>
    request<{ success: boolean }>(`/auth/users/${id}`, { method: 'DELETE' }),

  // Dashboard
  getDashboard: () => request<DashboardData>('/dashboard'),

  // Master Class Records
  getMasterRecords: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return request<Enrollment[]>(`/master${query ? `?${query}` : ''}`);
  },
  sendMasterReceipt: (enrollment_id: string) =>
    request<{ success: boolean; message: string; receipt_no: string; sent_date: string }>(
      '/master/send-receipt',
      { method: 'POST', body: JSON.stringify({ enrollment_id }) }
    ),
  refreshMaster: () =>
    request<{ success: boolean; count: number; message: string }>('/master/refresh', { method: 'POST' }),

  // Enrollments
  getEnrollments: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return request<Enrollment[]>(`/enrollments${query ? `?${query}` : ''}`);
  },
  getEnrollment: (id: string) =>
    request<Enrollment & { payments: Payment[]; student?: Student }>(`/enrollments/${id}`),
  createEnrollment: (data: any) =>
    request<Enrollment>('/enrollments', { method: 'POST', body: JSON.stringify(data) }),
  updateEnrollment: (id: string, data: Partial<Enrollment>) =>
    request<Enrollment>(`/enrollments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEnrollment: (id: string) =>
    request<{ success: boolean }>(`/enrollments/${id}`, { method: 'DELETE' }),

  // Payments
  getPayments: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return request<Payment[]>(`/payments${query ? `?${query}` : ''}`);
  },
  getPayment: (receipt_no: string) =>
    request<{ payment: Payment; emailPreview: any; enrollment: Enrollment }>(`/payments/${receipt_no}`),
  createPayment: (data: {
    enrollment_id: string;
    payment_amount: number;
    payment_method: string;
    payment_date?: string;
    remarks?: string;
    send_email?: boolean;
  }) =>
    request<{ payment: Payment; enrollment: Enrollment; email_status: string; email_error?: string }>(
      '/payments',
      { method: 'POST', body: JSON.stringify(data) }
    ),
  resendPaymentReceipt: (receipt_no: string, email?: string) =>
    request<{ success: boolean; message: string; sent_date: string }>(
      `/payments/${receipt_no}/resend`,
      { method: 'POST', body: JSON.stringify({ email }) }
    ),
  deletePayment: (receipt_no: string) =>
    request<{ success: boolean; enrollment: Enrollment }>(`/payments/${receipt_no}`, { method: 'DELETE' }),

  // Students
  getStudents: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return request<Student[]>(`/students${query ? `?${query}` : ''}`);
  },
  lookupStudent: (mobile?: string, email?: string) => {
    const query = new URLSearchParams({ mobile: mobile || '', email: email || '' }).toString();
    return request<{ found: boolean; student?: Student }>(`/students/lookup?${query}`);
  },
  getStudent: (id: string) =>
    request<Student & { enrollments: Enrollment[]; payments: Payment[] }>(`/students/${id}`),
  createStudent: (data: Partial<Student>) =>
    request<Student>('/students', { method: 'POST', body: JSON.stringify(data) }),
  updateStudent: (id: string, data: Partial<Student>) =>
    request<Student>(`/students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Teachers
  getTeachers: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return request<Teacher[]>(`/teachers${query ? `?${query}` : ''}`);
  },
  getActiveTeachers: () => request<Teacher[]>('/teachers/active'),
  getTeacher: (id: string) => request<Teacher & { batches: Batch[] }>(`/teachers/${id}`),
  createTeacher: (data: Partial<Teacher>) =>
    request<Teacher>('/teachers', { method: 'POST', body: JSON.stringify(data) }),
  updateTeacher: (id: string, data: Partial<Teacher>) =>
    request<Teacher>(`/teachers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTeacher: (id: string) =>
    request<{ success: boolean }>(`/teachers/${id}`, { method: 'DELETE' }),

  // Batches
  getBatches: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return request<Batch[]>(`/batches${query ? `?${query}` : ''}`);
  },
  getActiveBatchesByCourse: (course: string) =>
    request<Batch[]>(`/batches/active/${encodeURIComponent(course)}`),
  getBatch: (id: string) => request<Batch & { students: Enrollment[] }>(`/batches/${id}`),
  createBatch: (data: Partial<Batch>) =>
    request<Batch>('/batches', { method: 'POST', body: JSON.stringify(data) }),
  updateBatch: (id: string, data: Partial<Batch> & { sync_to_enrollments?: boolean }) =>
    request<Batch>(`/batches/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBatch: (id: string) =>
    request<{ success: boolean }>(`/batches/${id}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => request<{ raw: any[]; settings: Record<string, any> }>('/settings'),
  updateSettings: (settings: Record<string, any>) =>
    request<{ success: boolean; message: string }>('/settings', {
      method: 'POST',
      body: JSON.stringify({ settings }),
    }),

  // Emails
  getEmailLogs: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return request<EmailLog[]>(`/emails${query ? `?${query}` : ''}`);
  },
  getEmailLog: (id: number) => request<EmailLog>(`/emails/${id}`),
  sendTestEmail: (test_email: string) =>
    request<{ success: boolean; message: string; status: string }>('/emails/test', {
      method: 'POST',
      body: JSON.stringify({ test_email }),
    }),

  // Attendance
  getAttendance: (batch_id: string, date?: string) => {
    const query = new URLSearchParams({ batch_id, date: date || '' }).toString();
    return request<AttendanceBatchRoster>(`/attendance?${query}`);
  },
  saveBatchAttendance: (batch_id: string, date: string, records: AttendanceRecord[]) =>
    request<{ success: boolean; count: number; message: string }>('/attendance/batch', {
      method: 'POST',
      body: JSON.stringify({ batch_id, date, records }),
    }),
  getAttendanceSummary: (batch_id: string) =>
    request<AttendanceSummary[]>(`/attendance/summary?batch_id=${encodeURIComponent(batch_id)}`),
  getStudentAttendance: (enrollment_id: string) =>
    request<any[]>(`/attendance/student/${encodeURIComponent(enrollment_id)}`),

  // Mock Tests
  getMockTests: (params?: Record<string, string>) => {
    const query = new URLSearchParams(params).toString();
    return request<MockTest[]>(`/mocktests${query ? `?${query}` : ''}`);
  },
  recordMockTest: (data: Partial<MockTest>) =>
    request<MockTest>('/mocktests', { method: 'POST', body: JSON.stringify(data) }),
  deleteMockTest: (id: number) =>
    request<{ success: boolean }>(`/mocktests/${id}`, { method: 'DELETE' }),

  // Export URLs
  getExportCSVUrl: (type: string) => `${API_BASE}/export/csv/${type}`,
  getBackupUrl: () => `${API_BASE}/export/backup`,
};
