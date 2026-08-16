import React, { useState, useEffect } from 'react';
import {
  Save,
  RefreshCw,
  Building,
  DollarSign,
  Hash,
  Mail,
  Users,
  Shield,
  Trash2,
  Plus,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';
import { User } from '../types/types';
import { useAuth } from '../context/AuthContext';

interface SettingsPageProps {
  onShowToast: (msg: string, type?: 'success' | 'error' | 'warning') => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onShowToast }) => {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'system' | 'users'>('system');

  const [settings, setSettings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  // Users management
  const [users, setUsers] = useState<User[]>([]);
  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserEmail, setNewUserEmail] = useState<string>('');
  const [newUserPassword, setNewUserPassword] = useState<string>('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'counselor' | 'teacher'>('counselor');
  const [addingUser, setAddingUser] = useState<boolean>(false);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await api.getSettings();
      setSettings(res.settings);
      if (currentUser?.role === 'admin') {
        const uList = await api.getUsers();
        setUsers(uList);
      }
    } catch (err: any) {
      onShowToast(err.message || 'Failed to load system settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleChange = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSettings(settings);
      onShowToast('System settings and fee defaults saved successfully', 'success');
    } catch (err: any) {
      onShowToast(err.message || 'Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail || !newUserPassword) {
      onShowToast('Please fill all user fields', 'warning');
      return;
    }
    setAddingUser(true);
    try {
      await api.createUser({
        name: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
      });
      onShowToast(`Staff account for ${newUserName} created`, 'success');
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      const uList = await api.getUsers();
      setUsers(uList);
    } catch (err: any) {
      onShowToast(err.message || 'Failed to create user', 'error');
    } finally {
      setAddingUser(false);
    }
  };

  const handleDeleteUser = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete user account for ${name}?`)) return;
    try {
      await api.deleteUser(id);
      onShowToast(`User ${name} deleted`, 'success');
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (err: any) {
      onShowToast(err.message || 'Failed to delete user', 'error');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <RefreshCw size={28} className="spin" color="var(--aecs-primary)" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--aecs-primary)' }}>
            System Settings & Institution Configuration
          </h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)' }}>
            Configure organization details, default tuition rates, auto-ID formats, SMTP relay, and staff permissions
          </p>
        </div>

        <button className="btn btn-secondary" onClick={loadSettings}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          <span>Reload</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'system' ? 'active' : ''}`}
          onClick={() => setActiveTab('system')}
        >
          <Building size={16} />
          <span>System & Course Settings</span>
        </button>
        {currentUser?.role === 'admin' && (
          <button
            className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            <span>Staff & User Accounts ({users.length})</span>
          </button>
        )}
      </div>

      {activeTab === 'system' ? (
        <form onSubmit={handleSaveSettings}>
          {/* Institution Info */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Building size={17} color="var(--aecs-primary)" />
                <span>1. Organization & Branding Details</span>
              </div>
            </div>
            <div className="card-body">
              <div className="form-row">
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Registered Company Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Company Name'] || ''}
                    onChange={(e) => handleChange('Company Name', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Office Phone Numbers</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Phone Number'] || ''}
                    onChange={(e) => handleChange('Phone Number', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Address Line 1</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Address Line 1'] || ''}
                    onChange={(e) => handleChange('Address Line 1', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2 (City, Country)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Address Line 2'] || ''}
                    onChange={(e) => handleChange('Address Line 2', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email Sender Display Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Email Sender Name'] || ''}
                    onChange={(e) => handleChange('Email Sender Name', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Sender Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    value={settings['Sender Email Address'] || ''}
                    onChange={(e) => handleChange('Sender Email Address', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Active Academic Session</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Academic Year'] || '2083/84'}
                    onChange={(e) => handleChange('Academic Year', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Default Course Fees */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <DollarSign size={17} color="var(--aecs-primary)" />
                <span>2. Default Course Tuition Fees (NPR)</span>
              </div>
            </div>
            <div className="card-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">IELTS Default Fee (NPR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={settings['IELTS Default Fee'] || 0}
                    onChange={(e) => handleChange('IELTS Default Fee', Number(e.target.value))}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">PTE Default Fee (NPR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={settings['PTE Default Fee'] || 0}
                    onChange={(e) => handleChange('PTE Default Fee', Number(e.target.value))}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Duolingo DET Default Fee (NPR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={settings['Duolingo Default Fee'] || 0}
                    onChange={(e) => handleChange('Duolingo Default Fee', Number(e.target.value))}
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">German Default Fee (NPR)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={settings['German Default Fee'] || 0}
                    onChange={(e) => handleChange('German Default Fee', Number(e.target.value))}
                    min="0"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ID Formats & Padding */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Hash size={17} color="var(--aecs-primary)" />
                <span>3. Automated Sequential ID Prefixes & Padding</span>
              </div>
            </div>
            <div className="card-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Student ID Prefix</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Student ID Prefix'] || 'AECS-STU-'}
                    onChange={(e) => handleChange('Student ID Prefix', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment ID Prefix</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Enrollment ID Prefix'] || 'AECS-ENR-'}
                    onChange={(e) => handleChange('Enrollment ID Prefix', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Receipt Prefix</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Receipt Prefix'] || 'AECS-RCP-'}
                    onChange={(e) => handleChange('Receipt Prefix', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher ID Prefix</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['Teacher ID Prefix'] || 'AECS-TCH-'}
                    onChange={(e) => handleChange('Teacher ID Prefix', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SMTP Configuration */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Mail size={17} color="var(--aecs-primary)" />
                <span>4. SMTP Mail Server Configuration (Optional)</span>
              </div>
            </div>
            <div className="card-body">
              <p style={{ fontSize: '12.5px', color: 'var(--text-subtle)', marginBottom: '12px' }}>
                Leave empty to log dispatched receipts in the virtual in-app Outbox. Fill with your SMTP credentials (e.g. Gmail, Zoho, SendGrid) to relay live emails.
              </p>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">SMTP Host</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['SMTP Host'] || ''}
                    onChange={(e) => handleChange('SMTP Host', e.target.value)}
                    placeholder="e.g. smtp.gmail.com"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SMTP Port</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['SMTP Port'] || '587'}
                    onChange={(e) => handleChange('SMTP Port', e.target.value)}
                    placeholder="587 or 465"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SMTP User</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settings['SMTP User'] || ''}
                    onChange={(e) => handleChange('SMTP User', e.target.value)}
                    placeholder="admissions@aecs.edu.np"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SMTP Password / App Key</label>
                  <input
                    type="password"
                    className="form-input"
                    value={settings['SMTP Pass'] || ''}
                    onChange={(e) => handleChange('SMTP Pass', e.target.value)}
                    placeholder="••••••••••••"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '30px' }}>
            <button type="submit" className="btn btn-primary" style={{ padding: '10px 24px', fontSize: '14px' }} disabled={saving}>
              <Save size={16} />
              <span>{saving ? 'Saving System Settings...' : 'Save All Settings'}</span>
            </button>
          </div>
        </form>
      ) : (
        /* USERS TAB */
        <div>
          {/* Add Staff Form */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Shield size={17} color="var(--aecs-primary)" />
                <span>Create Staff Account</span>
              </div>
            </div>
            <div className="card-body">
              <form onSubmit={handleCreateUser} className="form-row" style={{ alignItems: 'flex-end' }}>
                <div className="form-group">
                  <label className="form-label">Staff Full Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="e.g. Suman Sharma"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Staff Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="suman@aecs.edu.np"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-input"
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as any)}
                  >
                    <option value="counselor">Counselor / Receptionist</option>
                    <option value="teacher">Teacher / Instructor</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>

                <div className="form-group">
                  <button type="submit" className="btn btn-primary" disabled={addingUser} style={{ width: '100%' }}>
                    <Plus size={14} />
                    <span>{addingUser ? 'Creating...' : 'Add Account'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Users Table */}
          <div className="card">
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Full Name</th>
                    <th>Email Address</th>
                    <th>Role</th>
                    <th>Created At</th>
                    <th style={{ textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>#{u.id}</strong></td>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td>
                        <span
                          className="badge"
                          style={{
                            background: u.role === 'admin' ? '#fef3c7' : '#dbeafe',
                            color: u.role === 'admin' ? '#b45309' : '#1d4ed8',
                            textTransform: 'uppercase',
                            fontWeight: 700,
                          }}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td style={{ fontSize: '12px', color: 'var(--text-subtle)' }}>{u.created_at || '—'}</td>
                      <td style={{ textAlign: 'center' }}>
                        {u.id !== currentUser?.id && (
                          <button
                            className="btn btn-sm btn-danger btn-icon"
                            title="Delete User Account"
                            onClick={() => handleDeleteUser(u.id, u.name)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
