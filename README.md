# AECS Class Management System 2083/84

**Abroad Education Consultancy Services Pvt. Ltd. (AECS)**  
*Adwait Marga, Purano Buspark, Bagbazar, Kathmandu, Nepal*

A complete, production-ready, fully responsive full-stack web application for student admissions, course enrollments, batch management, classroom attendance registers, mock test assessments, tuition fee collections, automated official receipt generation, and real-time executive analytics.

---

## 🌟 Key Features

1. **Executive Dashboard & Real-Time Analytics (`/dashboard`)**:
   - Live KPI cards: Unique Students, Total Enrollments, Active Students, Total Net Fees, Total Collections, Outstanding Balance, and Today's Collections.
   - Quick Action Launchpad: 1-click triggers for Enrollments, Fee Collections, Daily Attendance, and Mock Test evaluations.
   - Course-by-course financial breakdown table for **IELTS**, **PTE**, **Duolingo (DET)**, and **German**.
   - Batch capacity monitors with real-time seat availability progress bars.
   - Recent payment activity stream with 1-click printable receipt view.
   - Upcoming official exam bookings schedule.

2. **Master Class Records (Unified Directory) (`/master`)**:
   - Consolidated global view mapping all 34 fields from the original AECS spreadsheet.
   - Multi-parameter search & filtering (Course, German CEFR Level, Payment Status, Class Status, Exam Booked).
   - 1-click official receipt dispatch / resend directly from the table.
   - One-click CSV export matching spreadsheet headers.

3. **Dedicated Course Workspaces (`/ielts`, `/pte`, `/duolingo`, `/german`)**:
   - Tailored workspaces for **IELTS**, **PTE**, **Duolingo**, and **German**.
   - German workspace includes level selector for **A1 Foundation**, **A2 Elementary**, **B1 Intermediate**, and **B2 Advanced**.
   - Active batch filter pills showing schedule and available seats.
   - Fast inline data grid with quick payment triggers.

4. **Classroom Attendance & Participation Tracking (`/attendance`)**:
   - Daily attendance register per batch (Present, Absent, Late, Excused).
   - Batch participation analytics & attendance percentage progress bars.
   - **Printable Physical Attendance Sheets** formatted for paper sign-in sheets.
   - **WhatsApp Absence Alerts**: 1-click dispatcher to notify parents and students of absences.

5. **Mock Test Assessments & Modular Band Scores (`/assessments`)**:
   - Course-tailored score calculations:
     - **IELTS**: Listening, Reading, Writing, Speaking bands (0-9) with automatic overall band averaging.
     - **PTE**: Speaking & Writing, Reading, Listening (10-90) with overall score computation.
     - **German**: Lesen, Hören, Schreiben, Sprechen (0-25 each, Total / 100) with Pass/Fail evaluation.
     - **Duolingo**: Literacy, Comprehension, Conversation, Production (10-160).
   - Teacher feedback logging and automatic synchronization to student master profiles.

6. **Dual Master Administration (Teachers & Batches) (`/teachers-batches`)**:
   - **Teacher Master**: Profile records with automatic sequential ID generation (`AECS-TCH-XXX`), assigned courses, specialization, and active roster.
   - **Batch Master**: Dynamic batch ID generator (`IELTS-XXX`, `PTE-XXX`, `DET-XXX`, `GER-A1-XXX`), capacity configuration, teacher assignment, and real-time calculation of enrolled students vs. remaining seats.

7. **Student Fee Payments & Official Receipts Ledger (`/payments`)**:
   - Full transaction ledger with auto-generated receipt numbers (`AECS-RCP-XXXXX`).
   - Guard against overpayment: Strictly verifies that payment amount does not exceed the student's outstanding due balance.
   - **Printable Official Receipt Modal**: Styled official AECS receipt template complete with institutional header, student details, itemized fee breakdown, electronic verification mark, and print stylesheet (`@media print`).
   - Email receipt dispatcher with resend capability.

8. **Universal Student Directory & Cross-Course Dossier (`/students`)**:
   - Central repository linking students across multiple courses.
   - Smart deduplication: Typing a student's phone or email automatically checks for existing records to prevent duplicates.
   - Full student profile dossier displaying all enrolled classes and payment history.

9. **Automated Email Outbox & Virtual Dispatcher (`/emails`)**:
   - Dispatches branded HTML receipt emails to students upon payment.
   - Built-in Virtual Outbox with live HTML & plain text previewer for testing without mandatory SMTP credentials.
   - Full SMTP configuration support (e.g. Gmail, SendGrid, Zoho) in Settings.

10. **Role-Based Authentication & System Configuration (`/settings`)**:
    - Secure JWT and bcrypt password hashing.
    - Roles: `admin`, `counselor`, `teacher`.
    - Settings manager for default course tuition rates, ID prefixes, dropdown list options, and full JSON database backups.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Modern CSS & Tailwind CSS tokens (`#1F4E78` AECS Blue, `#D9EAF7` Subheader Tint), Lucide Icons, Canvas Confetti.
- **Backend**: Node.js, Express 5, CORS, JSON Web Tokens, Bcryptjs, Nodemailer.
- **Database**: SQLite with `better-sqlite3` (ACID transactions, WAL mode, zero configuration, stored in `data/aecs.db`).
- **Testing**: Automated API test suite (`npm run test:api`).

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18+)
- npm

### 1. Installation
In the project directory:
```bash
# Install backend dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 2. Running Locally (Development Mode)
You can run the server and frontend concurrently:
```bash
# Terminal 1: Start Backend API (Port 5000)
npm run dev:server

# Terminal 2: Start Vite Client (Port 5173)
npm run dev:client
```
Open **http://localhost:5173** in your browser.

### 3. Production Build & Serving
To build the React production bundle and serve everything from a single Express server:
```bash
# Build React client bundle
npm run build

# Start production server (serves API & React SPA on Port 5000)
npm start
```
Open **http://localhost:5000** in your browser.

---

## 🔐 Default Login Credentials

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@aecs.edu.np` | `Admin@123` | Full access (System settings, User accounts, Data exports, All modules) |
| **Admission Counselor** | `counselor@aecs.edu.np` | `Staff@123` | Student enrollment, Payment collections, Receipt generation, Course rosters |

---

## 🧪 Running Automated Tests

Run the automated test suite to verify all business rules, financial calculations, batch auto-population, attendance logging, and mock test scoring:
```bash
npm run test:api
```
*(All 24/24 tests pass)*
