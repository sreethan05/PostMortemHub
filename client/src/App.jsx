import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { request } from './api.js';
import { parseIncidentPrompt } from './search.js';
import LoginPage from './components/LoginPage.jsx';
import PortalHeader from './components/PortalHeader.jsx';
import Sidebar from './components/Sidebar.jsx';
import ActionsView from './components/ActionsView.jsx';
import DashboardView from './components/DashboardView.jsx';
import CatalogView from './components/CatalogView.jsx';
import { AccountView, StatusView } from './components/WorkspaceSubViews.jsx';
import { DetailDrawer, IncidentModal } from './components/IncidentModals.jsx';

const getSavedSession = () => {
  try {
    return JSON.parse(localStorage.getItem('pmh-session') || 'null');
  } catch {
    return null;
  }
};

const getSavedTheme = () => localStorage.getItem('pmh-theme') || 'light';

export default function App() {
  const [session, setSession] = useState(getSavedSession);
  const [view, setView] = useState('dashboard');
  const [theme, setTheme] = useState(getSavedTheme);

  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [actionsRevision, setActionsRevision] = useState(0);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [service, setService] = useState('');
  const [recordType, setRecordType] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [toast, setToast] = useState('');
  const [promptText, setPromptText] = useState('');
  const [asked, setAsked] = useState('');
  const [loginNotice, setLoginNotice] = useState('');

  const searchInputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('pmh-theme', theme);
    const apply = () => {
      const dark =
        theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    };
    apply();
    if (theme !== 'system') return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    const handleSessionExpired = () => {
      setSession(null);
      setSelected(null);
      setError('');
      setLoginNotice('Your session expired. Please sign in again.');
    };
    window.addEventListener('pmh:session-expired', handleSessionExpired);
    return () => window.removeEventListener('pmh:session-expired', handleSessionExpired);
  }, []);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        q: query,
        status,
        severity,
        service,
        recordType,
        page: String(page),
        limit: '10',
      });
      const [list, summary] = await Promise.all([
        request(`/incidents?${params}`, { token: session.token }),
        request('/incidents/metrics', { token: session.token }),
      ]);
      setIncidents(list.items);
      setTotal(list.total);
      setPages(Math.max(1, list.pages));
      setMetrics(summary);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [page, query, recordType, service, session, severity, status]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!session) {
      setServices([]);
      return undefined;
    }

    let active = true;
    request('/incidents/facets', { token: session.token })
      .then((result) => {
        if (active) setServices(result.services || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, [session]);

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2800);
  };

  const signIn = (result) => {
    localStorage.setItem('pmh-session', JSON.stringify(result));
    setLoginNotice('');
    setSession(result);
    setView('dashboard');
  };

  const signOut = () => {
    localStorage.removeItem('pmh-session');
    setSession(null);
    setSelected(null);
  };

  const refreshAfterChange = async (message) => {
    await load();
    setActionsRevision((revision) => revision + 1);
    notify(message);
  };

  const askHistory = (value = promptText) => {
    const text = value.trim();
    if (!text) return;
    setAsked(text);
    setPromptText('');
    const filters = parseIncidentPrompt(text);
    setSeverity(filters.severity);
    setStatus(filters.status);
    setQuery(filters.query);
    setService('');
    setRecordType('');
    setPage(1);
    setView('dashboard');
  };

  const clearSearch = () => {
    setAsked('');
    setPromptText('');
    setQuery('');
    setStatus('');
    setSeverity('');
    setPage(1);
  };

  const clearAllFilters = () => {
    setAsked('');
    setPromptText('');
    setQuery('');
    setStatus('');
    setSeverity('');
    setService('');
    setRecordType('');
    setPage(1);
  };

  const navigateView = (nextView) => {
    if (nextView === 'public') {
      setRecordType('public');
      setPage(1);
    } else if (view === 'public' && recordType === 'public') {
      setRecordType('');
      setPage(1);
    }
    setView(nextView);
  };

  const focusSearch = () => {
    setView('dashboard');
    window.setTimeout(() => searchInputRef.current?.focus(), 60);
  };

  const activeNotice = useMemo(() => {
    if (noticeDismissed || !(metrics.critical > 0)) return null;
    return {
      message: `${metrics.critical} critical workspace ${metrics.critical === 1 ? 'incident requires' : 'incidents require'} attention.`,
      ctaLabel: 'Review critical',
      onAction: () => {
        setSeverity('Critical');
        setRecordType('workspace');
        setPage(1);
        setView('dashboard');
      },
    };
  }, [metrics.critical, noticeDismissed]);

  if (!session) {
    return <LoginPage onLogin={signIn} notice={loginNotice} />;
  }

  return (
    <div className="pm-frame">
      <PortalHeader
        user={session.user}
        theme={theme}
        onChangeTheme={setTheme}
        onNavigate={navigateView}
        onOpenReport={() => setModalOpen(true)}
        onFocusSearch={focusSearch}
        onSignOut={signOut}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        notice={activeNotice}
        onDismissNotice={() => setNoticeDismissed(true)}
      />

      <div className="pm-sheet">
        <div className="pm-workspace">
          <Sidebar
            view={view}
            onSelectView={navigateView}
            services={services}
            selectedService={service}
            onSelectService={(svc) => {
              setService(svc);
              setPage(1);
              setView('dashboard');
            }}
            openCount={metrics.open ?? 0}
            actionCount={metrics.openActions ?? 0}
            user={session.user}
            onSignOut={signOut}
            mobileOpen={mobileNavOpen}
            onCloseMobile={() => setMobileNavOpen(false)}
          />

          <main className="pm-main">
            {view === 'dashboard' && (
              <DashboardView
                incidents={incidents}
                total={total}
                page={page}
                pages={pages}
                loading={loading}
                error={error}
                metrics={metrics}
                query={query}
                status={status}
                severity={severity}
                recordType={recordType}
                service={service}
                services={services}
                promptText={promptText}
                asked={asked}
                searchInputRef={searchInputRef}
                onPromptChange={setPromptText}
                onAskHistory={askHistory}
                onClearSearch={clearSearch}
                onClearAllFilters={clearAllFilters}
                onStatusChange={(val) => {
                  setStatus(val);
                  setPage(1);
                }}
                onSeverityChange={(val) => {
                  setSeverity(val);
                  setPage(1);
                }}
                onServiceChange={(val) => {
                  setService(val);
                  setPage(1);
                }}
                onRecordTypeChange={(val) => {
                  setRecordType(val);
                  setPage(1);
                }}
                onPageChange={setPage}
                onRetry={load}
                onOpenReport={() => setModalOpen(true)}
                onSelectIncident={setSelected}
              />
            )}

            {view === 'incidents' && (
              <CatalogView
                title="Incidents"
                incidents={incidents}
                query={query}
                onQueryChange={(value) => {
                  setQuery(value);
                  setPage(1);
                }}
                page={page}
                pages={pages}
                total={total}
                loading={loading}
                error={error}
                onPageChange={setPage}
                recordTypeFilter={recordType}
                onFilterRecordType={(val) => {
                  setRecordType(val);
                  setPage(1);
                }}
                onSelectIncident={setSelected}
                onOpenReport={() => setModalOpen(true)}
              />
            )}

            {view === 'public' && (
              <CatalogView
                title="Public reports"
                incidents={incidents}
                query={query}
                onQueryChange={(value) => {
                  setQuery(value);
                  setPage(1);
                }}
                page={page}
                pages={pages}
                total={total}
                loading={loading}
                error={error}
                onPageChange={setPage}
                recordTypeFilter="public"
                onFilterRecordType={setRecordType}
                onSelectIncident={setSelected}
                onOpenReport={() => setModalOpen(true)}
                publicOnly
              />
            )}

            {view === 'actions' && (
              <ActionsView
                token={session.token}
                metrics={metrics}
                revision={actionsRevision}
                onSelectIncident={setSelected}
              />
            )}

            {view === 'status' && <StatusView />}

            {view === 'account' && (
              <AccountView
                user={session.user}
                theme={theme}
                onChangeTheme={setTheme}
                onSignOut={signOut}
              />
            )}
          </main>
        </div>
      </div>

      {modalOpen && (
        <IncidentModal
          token={session.token}
          services={services}
          onClose={() => setModalOpen(false)}
          onCreated={async () => {
            setModalOpen(false);
            setPage(1);
            await refreshAfterChange('Incident reported.');
          }}
        />
      )}

      {selected && (
        <DetailDrawer
          item={selected}
          token={session.token}
          admin={session.user.role === 'admin'}
          onClose={() => setSelected(null)}
          onChanged={() => refreshAfterChange('Incident updated.')}
          onDeleted={async () => {
            setSelected(null);
            await refreshAfterChange('Incident deleted.');
          }}
        />
      )}

      {toast && (
        <div className="pm-toast" role="status">
          <Check size={15} />
          {toast}
        </div>
      )}
    </div>
  );
}
