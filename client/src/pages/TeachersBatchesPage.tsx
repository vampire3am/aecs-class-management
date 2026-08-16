import React, { useState, useEffect } from 'react';
import {
  Users,
  Calendar,
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  Download,
  Search,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Batch, Teacher } from '../types/types';
import { api } from '../services/api';
import { Badge } from '../components/Badge';
import { TeacherModal } from '../components/TeacherModal';
import { BatchModal } from '../components/BatchModal';

interface TeachersBatchesPageProps {
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const TeachersBatchesPage: React.FC<TeachersBatchesPageProps> = ({ onShowToast }) => {
  const [activeTab, setActiveTab] = useState<'batches' | 'teachers'>('batches');

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Search & Filters
  const [batchSearch, setBatchSearch] = useState<string>('');
  const [batchCourseFilter, setBatchCourseFilter] = useState<string>('All');
  const [teacherSearch, setTeacherSearch] = useState<string>('');

  // Modals state
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState<boolean>(false);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);

  const [isBatchModalOpen, setIsBatchModalOpen] = useState<boolean>(false);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [tList, bList] = await Promise.all([api.getTeachers(), api.getBatches()]);
      setTeachers(tList);
      setBatches(bList);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load teachers and batches', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDeleteTeacher = async (teacherId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete teacher ${name}?`)) return;
    try {
      await api.deleteTeacher(teacherId);
      onShowToast(`Teacher ${name} removed`, 'success');
      loadAll();
    } catch (err: any) {
      onShowToast(err.message || 'Failed to delete teacher', 'error');
    }
  };

  const handleDeleteBatch = async (batchId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete batch ${name}?`)) return;
    try {
      await api.deleteBatch(batchId);
      onShowToast(`Batch ${name} deleted`, 'success');
      loadAll();
    } catch (err: any) {
      onShowToast(err.message || 'Failed to delete batch', 'error');
    }
  };

  const filteredBatches = batches.filter((b) => {
    const matchesCourse = batchCourseFilter === 'All' || b.course.toLowerCase() === batchCourseFilter.toLowerCase();
    const matchesSearch =
      !batchSearch ||
      b.batch_name.toLowerCase().includes(batchSearch.toLowerCase()) ||
      b.batch_id.toLowerCase().includes(batchSearch.toLowerCase()) ||
      (b.teacher_name && b.teacher_name.toLowerCase().includes(batchSearch.toLowerCase()));
    return matchesCourse && matchesSearch;
  });

  const filteredTeachers = teachers.filter((t) => {
    return (
      !teacherSearch ||
      t.teacher_name.toLowerCase().includes(teacherSearch.toLowerCase()) ||
      t.teacher_id.toLowerCase().includes(teacherSearch.toLowerCase()) ||
      (t.courses && t.courses.toLowerCase().includes(teacherSearch.toLowerCase()))
    );
  });

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            Teachers & Batches Master Administration
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
            Manage instructors, class schedules, room allocation, and seat capacity limits
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={loadAll}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          {activeTab === 'batches' ? (
            <>
              <a href={api.getExportCSVUrl('batches')} className="btn btn-secondary" download>
                <Download size={14} />
                <span>Export Batches CSV</span>
              </a>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setSelectedBatch(null);
                  setIsBatchModalOpen(true);
                }}
              >
                <Plus size={14} />
                <span>Create New Batch</span>
              </button>
            </>
          ) : (
            <>
              <a href={api.getExportCSVUrl('teachers')} className="btn btn-secondary" download>
                <Download size={14} />
                <span>Export Teachers CSV</span>
              </a>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setSelectedTeacher(null);
                  setIsTeacherModalOpen(true);
                }}
              >
                <Plus size={14} />
                <span>Add Teacher</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'batches' ? 'active' : ''}`}
          onClick={() => setActiveTab('batches')}
        >
          <Calendar size={16} />
          <span>Batch Master ({batches.length})</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'teachers' ? 'active' : ''}`}
          onClick={() => setActiveTab('teachers')}
        >
          <Users size={16} />
          <span>Teacher Master ({teachers.length})</span>
        </button>
      </div>

      {/* TAB 1: BATCH MASTER */}
      {activeTab === 'batches' && (
        <div>
          <div className="filter-bar">
            <div className="filter-group">
              <div className="search-input-wrapper">
                <Search size={15} className="search-icon" />
                <input
                  type="text"
                  className="form-input"
                  value={batchSearch}
                  onChange={(e) => setBatchSearch(e.target.value)}
                  placeholder="Search batches, timings, teacher..."
                />
              </div>
            </div>

            <div className="filter-group">
              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={batchCourseFilter}
                onChange={(e) => setBatchCourseFilter(e.target.value)}
              >
                <option value="All">All Courses</option>
                <option value="IELTS">IELTS</option>
                <option value="PTE">PTE</option>
                <option value="Duolingo">Duolingo</option>
                <option value="German">German</option>
              </select>
            </div>
          </div>

          <div className="card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Batch ID</th>
                    <th>Course</th>
                    <th>Level</th>
                    <th>Batch Name</th>
                    <th>Assigned Teacher</th>
                    <th>Schedule & Time</th>
                    <th>Days</th>
                    <th>Mode</th>
                    <th>Room / Online Link</th>
                    <th className="numeric">Capacity</th>
                    <th className="numeric">Enrolled Active</th>
                    <th className="numeric">Seats Left</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBatches.map((b) => (
                    <tr key={b.batch_id}>
                      <td><strong style={{ color: 'var(--aecs-primary)' }}>{b.batch_id}</strong></td>
                      <td><strong>{b.course}</strong></td>
                      <td>{b.level ? <span className="badge badge-neutral">{b.level}</span> : '—'}</td>
                      <td>
                        <strong style={{ fontSize: '13.5px' }}>{b.batch_name}</strong>
                      </td>
                      <td>{b.teacher_name || '—'}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.class_time}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>
                          {b.start_date || 'TBD'} to {b.expected_end_date || 'TBD'}
                        </div>
                      </td>
                      <td>{b.class_days || 'Sun - Fri'}</td>
                      <td><span className="badge badge-neutral">{b.class_mode || 'Physical'}</span></td>
                      <td>
                        <span style={{ fontSize: '12px', color: 'var(--text-subtle)' }}>{b.room_or_link || '—'}</span>
                      </td>
                      <td className="numeric">{b.capacity || 20}</td>
                      <td className="numeric" style={{ fontWeight: 700, color: 'var(--aecs-primary)' }}>
                        {b.enrolled_students || 0}
                      </td>
                      <td
                        className="numeric"
                        style={{
                          fontWeight: 800,
                          color: (b.available_seats || 0) <= 2 ? 'var(--color-danger)' : 'var(--color-success)',
                        }}
                      >
                        {b.available_seats !== undefined ? b.available_seats : '—'}
                      </td>
                      <td><Badge status={b.batch_status || 'Active'} type="batch" /></td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                          <button
                            className="btn btn-sm btn-secondary btn-icon"
                            title="Edit Batch"
                            onClick={() => {
                              setSelectedBatch(b);
                              setIsBatchModalOpen(true);
                            }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            className="btn btn-sm btn-danger btn-icon"
                            title="Delete Batch"
                            onClick={() => handleDeleteBatch(b.batch_id, b.batch_name)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredBatches.length === 0 && (
                    <tr>
                      <td colSpan={14} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                        No batches found matching filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TEACHER MASTER */}
      {activeTab === 'teachers' && (
        <div>
          <div className="filter-bar">
            <div className="filter-group">
              <div className="search-input-wrapper">
                <Search size={15} className="search-icon" />
                <input
                  type="text"
                  className="form-input"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Search faculty name, ID, courses..."
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Teacher ID</th>
                    <th>Teacher Name</th>
                    <th>Mobile</th>
                    <th>Email</th>
                    <th>Courses Taught</th>
                    <th>Specialization / Certifications</th>
                    <th>Joining Date</th>
                    <th>Employment</th>
                    <th>Status</th>
                    <th className="numeric">Batches</th>
                    <th className="numeric">Active Students</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeachers.map((t) => (
                    <tr key={t.teacher_id}>
                      <td><strong style={{ color: 'var(--aecs-primary)' }}>{t.teacher_id}</strong></td>
                      <td>
                        <strong style={{ fontSize: '13.5px' }}>{t.teacher_name}</strong>
                        {t.remarks && (
                          <div style={{ fontSize: '11px', color: 'var(--text-subtle)' }}>{t.remarks}</div>
                        )}
                      </td>
                      <td>{t.mobile_number || '—'}</td>
                      <td>{t.email || '—'}</td>
                      <td>
                        <span style={{ fontWeight: 600, color: 'var(--aecs-primary)' }}>{t.courses || '—'}</span>
                      </td>
                      <td>{t.specialization || '—'}</td>
                      <td>{t.joining_date || '—'}</td>
                      <td><span className="badge badge-neutral">{t.employment_type || 'Full Time'}</span></td>
                      <td><Badge status={t.status || 'Active'} /></td>
                      <td className="numeric" style={{ fontWeight: 600 }}>{t.assigned_batches || 0}</td>
                      <td className="numeric" style={{ fontWeight: 700, color: 'var(--color-success)' }}>
                        {t.total_students || 0}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                          <button
                            className="btn btn-sm btn-secondary btn-icon"
                            title="Edit Teacher Profile"
                            onClick={() => {
                              setSelectedTeacher(t);
                              setIsTeacherModalOpen(true);
                            }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            className="btn btn-sm btn-danger btn-icon"
                            title="Delete Teacher"
                            onClick={() => handleDeleteTeacher(t.teacher_id, t.teacher_name)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredTeachers.length === 0 && (
                    <tr>
                      <td colSpan={12} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-subtle)' }}>
                        No faculty members found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <TeacherModal
        isOpen={isTeacherModalOpen}
        onClose={() => setIsTeacherModalOpen(false)}
        onSuccess={() => {
          onShowToast('Teacher profile updated successfully', 'success');
          loadAll();
        }}
        editTeacher={selectedTeacher}
      />

      <BatchModal
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        onSuccess={() => {
          onShowToast('Batch saved and seat count refreshed', 'success');
          loadAll();
        }}
        editBatch={selectedBatch}
      />
    </div>
  );
};
