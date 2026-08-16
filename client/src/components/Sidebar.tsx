import React from 'react';
import {
  LayoutDashboard,
  FileSpreadsheet,
  GraduationCap,
  Users2,
  Receipt,
  UserCheck,
  Mail,
  Settings as SettingsIcon,
  Download,
  CalendarCheck,
  Award
} from 'lucide-react';
import { api } from '../services/api';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  counts?: {
    master?: number;
    ielts?: number;
    pte?: number;
    duolingo?: number;
    german?: number;
  };
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, counts = {} }) => {
  return (
    <aside className="app-sidebar">
      <div className="sidebar-nav">
        <div className="nav-section-title">Overview</div>
        <button
          className={`nav-link ${currentTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => onSelectTab('dashboard')}
        >
          <div className="nav-link-left">
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </div>
        </button>

        <button
          className={`nav-link ${currentTab === 'master' ? 'active' : ''}`}
          onClick={() => onSelectTab('master')}
        >
          <div className="nav-link-left">
            <FileSpreadsheet size={17} />
            <span>Master Records</span>
          </div>
          {counts.master !== undefined && <span className="nav-badge">{counts.master}</span>}
        </button>

        <div className="nav-section-title">Courses Workspaces</div>
        <button
          className={`nav-link ${currentTab === 'ielts' ? 'active' : ''}`}
          onClick={() => onSelectTab('ielts')}
        >
          <div className="nav-link-left">
            <GraduationCap size={17} color="#2563eb" />
            <span>IELTS</span>
          </div>
          {counts.ielts !== undefined && <span className="nav-badge">{counts.ielts}</span>}
        </button>

        <button
          className={`nav-link ${currentTab === 'pte' ? 'active' : ''}`}
          onClick={() => onSelectTab('pte')}
        >
          <div className="nav-link-left">
            <GraduationCap size={17} color="#059669" />
            <span>PTE</span>
          </div>
          {counts.pte !== undefined && <span className="nav-badge">{counts.pte}</span>}
        </button>

        <button
          className={`nav-link ${currentTab === 'duolingo' ? 'active' : ''}`}
          onClick={() => onSelectTab('duolingo')}
        >
          <div className="nav-link-left">
            <GraduationCap size={17} color="#d97706" />
            <span>Duolingo (DET)</span>
          </div>
          {counts.duolingo !== undefined && <span className="nav-badge">{counts.duolingo}</span>}
        </button>

        <button
          className={`nav-link ${currentTab === 'german' ? 'active' : ''}`}
          onClick={() => onSelectTab('german')}
        >
          <div className="nav-link-left">
            <GraduationCap size={17} color="#dc2626" />
            <span>German (A1-B2)</span>
          </div>
          {counts.german !== undefined && <span className="nav-badge">{counts.german}</span>}
        </button>

        <div className="nav-section-title">Academic & Classroom</div>
        <button
          className={`nav-link ${currentTab === 'attendance' ? 'active' : ''}`}
          onClick={() => onSelectTab('attendance')}
        >
          <div className="nav-link-left">
            <CalendarCheck size={17} color="#0891b2" />
            <span>Daily Attendance</span>
          </div>
        </button>

        <button
          className={`nav-link ${currentTab === 'assessments' ? 'active' : ''}`}
          onClick={() => onSelectTab('assessments')}
        >
          <div className="nav-link-left">
            <Award size={17} color="#7c3aed" />
            <span>Mock Test Scores</span>
          </div>
        </button>

        <div className="nav-section-title">Administration</div>
        <button
          className={`nav-link ${currentTab === 'teachers-batches' ? 'active' : ''}`}
          onClick={() => onSelectTab('teachers-batches')}
        >
          <div className="nav-link-left">
            <Users2 size={17} />
            <span>Teachers & Batches</span>
          </div>
        </button>

        <button
          className={`nav-link ${currentTab === 'payments' ? 'active' : ''}`}
          onClick={() => onSelectTab('payments')}
        >
          <div className="nav-link-left">
            <Receipt size={17} />
            <span>Payments & Receipts</span>
          </div>
        </button>

        <button
          className={`nav-link ${currentTab === 'students' ? 'active' : ''}`}
          onClick={() => onSelectTab('students')}
        >
          <div className="nav-link-left">
            <UserCheck size={17} />
            <span>Students Directory</span>
          </div>
        </button>

        <div className="nav-section-title">Communications & Tools</div>
        <button
          className={`nav-link ${currentTab === 'emails' ? 'active' : ''}`}
          onClick={() => onSelectTab('emails')}
        >
          <div className="nav-link-left">
            <Mail size={17} />
            <span>Email Outbox</span>
          </div>
        </button>

        <button
          className={`nav-link ${currentTab === 'settings' ? 'active' : ''}`}
          onClick={() => onSelectTab('settings')}
        >
          <div className="nav-link-left">
            <SettingsIcon size={17} />
            <span>Settings</span>
          </div>
        </button>
      </div>

      <div className="sidebar-footer">
        <a
          href={api.getBackupUrl()}
          className="btn btn-secondary"
          style={{ width: '100%', fontSize: '12px', justifyContent: 'center' }}
          download
        >
          <Download size={13} />
          <span>Full JSON Backup</span>
        </a>
      </div>
    </aside>
  );
};
