const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'aecs.db');
const db = new Database(DB_PATH);

// Enable WAL mode for high concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'counselor',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS teachers (
      teacher_id TEXT PRIMARY KEY,
      teacher_name TEXT NOT NULL,
      mobile_number TEXT,
      email TEXT,
      courses TEXT,
      specialization TEXT,
      joining_date TEXT,
      employment_type TEXT DEFAULT 'Full Time',
      status TEXT DEFAULT 'Active',
      remarks TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS batches (
      batch_id TEXT PRIMARY KEY,
      course TEXT NOT NULL,
      level TEXT,
      batch_name TEXT NOT NULL,
      teacher_id TEXT,
      teacher_name TEXT,
      start_date TEXT,
      expected_end_date TEXT,
      class_days TEXT DEFAULT 'Sun - Fri',
      class_time TEXT,
      class_mode TEXT DEFAULT 'Physical',
      room_or_link TEXT,
      capacity INTEGER DEFAULT 20,
      batch_status TEXT DEFAULT 'Active',
      remarks TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (teacher_id) REFERENCES teachers (teacher_id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS students (
      student_id TEXT PRIMARY KEY,
      student_name TEXT NOT NULL,
      mobile_number TEXT,
      whatsapp_number TEXT,
      email TEXT,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      enrollment_id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      mobile_number TEXT,
      whatsapp_number TEXT,
      email TEXT,
      course TEXT NOT NULL,
      level TEXT,
      batch_id TEXT,
      batch_name TEXT,
      class_time TEXT,
      teacher_name TEXT,
      class_mode TEXT DEFAULT 'Physical',
      enrollment_date TEXT,
      start_date TEXT,
      expected_end_date TEXT,
      course_fee REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      net_fee REAL DEFAULT 0,
      total_paid REAL DEFAULT 0,
      due_amount REAL DEFAULT 0,
      payment_status TEXT DEFAULT 'Due',
      class_status TEXT DEFAULT 'Active',
      exam_booked TEXT DEFAULT 'No',
      exam_date TEXT,
      assessment_score TEXT,
      remarks TEXT,
      last_receipt_no TEXT,
      last_receipt_sent_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE RESTRICT,
      FOREIGN KEY (batch_id) REFERENCES batches (batch_id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      receipt_no TEXT PRIMARY KEY,
      payment_date TEXT NOT NULL,
      enrollment_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      course TEXT NOT NULL,
      level TEXT,
      batch_name TEXT,
      batch_id TEXT,
      teacher_name TEXT,
      class_time TEXT,
      course_fee REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      net_fee REAL DEFAULT 0,
      payment_amount REAL NOT NULL,
      total_paid_after REAL NOT NULL,
      due_amount_after REAL NOT NULL,
      payment_method TEXT NOT NULL,
      email TEXT,
      receipt_email_status TEXT DEFAULT 'PENDING',
      email_sent_date TEXT,
      source_sheet TEXT,
      remarks TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (enrollment_id) REFERENCES enrollments (enrollment_id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students (student_id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient TEXT NOT NULL,
      subject TEXT NOT NULL,
      html_body TEXT,
      plain_body TEXT,
      status TEXT NOT NULL,
      error_message TEXT,
      receipt_no TEXT,
      enrollment_id TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS counters (
      counter_type TEXT PRIMARY KEY,
      current_value INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id TEXT NOT NULL,
      enrollment_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      attendance_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Present',
      remarks TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(batch_id, enrollment_id, attendance_date)
    );

    CREATE TABLE IF NOT EXISTS mock_tests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enrollment_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      course TEXT NOT NULL,
      test_date TEXT NOT NULL,
      section_1 REAL DEFAULT 0,
      section_2 REAL DEFAULT 0,
      section_3 REAL DEFAULT 0,
      section_4 REAL DEFAULT 0,
      overall_score REAL DEFAULT 0,
      teacher_feedback TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  // Check if admin user exists
  const userCount = db.prepare('SELECT count(*) as cnt FROM users').get().cnt;
  if (userCount === 0) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('Admin@123', salt);
    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      'AECS Administrator',
      'admin@aecs.edu.np',
      hash,
      'admin'
    );
    const staffHash = bcrypt.hashSync('Staff@123', salt);
    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      'Admission Counselor',
      'counselor@aecs.edu.np',
      staffHash,
      'counselor'
    );
  }

  // Seed default settings
  const defaultSettings = [
    ['Company Name', 'Abroad Education Consultancy Services Pvt. Ltd.', 'company', 'Official registered company name'],
    ['Address Line 1', 'Adwait Marga, Purano Buspark', 'company', 'Primary street address'],
    ['Address Line 2', 'Bagbazar, Kathmandu, Nepal', 'company', 'City, state and country'],
    ['Phone Number', '+977-1-422XXXX / 98510XXXXX', 'company', 'Office contact telephone'],
    ['Email Sender Name', 'AECS Admissions & Accounts', 'email', 'Sender display name for automated emails'],
    ['Sender Email Address', 'info@aecs.edu.np', 'email', 'From address in emails'],
    ['Student ID Prefix', 'AECS-STU-', 'id_format', 'Prefix for Student IDs'],
    ['Enrollment ID Prefix', 'AECS-ENR-', 'id_format', 'Prefix for Enrollment IDs'],
    ['Receipt Prefix', 'AECS-RCP-', 'id_format', 'Prefix for Payment Receipts'],
    ['Teacher ID Prefix', 'AECS-TCH-', 'id_format', 'Prefix for Teacher IDs'],
    ['Student Pad', '4', 'id_format', 'Digits padding for Student IDs'],
    ['Enrollment Pad', '4', 'id_format', 'Digits padding for Enrollment IDs'],
    ['Receipt Pad', '5', 'id_format', 'Digits padding for Receipts'],
    ['Teacher Pad', '3', 'id_format', 'Digits padding for Teacher IDs'],
    ['IELTS Default Fee', '12500', 'fees', 'Default course fee for IELTS (NPR)'],
    ['PTE Default Fee', '11500', 'fees', 'Default course fee for PTE (NPR)'],
    ['Duolingo Default Fee', '8500', 'fees', 'Default course fee for Duolingo DET (NPR)'],
    ['German Default Fee', '16000', 'fees', 'Default course fee for German classes (NPR)'],
    ['Currency Code', 'NPR', 'system', 'Currency symbol and display code'],
    ['Academic Year', '2083/84', 'system', 'Active academic session'],
    ['Timezone', 'Asia/Kathmandu', 'system', 'Default timezone'],
    ['SMTP Host', '', 'email', 'Custom SMTP host (optional)'],
    ['SMTP Port', '587', 'email', 'SMTP port'],
    ['SMTP User', '', 'email', 'SMTP username'],
    ['SMTP Pass', '', 'email', 'SMTP password'],
    ['SMTP Secure', 'false', 'email', 'Use SSL/TLS'],
    ['Class Modes', JSON.stringify(['Physical', 'Online', 'Hybrid']), 'lists', 'Available class delivery modes'],
    ['Payment Methods', JSON.stringify(['Cash', 'Bank Transfer', 'eSewa', 'Khalti', 'Card', 'Other']), 'lists', 'Accepted payment methods'],
    ['Class Statuses', JSON.stringify(['Active', 'Completed', 'Dropped', 'On Hold']), 'lists', 'Student class progression statuses'],
    ['German Levels', JSON.stringify(['A1', 'A2', 'B1', 'B2']), 'lists', 'CEFR Levels for German classes'],
    ['Employment Types', JSON.stringify(['Full Time', 'Part Time', 'Contract', 'Visiting']), 'lists', 'Teacher employment categories'],
    ['Batch Statuses', JSON.stringify(['Upcoming', 'Active', 'Completed', 'On Hold', 'Cancelled']), 'lists', 'Batch life cycle statuses']
  ];

  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value, category, description) VALUES (?, ?, ?, ?)');
  for (const s of defaultSettings) {
    insertSetting.run(s[0], s[1], s[2], s[3]);
  }

  // Seed sample Teachers if empty
  const teacherCount = db.prepare('SELECT count(*) as cnt FROM teachers').get().cnt;
  if (teacherCount === 0) {
    const teachersData = [
      ['AECS-TCH-001', 'Ramesh Sharma', '9841234567', 'ramesh.sharma@aecs.edu.np', 'IELTS, PTE', 'IELTS Band 8.5 Master Trainer', '2024-01-15', 'Full Time', 'Active', 'Lead English Trainer'],
      ['AECS-TCH-002', 'Pooja Shrestha', '9851098765', 'pooja.shrestha@aecs.edu.np', 'PTE, Duolingo', 'Pearson Certified Specialist', '2024-03-01', 'Full Time', 'Active', 'PTE & DET Lead'],
      ['AECS-TCH-003', 'Klaus Weber / Dr. Subash Adhikari', '9860123456', 'subash.german@aecs.edu.np', 'German', 'Goethe-Zertifikat C1 Certified', '2024-02-10', 'Contract', 'Active', 'German A1-B2 Specialist'],
      ['AECS-TCH-004', 'Anil Thapa', '9813567890', 'anil.thapa@aecs.edu.np', 'IELTS, Duolingo', 'Grammar & Writing Focus', '2024-06-01', 'Part Time', 'Active', 'Morning IELTS batches']
    ];
    const insertTeacher = db.prepare(`
      INSERT INTO teachers (teacher_id, teacher_name, mobile_number, email, courses, specialization, joining_date, employment_type, status, remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of teachersData) {
      insertTeacher.run(...t);
    }
  }

  // Seed sample Batches if empty
  const batchCount = db.prepare('SELECT count(*) as cnt FROM batches').get().cnt;
  if (batchCount === 0) {
    const batchesData = [
      ['IELTS-001', 'IELTS', '', 'IELTS Morning Intensive (7:00 AM)', 'AECS-TCH-001', 'Ramesh Sharma', '2026-08-01', '2026-09-15', 'Sun - Fri', '7:00 AM - 8:30 AM', 'Physical', 'Room 101 (Main Hall)', 25, 'Active', 'Fast-track batch for Sep intake'],
      ['IELTS-002', 'IELTS', '', 'IELTS Evening Master (5:00 PM)', 'AECS-TCH-004', 'Anil Thapa', '2026-08-10', '2026-09-25', 'Sun - Fri', '5:00 PM - 6:30 PM', 'Physical', 'Room 102', 20, 'Active', 'Evening batch for working professionals'],
      ['PTE-001', 'PTE', '', 'PTE Super-Score Morning (8:00 AM)', 'AECS-TCH-002', 'Pooja Shrestha', '2026-08-05', '2026-09-10', 'Sun - Fri', '8:00 AM - 9:30 AM', 'Hybrid', 'Lab 1 / Zoom Link 1', 18, 'Active', 'Computer lab hands-on simulation'],
      ['DET-001', 'Duolingo', '', 'Duolingo Fast-Track Express', 'AECS-TCH-002', 'Pooja Shrestha', '2026-08-12', '2026-09-02', 'Sun - Fri', '11:00 AM - 12:30 PM', 'Online', 'Zoom Room 3', 15, 'Active', '3-week crash course with mock tests'],
      ['GER-A1-001', 'German', 'A1', 'German A1 Foundation (Morning)', 'AECS-TCH-003', 'Klaus Weber / Dr. Subash Adhikari', '2026-08-01', '2026-10-01', 'Sun - Fri', '6:30 AM - 8:00 AM', 'Physical', 'German Language Hall A', 20, 'Active', 'Goethe A1 exam preparation'],
      ['GER-B1-001', 'German', 'B1', 'German B1 Intensive (Afternoon)', 'AECS-TCH-003', 'Klaus Weber / Dr. Subash Adhikari', '2026-08-15', '2026-11-15', 'Sun - Fri', '1:00 PM - 3:00 PM', 'Physical', 'German Language Hall B', 15, 'Active', 'Nursing and Ausbildung candidates']
    ];

    const insertBatch = db.prepare(`
      INSERT INTO batches (batch_id, course, level, batch_name, teacher_id, teacher_name, start_date, expected_end_date, class_days, class_time, class_mode, room_or_link, capacity, batch_status, remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const b of batchesData) {
      insertBatch.run(...b);
    }
  }

  // Seed sample Students & Enrollments & Payments if empty
  const studentCount = db.prepare('SELECT count(*) as cnt FROM students').get().cnt;
  if (studentCount === 0) {
    const studentsData = [
      ['AECS-STU-0001', 'Bikash Karki', '9841112233', '9841112233', 'bikash.karki@example.com', 'Koteshwor, Kathmandu'],
      ['AECS-STU-0002', 'Srijana Gurung', '9851223344', '9851223344', 'srijana.gurung@example.com', 'Baneshwor, Kathmandu'],
      ['AECS-STU-0003', 'Prashant Tamang', '9861334455', '9861334455', 'prashant.tamang@example.com', 'Chabahil, Kathmandu'],
      ['AECS-STU-0004', 'Anisha Shrestha', '9801445566', '9801445566', 'anisha.shrestha@example.com', 'Lalitpur, Nepal'],
      ['AECS-STU-0005', 'Bibek Pandey', '9841556677', '9841556677', 'bibek.pandey@example.com', 'Bhaktapur, Nepal']
    ];

    const insertStudent = db.prepare(`
      INSERT INTO students (student_id, student_name, mobile_number, whatsapp_number, email, address)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const s of studentsData) {
      insertStudent.run(...s);
    }

    const enrollmentsData = [
      ['AECS-ENR-0001', 'AECS-STU-0001', 'Bikash Karki', '9841112233', '9841112233', 'bikash.karki@example.com', 'IELTS', '', 'IELTS-001', 'IELTS Morning Intensive (7:00 AM)', '7:00 AM - 8:30 AM', 'Ramesh Sharma', 'Physical', '2026-08-01', '2026-08-01', '2026-09-15', 12500, 1000, 11500, 11500, 0, 'Paid', 'Active', 'Yes', '2026-09-20', 'Target 7.5', 'Sep 2026 intake', 'AECS-RCP-00001', '2026-08-01 10:30'],
      ['AECS-ENR-0002', 'AECS-STU-0002', 'Srijana Gurung', '9851223344', '9851223344', 'srijana.gurung@example.com', 'PTE', '', 'PTE-001', 'PTE Super-Score Morning (8:00 AM)', '8:00 AM - 9:30 AM', 'Pooja Shrestha', 'Hybrid', '2026-08-03', '2026-08-05', '2026-09-10', 11500, 500, 11000, 6000, 5000, 'Partial', 'Active', 'No', '', 'Target 65+', 'Australia visa applicant', 'AECS-RCP-00002', '2026-08-03 11:15'],
      ['AECS-ENR-0003', 'AECS-STU-0003', 'Prashant Tamang', '9861334455', '9861334455', 'prashant.tamang@example.com', 'German', 'A1', 'GER-A1-001', 'German A1 Foundation (Morning)', '6:30 AM - 8:00 AM', 'Klaus Weber / Dr. Subash Adhikari', 'Physical', '2026-08-01', '2026-08-01', '2026-10-01', 16000, 1000, 15000, 15000, 0, 'Paid', 'Active', 'No', '', 'Preparing for Goethe A1', 'Germany bachelor aspirant', 'AECS-RCP-00003', '2026-08-01 12:00'],
      ['AECS-ENR-0004', 'AECS-STU-0004', 'Anisha Shrestha', '9801445566', '9801445566', 'anisha.shrestha@example.com', 'Duolingo', '', 'DET-001', 'Duolingo Fast-Track Express', '11:00 AM - 12:30 PM', 'Pooja Shrestha', 'Online', '2026-08-10', '2026-08-12', '2026-09-02', 8500, 0, 8500, 8500, 0, 'Paid', 'Active', 'Yes', '2026-09-05', 'Practice score 120', 'US Fall applicant', 'AECS-RCP-00004', '2026-08-10 14:20'],
      ['AECS-ENR-0005', 'AECS-STU-0005', 'Bibek Pandey', '9841556677', '9841556677', 'bibek.pandey@example.com', 'IELTS', '', 'IELTS-002', 'IELTS Evening Master (5:00 PM)', '5:00 PM - 6:30 PM', 'Anil Thapa', 'Physical', '2026-08-11', '2026-08-10', '2026-09-25', 12500, 0, 12500, 0, 12500, 'Due', 'Active', 'No', '', '', 'New enrollment pending payment', '', '']
    ];

    const insertEnrollment = db.prepare(`
      INSERT INTO enrollments (
        enrollment_id, student_id, student_name, mobile_number, whatsapp_number, email,
        course, level, batch_id, batch_name, class_time, teacher_name, class_mode,
        enrollment_date, start_date, expected_end_date, course_fee, discount, net_fee,
        total_paid, due_amount, payment_status, class_status, exam_booked, exam_date,
        assessment_score, remarks, last_receipt_no, last_receipt_sent_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const e of enrollmentsData) {
      insertEnrollment.run(...e);
    }

    const paymentsData = [
      ['AECS-RCP-00001', '2026-08-01', 'AECS-ENR-0001', 'AECS-STU-0001', 'Bikash Karki', 'IELTS', '', 'IELTS Morning Intensive (7:00 AM)', 'IELTS-001', 'Ramesh Sharma', '7:00 AM - 8:30 AM', 12500, 1000, 11500, 11500, 11500, 0, 'eSewa', 'bikash.karki@example.com', 'SENT', '2026-08-01 10:30', 'IELTS', 'Full payment via eSewa Ref: ESW98214'],
      ['AECS-RCP-00002', '2026-08-03', 'AECS-ENR-0002', 'AECS-STU-0002', 'Srijana Gurung', 'PTE', '', 'PTE Super-Score Morning (8:00 AM)', 'PTE-001', 'Pooja Shrestha', '8:00 AM - 9:30 AM', 11500, 500, 11000, 6000, 6000, 5000, 'Cash', 'srijana.gurung@example.com', 'SENT', '2026-08-03 11:15', 'PTE', 'First installment paid in cash. Remaining due next week.'],
      ['AECS-RCP-00003', '2026-08-01', 'AECS-ENR-0003', 'AECS-STU-0003', 'Prashant Tamang', 'German', 'A1', 'German A1 Foundation (Morning)', 'GER-A1-001', 'Klaus Weber / Dr. Subash Adhikari', '6:30 AM - 8:00 AM', 16000, 1000, 15000, 15000, 15000, 0, 'Bank Transfer', 'prashant.tamang@example.com', 'SENT', '2026-08-01 12:00', 'German', 'Nabil Bank Direct Transfer Ref: NB882910'],
      ['AECS-RCP-00004', '2026-08-10', 'AECS-ENR-0004', 'AECS-STU-0004', 'Anisha Shrestha', 'Duolingo', '', 'Duolingo Fast-Track Express', 'DET-001', 'Pooja Shrestha', '11:00 AM - 12:30 PM', 8500, 0, 8500, 8500, 8500, 0, 'Khalti', 'anisha.shrestha@example.com', 'SENT', '2026-08-10 14:20', 'Duolingo', 'Khalti digital wallet transfer']
    ];

    const insertPayment = db.prepare(`
      INSERT INTO payments (
        receipt_no, payment_date, enrollment_id, student_id, student_name,
        course, level, batch_name, batch_id, teacher_name, class_time,
        course_fee, discount, net_fee, payment_amount, total_paid_after, due_amount_after,
        payment_method, email, receipt_email_status, email_sent_date, source_sheet, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of paymentsData) {
      insertPayment.run(...p);
    }
  }

  // Update counters to max existing
  syncCounters();
}

function syncCounters() {
  const types = [
    { type: 'STUDENT', table: 'students', col: 'student_id', regex: /^AECS-STU-(\d+)$/ },
    { type: 'ENROLLMENT', table: 'enrollments', col: 'enrollment_id', regex: /^AECS-ENR-(\d+)$/ },
    { type: 'RECEIPT', table: 'payments', col: 'receipt_no', regex: /^AECS-RCP-(\d+)$/ },
    { type: 'TEACHER', table: 'teachers', col: 'teacher_id', regex: /^AECS-TCH-(\d+)$/ }
  ];

  for (const t of types) {
    const rows = db.prepare(`SELECT ${t.col} as val FROM ${t.table}`).all();
    let max = 0;
    for (const r of rows) {
      const match = String(r.val || '').match(t.regex);
      if (match) {
        max = Math.max(max, parseInt(match[1], 10));
      }
    }
    db.prepare('INSERT OR REPLACE INTO counters (counter_type, current_value) VALUES (?, ?)').run(t.type, max);
  }
}

function getNextId(counterType, prefix, padLength = 4) {
  const transaction = db.transaction(() => {
    let row = db.prepare('SELECT current_value FROM counters WHERE counter_type = ?').get(counterType);
    let nextVal = 1;
    if (row) {
      nextVal = row.current_value + 1;
      db.prepare('UPDATE counters SET current_value = ? WHERE counter_type = ?').run(nextVal, counterType);
    } else {
      db.prepare('INSERT INTO counters (counter_type, current_value) VALUES (?, ?)').run(counterType, 1);
    }
    return prefix + String(nextVal).padStart(padLength, '0');
  });
  return transaction();
}

function generateBatchId(course, level = '') {
  const normCourse = String(course || '').trim().toUpperCase();
  const normLevel = String(level || '').trim().toUpperCase();
  let prefix = 'BATCH-';
  if (normCourse === 'IELTS') prefix = 'IELTS-';
  else if (normCourse === 'PTE') prefix = 'PTE-';
  else if (normCourse === 'DUOLINGO') prefix = 'DET-';
  else if (normCourse === 'GERMAN') prefix = 'GER-' + (normLevel || 'GEN') + '-';

  const rows = db.prepare('SELECT batch_id FROM batches').all();
  let max = 0;
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('^' + escaped + '(\\d+)$', 'i');

  for (const r of rows) {
    const match = String(r.batch_id || '').match(re);
    if (match) {
      max = Math.max(max, parseInt(match[1], 10));
    }
  }

  return prefix + String(max + 1).padStart(3, '0');
}

function recalculateEnrollmentFinancials(enrollmentId) {
  const enrollment = db.prepare('SELECT * FROM enrollments WHERE enrollment_id = ?').get(enrollmentId);
  if (!enrollment) return null;

  const paymentsSum = db.prepare('SELECT COALESCE(SUM(payment_amount), 0) as total FROM payments WHERE enrollment_id = ?').get(enrollmentId).total;
  const courseFee = Number(enrollment.course_fee) || 0;
  const discount = Math.max(0, Number(enrollment.discount) || 0);
  const netFee = Math.max(0, courseFee - discount);
  const totalPaid = Number(paymentsSum) || 0;
  const dueAmount = Math.max(0, netFee - totalPaid);

  let paymentStatus = 'Due';
  if (totalPaid > 0 && dueAmount > 0.009) paymentStatus = 'Partial';
  if (netFee > 0 && dueAmount <= 0.009) paymentStatus = 'Paid';

  db.prepare(`
    UPDATE enrollments
    SET net_fee = ?, total_paid = ?, due_amount = ?, payment_status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE enrollment_id = ?
  `).run(netFee, totalPaid, dueAmount, paymentStatus, enrollmentId);

  return db.prepare('SELECT * FROM enrollments WHERE enrollment_id = ?').get(enrollmentId);
}

function findExistingStudent(email, mobile) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanMobile = String(mobile || '').replace(/\D/g, '');

  if (cleanEmail && cleanMobile) {
    const s = db.prepare("SELECT * FROM students WHERE lower(email) = ? OR replace(mobile_number, ' ', '') = ? OR replace(whatsapp_number, ' ', '') = ?").get(cleanEmail, cleanMobile, cleanMobile);
    if (s) return s;
  } else if (cleanEmail) {
    const s = db.prepare("SELECT * FROM students WHERE lower(email) = ?").get(cleanEmail);
    if (s) return s;
  } else if (cleanMobile) {
    const s = db.prepare("SELECT * FROM students WHERE replace(mobile_number, ' ', '') = ? OR replace(whatsapp_number, ' ', '') = ?").get(cleanMobile, cleanMobile);
    if (s) return s;
  }
  return null;
}

function getBatchCounts() {
  const batches = db.prepare('SELECT * FROM batches').all();
  return batches.map(batch => {
    const enrolled = db.prepare(`
      SELECT count(*) as cnt
      FROM enrollments
      WHERE batch_id = ? AND lower(class_status) = 'active'
    `).get(batch.batch_id).cnt;
    const capacity = Number(batch.capacity) || 0;
    const available = capacity > 0 ? Math.max(0, capacity - enrolled) : 0;
    return {
      ...batch,
      enrolled_students: enrolled,
      available_seats: available
    };
  });
}

function getSetting(key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
}

initDatabase();

module.exports = {
  db,
  initDatabase,
  getNextId,
  generateBatchId,
  recalculateEnrollmentFinancials,
  findExistingStudent,
  getBatchCounts,
  getSetting,
  setSetting
};
