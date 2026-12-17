import {
  Activity,
  Box,
  Check,
  ClipboardCheck,
  FileText,
  LayoutGrid,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';

export default function Sidebar({
  view,
  onSelectView,
  services,
  selectedService,
  onSelectService,
  openCount,
  actionCount,
  user,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) {
  const select = (nextView) => {
    onSelectView(nextView);
    onCloseMobile();
  };

  return (
    <aside className={`pm-sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Workspace navigation">
      <div>
        <div className="pm-sidebar-caption">Workspace</div>
        <nav className="pm-nav-list">
          <button
            type="button"
            className={`pm-nav-item ${view === 'dashboard' ? 'active' : ''}`}
            onClick={() => select('dashboard')}
          >
            <LayoutGrid size={17} />
            <span>Dashboard</span>
          </button>
          <button
            type="button"
            className={`pm-nav-item ${view === 'actions' ? 'active' : ''}`}
            onClick={() => select('actions')}
          >
            <ClipboardCheck size={17} />
            <span>Follow-ups</span>
            {actionCount > 0 && <span className="pm-nav-count">{actionCount}</span>}
          </button>
          <button
            type="button"
            className={`pm-nav-item ${view === 'incidents' ? 'active' : ''}`}
            onClick={() => select('incidents')}
          >
            <Box size={17} />
            <span>Incidents</span>
            {openCount > 0 && <span className="pm-nav-count">{openCount}</span>}
          </button>
          <button
            type="button"
            className={`pm-nav-item ${view === 'public' ? 'active' : ''}`}
            onClick={() => select('public')}
          >
            <FileText size={17} />
            <span>Public reports</span>
          </button>
        </nav>

        <div className="pm-nav-divider" />

        <div className="pm-sidebar-caption">Services</div>
        <nav className="pm-nav-list" aria-label="Filter by service">
          {services.length ? (
            services.map((name) => (
              <button
                key={name}
                type="button"
                className={`pm-nav-item ${selectedService === name ? 'active' : ''}`}
                onClick={() => {
                  onSelectService(selectedService === name ? '' : name);
                  onCloseMobile();
                }}
              >
                <Activity size={15} />
                <span
                  style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {name}
                </span>
                {selectedService === name && <Check size={14} className="pm-nav-chevron" />}
              </button>
            ))
          ) : (
            <div style={{ padding: '4px 10px', fontSize: 12, color: 'var(--ink-muted)' }}>
              Services appear as incidents load.
            </div>
          )}
        </nav>

        <div className="pm-nav-divider" />

        <nav className="pm-nav-list" aria-label="System">
          <button
            type="button"
            className={`pm-nav-item ${view === 'status' ? 'active' : ''}`}
            onClick={() => select('status')}
          >
            <ShieldCheck size={17} />
            <span>Status</span>
          </button>
          <button
            type="button"
            className={`pm-nav-item ${view === 'account' ? 'active' : ''}`}
            onClick={() => select('account')}
          >
            <User size={17} />
            <span>Account</span>
          </button>
        </nav>
      </div>

      <div className="pm-sidebar-user">
        <div className="pm-sidebar-user-meta">
          <strong>{user.name}</strong>
          <span>{user.role === 'admin' ? 'Administrator' : 'Engineer'}</span>
        </div>
        <button
          type="button"
          className="pm-icon-btn"
          onClick={onSignOut}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
