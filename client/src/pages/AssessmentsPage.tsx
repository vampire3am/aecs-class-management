import React, { useState, useEffect } from 'react';
import {
  Award,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  BookOpen,
  GraduationCap
} from 'lucide-react';
import { MockTest } from '../types/types';
import { api } from '../services/api';
import { MockTestModal } from '../components/MockTestModal';

interface AssessmentsPageProps {
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const AssessmentsPage: React.FC<AssessmentsPageProps> = ({ onShowToast }) => {
  const [tests, setTests] = useState<MockTest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [courseFilter, setCourseFilter] = useState<string>('All');
  const [search, setSearch] = useState<string>('');

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  const loadTests = async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {};
      if (courseFilter !== 'All') params.course = courseFilter;
      const data = await api.getMockTests(params);
      setTests(data);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load assessments', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTests();
  }, [courseFilter]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this test result?')) return;
    try {
      await api.deleteMockTest(id);
      onShowToast('Mock test record deleted', 'success');
      loadTests();
    } catch (err: any) {
      onShowToast(err.message || 'Failed to delete test', 'error');
    }
  };

  const filteredTests = tests.filter((t) => {
    return (
      !search ||
      (t.student_name && t.student_name.toLowerCase().includes(search.toLowerCase())) ||
      (t.student_id && t.student_id.toLowerCase().includes(search.toLowerCase())) ||
      t.enrollment_id.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            Mock Test Assessments & Student Progression
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
            Modular band scores for IELTS, PTE, Duolingo, and German CEFR evaluation
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={loadTests}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
            <Award size={14} />
            <span>+ Record Mock Test</span>
          </button>
        </div>
      </div>

      {/* Course Filter Tabs */}
      <div className="tabs-nav">
        {['All', 'IELTS', 'PTE', 'Duolingo', 'German'].map((c) => (
          <button
            key={c}
            className={`tab-btn ${courseFilter === c ? 'active' : ''}`}
            onClick={() => setCourseFilter(c)}
          >
            {c === 'All' ? 'All Assessments' : `${c} Mock Tests`}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div className="filter-group">
          <div className="search-input-wrapper" style={{ minWidth: '300px' }}>
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, ID, enrollment..."
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Test ID</th>
                <th>Student Details</th>
                <th>Course</th>
                <th>Test Date</th>
                <th>Modular Breakdown</th>
                <th className="numeric">Overall Band / Score</th>
                <th>Teacher Feedback & Action Plan</th>
                <th style={{ textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTests.map((t) => (
                <tr key={t.id}>
                  <td><strong>#{t.id}</strong></td>
                  <td>
                    <strong style={{ fontSize: '13.5px', color: 'var(--text-main)' }}>
                      {t.student_name}
                    </strong>
                    <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
                      ID: {t.student_id} | Enr: {t.enrollment_id}
                    </div>
                  </td>

                  <td>
                    <span className="badge badge-neutral" style={{ fontWeight: 700 }}>
                      {t.course}
                    </span>
                  </td>

                  <td>{t.test_date}</td>

                  <td>
                    {t.course === 'IELTS' && (
                      <div style={{ fontSize: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <span>L: <strong>{t.section_1}</strong></span>
                        <span>R: <strong>{t.section_2}</strong></span>
                        <span>W: <strong>{t.section_3}</strong></span>
                        <span>S: <strong>{t.section_4}</strong></span>
                      </div>
                    )}
                    {t.course === 'German' && (
                      <div style={{ fontSize: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <span>Lesen: <strong>{t.section_1}</strong></span>
                        <span>Hören: <strong>{t.section_2}</strong></span>
                        <span>Schreiben: <strong>{t.section_3}</strong></span>
                        <span>Sprechen: <strong>{t.section_4}</strong></span>
                      </div>
                    )}
                    {t.course === 'PTE' && (
                      <div style={{ fontSize: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <span>SW: <strong>{t.section_1}</strong></span>
                        <span>R: <strong>{t.section_2}</strong></span>
                        <span>L: <strong>{t.section_3}</strong></span>
                      </div>
                    )}
                    {t.course === 'Duolingo' && (
                      <div style={{ fontSize: '12px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <span>Lit: <strong>{t.section_1}</strong></span>
                        <span>Comp: <strong>{t.section_2}</strong></span>
                        <span>Conv: <strong>{t.section_3}</strong></span>
                        <span>Prod: <strong>{t.section_4}</strong></span>
                      </div>
                    )}
                  </td>

                  <td className="numeric">
                    <span
                      className="badge"
                      style={{
                        background: '#dbeafe',
                        color: '#1e40af',
                        fontSize: '13px',
                        fontWeight: 900,
                        padding: '4px 10px',
                      }}
                    >
                      {t.course === 'IELTS' ? `Band ${t.overall_score}` : t.course === 'German' ? `${t.overall_score}/100` : t.overall_score}
                    </span>
                  </td>

                  <td style={{ fontSize: '12px', color: 'var(--text-subtle)', maxWidth: '300px' }}>
                    {t.teacher_feedback || 'No comments recorded'}
                  </td>

                  <td style={{ textAlign: 'center' }}>
                    <button
                      className="btn btn-sm btn-danger btn-icon"
                      title="Delete Mock Test"
                      onClick={() => t.id && handleDelete(t.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}

              {!loading && filteredTests.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                    No mock test records found. Use "+ Record Mock Test" to log student scores.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mock Test Modal */}
      <MockTestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          onShowToast('Mock test score recorded and synced to student profile', 'success');
          loadTests();
        }}
      />
    </div>
  );
};
