import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

export function StatusView() {
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(false);

  const checkHealth = async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setHealth({ ok: res.ok, ...data });
    } catch {
      setHealth({ ok: false, status: 'unreachable', database: 'unknown' });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="pm-container">
      <div className="pm-page-head">
        <div>
          <h1>Status</h1>
          <p>Live Express API and MongoDB health status from /api/health.</p>
        </div>
        <button type="button" className="pm-btn pm-btn-outline" onClick={checkHealth} disabled={checking}>
          <RefreshCw size={14} className={checking ? 'spin' : ''} /> Refresh
        </button>
      </div>

      <div className="pm-catalog-grid">
        <article className="pm-catalog-card">
          <div className="pm-catalog-head">
            <div>
              <h3>API Health</h3>
              <div className="pm-catalog-sub">/api/health</div>
            </div>
            <span className={`pm-pill-badge ${health?.ok ? 'resolved' : 'critical'}`}>
              <i />
              {health ? health.status : 'Checking'}
            </span>
          </div>
          <div className="pm-spec-rows">
            <div className="pm-spec-row">
              <span>Database</span>
              <strong>{health?.database || 'checking…'}</strong>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

export function AccountView({ user, theme, onChangeTheme, onSignOut }) {
  return (
    <div className="pm-container">
      <div className="pm-page-head">
        <div>
          <h1>Account</h1>
          <p>Signed-in user details and appearance preference.</p>
        </div>
      </div>

      <div className="pm-catalog-grid">
        <article className="pm-catalog-card">
          <h3>Profile</h3>
          <div className="pm-spec-rows">
            <div className="pm-spec-row">
              <span>Name</span>
              <strong>{user.name}</strong>
            </div>
            <div className="pm-spec-row">
              <span>Email</span>
              <strong>{user.email}</strong>
            </div>
            <div className="pm-spec-row">
              <span>Role</span>
              <strong>{user.role === 'admin' ? 'Administrator' : 'Engineer'}</strong>
            </div>
          </div>
          <div className="pm-catalog-actions">
            <button type="button" className="pm-btn pm-btn-outline pm-btn-sm" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </article>

        <article className="pm-catalog-card">
          <h3>Appearance</h3>
          <div className="pm-pill-tabs">
            {[
              ['light', 'Light'],
              ['dark', 'Dark'],
              ['system', 'System'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`pm-pill-tab ${theme === val ? 'active' : ''}`}
                onClick={() => onChangeTheme(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
