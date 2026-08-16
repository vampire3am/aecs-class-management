import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { ToastContainer, ToastMessage } from './components/Toast';
import { EnrollmentModal } from './components/EnrollmentModal';
import { PaymentModal } from './components/PaymentModal';
import { ReceiptModal } from './components/ReceiptModal';

import { DashboardPage } from './pages/DashboardPage';
import { MasterRecordsPage } from './pages/MasterRecordsPage';
import { CoursePage } from './pages/CoursePage';
import { TeachersBatchesPage } from './pages/TeachersBatchesPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { StudentsPage } from './pages/StudentsPage';
import { AttendancePage } from './pages/AttendancePage';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { EmailOutboxPage } from './pages/EmailOutboxPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';

import { Enrollment, Payment } from './types/types';
import { api } from './services/api';

export function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const showToast = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Counts for sidebar badges
  const [counts, setCounts] = useState<{
    master?: number;
    ielts?: number;
    pte?: number;
    duolingo?: number;
    german?: number;
  }>({});

  const refreshCounts = async () => {
    try {
      const d = await api.getDashboard();
      const cObj: Record<string, number> = {
        master: d.summary.total_enrollments,
      };
      d.course_stats.forEach((c) => {
        cObj[c.course.toLowerCase()] = c.enrollments;
      });
      setCounts(cObj);
    } catch (_) {}
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshCounts();
    }
  }, [isAuthenticated, currentTab]);

  // Modal States
  const [enrollmentModalOpen, setEnrollmentModalOpen] = useState<boolean>(false);
  const [enrollmentCourse, setEnrollmentCourse] = useState<string>('IELTS');
  const [editEnrollmentTarget, setEditEnrollmentTarget] = useState<Enrollment | null>(null);

  const [paymentModalOpen, setPaymentModalOpen] = useState<boolean>(false);
  const [targetPaymentEnrollment, setTargetPaymentEnrollment] = useState<Enrollment | null>(null);

  const [receiptModalOpen, setReceiptModalOpen] = useState<boolean>(false);
  const [selectedReceiptPayment, setSelectedReceiptPayment] = useState<Payment | null>(null);

  const handleOpenEnrollment = (course?: string, editEnrollment?: Enrollment) => {
    setEnrollmentCourse(course || 'IELTS');
    setEditEnrollmentTarget(editEnrollment || null);
    setEnrollmentModalOpen(true);
  };

  const handleOpenPayment = (enrollment?: Enrollment) => {
    setTargetPaymentEnrollment(enrollment || null);
    setPaymentModalOpen(true);
  };

  const handleViewReceipt = (payment: Payment) => {
    setSelectedReceiptPayment(payment);
    setReceiptModalOpen(true);
  };

  const handleViewReceiptByNo = async (receiptNo: string) => {
    try {
      const res = await api.getPayment(receiptNo);
      setSelectedReceiptPayment(res.payment);
      setReceiptModalOpen(true);
    } catch (err: any) {
      showToast(err.message || 'Failed to fetch receipt', 'error');
    }
  };

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ fontWeight: 700, color: 'var(--aecs-primary)' }}>Loading AECS Class Management System...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="app-container">
      <Header
        onOpenEnrollment={() => handleOpenEnrollment()}
        onOpenPayment={() => handleOpenPayment()}
      />

      <div className="app-main-layout">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          counts={counts}
        />

        <main className="main-content">
          {currentTab === 'dashboard' && (
            <DashboardPage
              onOpenEnrollment={(course) => handleOpenEnrollment(course)}
              onOpenPayment={() => handleOpenPayment()}
              onNavigateTab={setCurrentTab}
              onViewReceipt={handleViewReceipt}
            />
          )}

          {currentTab === 'master' && (
            <MasterRecordsPage
              onOpenEnrollment={(course, edit) => handleOpenEnrollment(course, edit)}
              onOpenPaymentForEnrollment={(enr) => handleOpenPayment(enr)}
              onViewReceiptByNo={handleViewReceiptByNo}
              onShowToast={showToast}
            />
          )}

          {['ielts', 'pte', 'duolingo', 'german'].includes(currentTab) && (
            <CoursePage
              key={currentTab}
              courseName={
                currentTab === 'ielts'
                  ? 'IELTS'
                  : currentTab === 'pte'
                  ? 'PTE'
                  : currentTab === 'duolingo'
                  ? 'Duolingo'
                  : 'German'
              }
              onOpenEnrollment={(course, edit) => handleOpenEnrollment(course, edit)}
              onOpenPaymentForEnrollment={(enr) => handleOpenPayment(enr)}
              onViewReceiptByNo={handleViewReceiptByNo}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'attendance' && (
            <AttendancePage onShowToast={showToast} />
          )}

          {currentTab === 'assessments' && (
            <AssessmentsPage onShowToast={showToast} />
          )}

          {currentTab === 'teachers-batches' && (
            <TeachersBatchesPage onShowToast={showToast} />
          )}

          {currentTab === 'payments' && (
            <PaymentsPage
              onOpenPayment={() => handleOpenPayment()}
              onViewReceipt={handleViewReceipt}
              onShowToast={showToast}
            />
          )}

          {currentTab === 'students' && (
            <StudentsPage
              onShowToast={showToast}
              onOpenEnrollment={(course) => handleOpenEnrollment(course)}
              onViewReceiptByNo={handleViewReceiptByNo}
            />
          )}

          {currentTab === 'emails' && (
            <EmailOutboxPage onShowToast={showToast} />
          )}

          {currentTab === 'settings' && (
            <SettingsPage onShowToast={showToast} />
          )}
        </main>
      </div>

      {/* Global Modals */}
      <EnrollmentModal
        isOpen={enrollmentModalOpen}
        onClose={() => setEnrollmentModalOpen(false)}
        initialCourse={enrollmentCourse}
        editEnrollment={editEnrollmentTarget}
        onSuccess={(enr) => {
          showToast(
            editEnrollmentTarget
              ? `Enrollment ${enr.enrollment_id} updated successfully`
              : `Student ${enr.student_name} enrolled successfully (${enr.enrollment_id})`,
            'success'
          );
          refreshCounts();
        }}
      />

      <PaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        targetEnrollment={targetPaymentEnrollment}
        onSuccess={(payment, enr) => {
          showToast(
            `Payment of NPR ${payment.payment_amount.toLocaleString()} recorded. Receipt #${payment.receipt_no}`,
            'success'
          );
          refreshCounts();
        }}
        onViewReceipt={handleViewReceipt}
      />

      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        payment={selectedReceiptPayment}
        onResentEmail={(msg) => showToast(msg, 'success')}
      />

      {/* Global Toast Container */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
}

export default function App() {
  return <AppContent />;
}
