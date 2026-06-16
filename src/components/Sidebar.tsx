
import { LayoutDashboard, Settings, FileSpreadsheet, Layers } from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  hasData: boolean;
}

export default function Sidebar({ currentTab, setCurrentTab, hasData }: SidebarProps) {
  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <Layers className="brand-icon" />
        <span className="brand-text">Valida<span className="accent-text">TXN</span></span>
      </div>

      <nav className="sidebar-nav">
        <button
          className={`nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setCurrentTab('dashboard')}
        >
          <LayoutDashboard className="nav-icon" />
          <span>Dashboard & Validator</span>
        </button>

        <button
          className={`nav-item ${currentTab === 'rules' ? 'active' : ''}`}
          onClick={() => setCurrentTab('rules')}
        >
          <Settings className="nav-icon" />
          <span>Validation Rules</span>
        </button>

        <button
          className={`nav-item ${currentTab === 'generator' ? 'active' : ''}`}
          onClick={() => setCurrentTab('generator')}
        >
          <FileSpreadsheet className="nav-icon" />
          <span>Sample Generator</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <div className="footer-status">
          <div className={`status-dot ${hasData ? 'active' : 'idle'}`} />
          <span>{hasData ? 'Dataset Loaded' : 'No Data Ingested'}</span>
        </div>
      </div>
    </aside>
  );
}
