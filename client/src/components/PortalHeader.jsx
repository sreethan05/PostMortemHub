import { useEffect, useRef, useState } from 'react';
import { Menu, Monitor, Moon, MoreHorizontal, Search, Sun, X } from 'lucide-react';
import { PostMortemLogo } from './BrandMark.jsx';

export default function PortalHeader({
  user,
  theme,
  onChangeTheme,
  onNavigate,
  onOpenReport,
  onFocusSearch,
  onSignOut,
  onToggleMobileNav,
  notice,
  onDismissNotice,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const closeOnOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="pm-header">
        <div className="pm-header-left">
          <button
            type="button"
            className="pm-mobile-menu"
            onClick={onToggleMobileNav}
            aria-label="Open navigation"
          >
            <Menu size={19} />
          </button>
          <button
            type="button"
            className="pm-brand"
            onClick={() => onNavigate('dashboard')}
          >
            <PostMortemLogo size={20} color="#ffffff" />
            <span>PostMortem Hub</span>
          </button>
        </div>

        <div className="pm-header-right" ref={menuRef}>
          <button type="button" className="pm-header-link" onClick={onOpenReport}>
            Report incident
          </button>

          <button
            type="button"
            className="pm-user-pill"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="pm-user-initials">{initials}</span>
            <MoreHorizontal size={15} />
          </button>

          <button
            type="button"
            className="pm-header-search"
            aria-label="Focus incident search"
            onClick={onFocusSearch}
          >
            <Search size={15} />
          </button>

          {menuOpen && (
            <div className="pm-account-menu" role="menu">
              <div className="pm-account-head">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </div>

              <div className="pm-account-items">
                <button
                  type="button"
                  role="menuitem"
                  className="pm-account-item"
                  onClick={() => { setMenuOpen(false); onNavigate('dashboard'); }}
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pm-account-item"
                  onClick={() => { setMenuOpen(false); onNavigate('incidents'); }}
                >
                  Incidents
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pm-account-item"
                  onClick={() => { setMenuOpen(false); onNavigate('public'); }}
                >
                  Public reports
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pm-account-item"
                  onClick={() => { setMenuOpen(false); onNavigate('status'); }}
                >
                  Status
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pm-account-item"
                  onClick={() => { setMenuOpen(false); onNavigate('account'); }}
                >
                  Account
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="pm-account-item"
                  onClick={() => { setMenuOpen(false); onSignOut(); }}
                >
                  Sign out
                </button>
              </div>

              <div className="pm-theme-bar" role="group" aria-label="Theme preference">
                <button
                  type="button"
                  className={`pm-theme-btn ${theme === 'light' ? 'active' : ''}`}
                  aria-label="Light theme"
                  onClick={() => onChangeTheme('light')}
                >
                  <Sun size={15} />
                </button>
                <button
                  type="button"
                  className={`pm-theme-btn ${theme === 'dark' ? 'active' : ''}`}
                  aria-label="Dark theme"
                  onClick={() => onChangeTheme('dark')}
                >
                  <Moon size={15} />
                </button>
                <button
                  type="button"
                  className={`pm-theme-btn ${theme === 'system' ? 'active' : ''}`}
                  aria-label="System theme"
                  onClick={() => onChangeTheme('system')}
                >
                  <Monitor size={15} />
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {notice && (
        <div className="pm-notice-wrap">
          <div className="pm-notice-banner" role="status">
            <span>{notice.message}</span>
            <button type="button" className="pm-notice-cta" onClick={notice.onAction}>
              {notice.ctaLabel}
            </button>
            <button
              type="button"
              className="pm-notice-dismiss"
              aria-label="Dismiss notice"
              onClick={onDismissNotice}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
