import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronDown,
  ChevronLeft, ChevronRight, Clock3, Download, Filter, Gauge,
  LoaderCircle, LogOut, Menu, Plus, Settings2, Shield, Siren,
  Sparkles, X,
} from 'lucide-react';
import { request } from './api.js';
import { parseIncidentPrompt } from './search.js';
import { formatElapsed } from './analytics.js';

const getSavedSession = () => {
  try { return JSON.parse(localStorage.getItem('pmh-session') || 'null'); }
  catch { return null; }
};
const slug = (value = '') => value.toLowerCase().replaceAll(' ', '-');

export default function App() {
  const [session, setSession] = useState(getSavedSession);
  const [incidents, setIncidents] = useState([]);
  const [metrics, setMetrics] = useState({});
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
  const [navOpen, setNavOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [promptText, setPromptText] = useState('');
  const [asked, setAsked] = useState('');

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ q: query, status, severity, service, recordType, page: String(page), limit: '10' });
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

  useEffect(() => { load(); }, [load]);

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3000);
  };
  const signIn = (result) => {
    localStorage.setItem('pmh-session', JSON.stringify(result));
    setSession(result);
  };
  const signOut = () => {
    localStorage.removeItem('pmh-session');
    setSession(null);
    setSelected(null);
  };
  const refreshAfterChange = async (message) => {
    await load();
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
    window.setTimeout(() => document.querySelector('.incident-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  };
  const services = useMemo(() => [...new Set(incidents.map((item) => item.service))].sort(), [incidents]);
  const rangeStart = total === 0 ? 0 : (page - 1) * 10 + 1;
  const rangeEnd = Math.min(page * 10, total);

  if (!session) return <Login onLogin={signIn} />;

  return (
    <div className="app-shell">
      <header className="portal-header">
        <button className="portal-menu" onClick={() => setNavOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
        <div className="portal-brand"><span className="portal-brand-mark"><Activity size={19} /></span><span>PostMortem <b>Hub</b></span></div>
        <nav className="portal-links" aria-label="Product navigation">
          <button onClick={() => { setStatus(''); setSeverity(''); setPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Dashboard</button>
          <button onClick={() => { setStatus(''); setPage(1); document.querySelector('#incidents')?.scrollIntoView({ behavior: 'smooth' }); }}>Incidents</button>
          <button onClick={() => { setStatus('Resolved'); setPage(1); document.querySelector('#incidents')?.scrollIntoView({ behavior: 'smooth' }); }}>Postmortems</button>
        </nav>
      </header>
      <aside className={`sidebar ${navOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-mobile-heading"><button className="icon-button" onClick={() => setNavOpen(false)} aria-label="Close navigation"><X size={18} /></button></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className="nav-link selected" onClick={() => { setStatus(''); setPage(1); }}><Gauge size={17} />Overview</button>
          <button className="nav-link" onClick={() => { setStatus(''); setPage(1); document.querySelector('.incident-section')?.scrollIntoView({ behavior: 'smooth' }); }}><Siren size={17} />Incidents<span className="nav-badge">{metrics.open ?? 0}</span></button>
          <button className="nav-link" onClick={() => { setStatus('Resolved'); setPage(1); document.querySelector('.incident-section')?.scrollIntoView({ behavior: 'smooth' }); }}><Check size={17} />Postmortems</button>
        </nav>

        <div className="nav-caption service-caption">SERVICES</div>
        <div className="service-nav">
          {services.length ? services.map((name, index) => (
            <button className="service-nav-item" key={name} onClick={() => { setService(service === name ? '' : name); setPage(1); }}>
              <i className={`service-dot dot-${index % 4}`} /><span>{name}</span>{service === name && <Check size={14} />}
            </button>
          )) : <p className="nav-empty">Services appear as incidents are reported.</p>}
        </div>

        <div className="sidebar-bottom">
          <div className="profile-card">
            <div className="profile-avatar">{session.user.name.slice(0, 1).toUpperCase()}</div>
            <div className="profile-copy"><strong>{session.user.name}</strong><span>{session.user.role === 'admin' ? 'Administrator' : 'Engineer'}</span></div>
            <button className="icon-button" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <div className="page-content">
          <section className="page-heading conversation-heading">
            <div>
              <h1>Dashboard</h1>
              <p>Production incidents and sourced public reports.</p>
            </div>
            <button className="button button-primary" onClick={() => setModalOpen(true)}><Plus size={17} />Report incident</button>
          </section>

          <form className="ask-panel" onSubmit={(event) => { event.preventDefault(); askHistory(); }}>
            <div className="ask-mark"><Sparkles size={19} /></div>
            <div className="ask-main">
              <label htmlFor="incident-question">Search incident history</label>
              <div className="ask-input-row"><input id="incident-question" value={promptText} onChange={(event) => setPromptText(event.target.value)} placeholder="Search a service, symptom, or fix…" /><button className="ask-submit" disabled={!promptText.trim()} aria-label="Search incident history"><ArrowRight size={18} /></button></div>
            </div>
          </form>
          {asked && <div className="search-answer"><div className="answer-check"><Check size={15} /></div><div><strong>Records matching “{asked}”</strong><span>{total} {total === 1 ? 'incident' : 'incidents'} from your saved history · matched by words in titles and descriptions</span></div><button onClick={() => { setAsked(''); setQuery(''); setStatus(''); setSeverity(''); setPage(1); }}>Clear search</button></div>}
          {error && <div className="error-banner" role="alert"><span>{error}</span><button onClick={load}>Try again</button></div>}

          <section id="summary" className="metric-grid" aria-label="Incident summary">
            <MetricCard icon={<Check size={17} />} label="Public postmortems" value={incidents.filter((item) => item.recordType === 'public').length} detail="Sourced reference reports" tone="blue" />
            <MetricCard icon={<Activity size={17} />} label="Open incidents" value={metrics.open ?? 0} detail="In this workspace" tone="green" />
            <MetricCard icon={<Clock3 size={17} />} label="Services covered" value={new Set(incidents.map((item) => item.service)).size} detail="Across visible reports" tone="violet" />
          </section>

          {metrics.critical > 0 && (
            <div className="attention-banner">
              <div className="attention-icon"><Siren size={17} /></div>
              <div><strong>{metrics.critical} critical {metrics.critical === 1 ? 'incident needs' : 'incidents need'} attention</strong><span>Review ownership and the latest investigation updates.</span></div>
              <button onClick={() => { setSeverity('Critical'); setPage(1); document.querySelector('.incident-section')?.scrollIntoView({ behavior: 'smooth' }); }}>Review incidents <ArrowRight size={15} /></button>
            </div>
          )}

          <section id="incidents" className="incident-section">
            <div className="section-header">
              <div><h2>Incidents</h2><p>Workspace records and public postmortems</p></div>
              {(query || status || severity || service || recordType) && <button className="button button-secondary" onClick={() => { setQuery(''); setStatus(''); setSeverity(''); setService(''); setRecordType(''); setAsked(''); setPage(1); }}><Settings2 size={15} />Clear filters</button>}
            </div>
            <div className="table-toolbar">
              <div className="filter-tabs" role="tablist" aria-label="Filter by status">
                <button className={!status ? 'filter-tab active' : 'filter-tab'} onClick={() => { setStatus(''); setPage(1); }}>All incidents <span>{total}</span></button>
                <button className={status === 'Open' ? 'filter-tab active' : 'filter-tab'} onClick={() => { setStatus(status === 'Open' ? '' : 'Open'); setPage(1); }}>Open</button>
                <button className={status === 'Investigating' ? 'filter-tab active' : 'filter-tab'} onClick={() => { setStatus(status === 'Investigating' ? '' : 'Investigating'); setPage(1); }}>Investigating</button>
                <button className={status === 'Resolved' ? 'filter-tab active' : 'filter-tab'} onClick={() => { setStatus(status === 'Resolved' ? '' : 'Resolved'); setPage(1); }}>Resolved</button>
              </div>
              <div className="table-filters">
                <label className="select-filter"><Filter size={14} /><select value={severity} onChange={(event) => { setSeverity(event.target.value); setPage(1); }} aria-label="Filter severity"><option value="">Any severity</option>{['Critical', 'High', 'Medium', 'Low'].map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label>
                <label className="select-filter source-filter"><select value={recordType} onChange={(event) => { setRecordType(event.target.value); setPage(1); }} aria-label="Filter record source"><option value="">All sources</option><option value="workspace">Workspace incidents</option><option value="public">Public reports</option></select><ChevronDown size={14} /></label>
              </div>
            </div>

            <div className="incident-table-wrap">
              <table className="incident-table">
                <thead><tr><th>Incident</th><th>Service</th><th>Severity</th><th>Status</th><th>Owner</th><th>Last updated</th><th><span className="sr-only">Open</span></th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan="7" className="table-message"><LoaderCircle className="spin" size={19} />Loading incidents…</td></tr> : incidents.length ? incidents.map((item) => <IncidentRow key={item._id} item={item} onClick={() => setSelected(item)} />) : (
                    <tr><td colSpan="7"><div className="empty-state"><div className="empty-icon"><Check size={19} /></div><strong>No incidents found</strong><span>Try adjusting your filters, or report a new incident.</span><button className="button button-secondary" onClick={() => setModalOpen(true)}><Plus size={15} />Report an incident</button></div></td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer"><span>Showing <strong>{rangeStart}–{rangeEnd}</strong> of <strong>{total}</strong> incidents</span><div className="pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={15} /></button><span>Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={15} /></button></div></div>
          </section>

        </div>
      </main>

      {modalOpen && <IncidentModal token={session.token} services={services} onClose={() => setModalOpen(false)} onCreated={async () => { setModalOpen(false); setPage(1); await refreshAfterChange('Incident reported.'); }} />}
      {selected && <DetailDrawer item={selected} token={session.token} admin={session.user.role === 'admin'} onClose={() => setSelected(null)} onChanged={() => refreshAfterChange('Incident updated.')} onDeleted={async () => { setSelected(null); await refreshAfterChange('Incident deleted.'); }} />}
      {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
    </div>
  );
}

function MetricCard({ icon, label, value, detail, tone }) {
  return <article className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><div className="metric-copy"><strong>{value ?? '—'}</strong><span>{label}</span><small>{detail}</small></div></article>;
}

function IncidentRow({ item, onClick }) {
  return <tr className="incident-row" onClick={onClick} tabIndex={0} onKeyDown={(event) => event.key === 'Enter' && onClick()}>
    <td><div className="incident-title-cell"><span className={`severity-rail ${slug(item.severity)}`} /><span><strong>{item.title}</strong><small>#{String(item._id).slice(-6).toUpperCase()}{item.recordType === 'public' && <span className="public-label">Public report</span>}</small></span></div></td>
    <td><span className="service-name"><i className={`service-dot dot-${item.service.length % 4}`} />{item.service}</span></td>
    <td><span className={`severity-badge ${slug(item.severity)}`}><i />{item.severity}</span></td>
    <td><span className={`status-badge ${slug(item.status)}`}><i />{item.status}</span></td>
    <td><span className="owner-cell"><span className="owner-avatar">{item.assignee === 'Unassigned' ? '—' : item.assignee.slice(0, 1).toUpperCase()}</span>{item.assignee || 'Unassigned'}</span></td>
    <td><time className="updated-time">{item.recordType === 'public' ? new Date(item.resolvedAt || item.openedAt).toLocaleDateString() : timeAgo(item.updatedAt)}</time></td>
    <td><ChevronRight size={16} className="row-chevron" /></td>
  </tr>;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('engineer@postmortem.local');
  const [password, setPassword] = useState('Engineer123!');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { onLogin(await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })); }
    catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };
  return <main className="login-page">
    <div className="login-decoration decoration-one" /><div className="login-decoration decoration-two" />
    <section className="login-card">
      <div className="brand-lockup login-brand"><div className="brand-symbol"><Siren size={18} /></div><span>after<span className="brand-em">action</span></span></div>
      <span className="login-overline">INCIDENT LEARNING PLATFORM</span>
      <h1>Welcome back</h1><p className="login-subtitle">Sign in to your engineering workspace.</p>
      <form onSubmit={submit} className="login-form">
        <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required /></label>
        <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="button button-primary login-submit" disabled={busy}>{busy && <LoaderCircle className="spin" size={16} />}Sign in <ArrowRight size={16} /></button>
      </form>
      <div className="demo-box"><div className="demo-shield"><Shield size={16} /></div><div><strong>Explore the demo workspace</strong><span>Engineer: engineer@postmortem.local</span><span>Admin: admin@postmortem.local</span><span>Password: Engineer123! / Admin123!</span></div></div>
      <div className="login-foot">A clear record helps teams move forward.</div>
    </section>
  </main>;
}

function IncidentModal({ token, services, onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', service: services[0] || 'API Gateway', severity: 'High' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { await request('/incidents', { token, method: 'POST', body: JSON.stringify(form) }); await onCreated(); }
    catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };
  return <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <form className="dialog" onSubmit={submit}>
      <div className="dialog-heading"><div><span className="dialog-overline">NEW INCIDENT</span><h2>Report an incident</h2><p>Share what you know. Your team can add investigation details later.</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></div>
      <label>Incident title<input name="title" value={form.title} onChange={update} minLength="5" maxLength="140" placeholder="e.g. Checkout requests are timing out" required /></label>
      <label>Description<textarea name="description" value={form.description} onChange={update} minLength="15" maxLength="5000" rows="4" placeholder="Describe the impact, symptoms, and when it started." required /></label>
      <div className="dialog-fields"><label>Service<select name="service" value={form.service} onChange={update}>{[...new Set([...services, 'API Gateway', 'Billing Engine', 'Job Scheduler', 'Other'])].map((item) => <option key={item}>{item}</option>)}</select></label><label>Severity<select name="severity" value={form.severity} onChange={update}>{['Critical', 'High', 'Medium', 'Low'].map((item) => <option key={item}>{item}</option>)}</select></label></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy && <LoaderCircle className="spin" size={16} />}Create incident</button></div>
    </form>
  </div>;
}

function DetailDrawer({ item, token, admin, onClose, onChanged, onDeleted }) {
  const [detail, setDetail] = useState(item);
  const [note, setNote] = useState('');
  const [cause, setCause] = useState(item.rootCause || '');
  const [fix, setFix] = useState(item.fix || '');
  const [assignee, setAssignee] = useState(item.assignee || '');
  const [suggestions, setSuggestions] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    request(`/incidents/${item._id}/similar`, { token })
      .then((data) => { if (active) setSuggestions(data.suggestions); })
      .catch(() => {})
      .finally(() => { if (active) setSimilarLoading(false); });
    return () => { active = false; };
  }, [item._id, token]);
  const patch = async (body) => {
    setBusy(true); setError('');
    try { const data = await request(`/incidents/${item._id}`, { token, method: 'PATCH', body: JSON.stringify(body) }); setDetail(data.incident); await onChanged(); }
    catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };
  const deleteIncident = async () => {
    if (!window.confirm('Delete this incident permanently?')) return;
    try { await request(`/incidents/${item._id}`, { token, method: 'DELETE' }); await onDeleted(); }
    catch (requestError) { setError(requestError.message); }
  };
  const setStatus = (next) => next === 'Resolved' ? patch({ status: next, rootCause: cause, fix }) : patch({ status: next });

  return <div className="overlay drawer-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <aside className="detail-drawer" aria-label={`Incident details: ${detail.title}`}>
      <div className="drawer-header"><div><span className="dialog-overline">INCIDENT · #{String(item._id).slice(-6).toUpperCase()}</span><h2>{detail.title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close details"><X size={19} /></button></div>
      <div className="drawer-badges"><span className={`severity-badge ${slug(detail.severity)}`}><i />{detail.severity}</span><span className={`status-badge ${slug(detail.status)}`}><i />{detail.status}</span><span className="drawer-service">{detail.service}</span></div>
      <p className="drawer-description">{detail.description}</p>
      {detail.recordType === 'public' && <a className="source-link" href={detail.sourceUrl} target="_blank" rel="noreferrer"><ArrowUpRight size={14} />{detail.sourceLabel} · Open original postmortem</a>}
      {detail.recordType === 'public' && <div className="read-only-note"><Shield size={15} /> Public reference record · read-only source example</div>}
      <div className="drawer-block incident-analytics">
        <div className="block-heading"><h3>Incident analytics</h3><span>From this incident’s recorded data</span></div>
        <div className="incident-analytics-grid">
          <div><strong>{formatElapsed(detail.openedAt, detail.resolvedAt)}</strong><span>{detail.status === 'Resolved' ? 'Resolution time' : 'Time open'}</span></div>
          <div><strong>{detail.timeline?.length || 0}</strong><span>Timeline entries</span></div>
          <div><strong>{similarLoading ? '…' : suggestions.length}</strong><span>Related resolved matches</span></div>
        </div>
        <p className="analytics-footnote">Related matches use shared keywords; up to 3 resolved reports are shown.</p>
      </div>
      {detail.recordType === 'public' ? <div className="drawer-block public-resolution"><div className="block-heading"><h3>Source report details</h3><span>Summary · see original for full report</span></div><div><strong>Customer impact</strong><p>{detail.impact || detail.description}</p></div><div><strong>Root cause</strong><p>{detail.rootCause}</p></div>{detail.contributingFactors && <div><strong>Contributing factors</strong><p>{detail.contributingFactors}</p></div>}<div><strong>Recovery and follow-up</strong><p>{detail.fix}</p></div></div> : <>
        <div className="drawer-block"><div className="block-heading"><h3>Owner</h3><span>Keep responsibility clear</span></div><div className="owner-editor"><input value={assignee} onChange={(event) => setAssignee(event.target.value)} placeholder="Name or leave unassigned" aria-label="Incident owner" /><button className="button button-secondary" disabled={busy} onClick={() => patch({ assignee })}>Save</button></div></div>
        <div className="drawer-block"><div className="block-heading"><h3>Status</h3><span>Update as the response progresses</span></div><div className="status-options">{['Open', 'Investigating', 'Mitigated', 'Resolved'].map((value) => <button key={value} className={detail.status === value ? 'chosen' : ''} onClick={() => setStatus(value)} disabled={busy}>{value}</button>)}</div></div>
        <div className="drawer-block"><div className="block-heading"><h3>Resolution</h3><span>Cause and fix are required to resolve</span></div><label>Root cause<textarea rows="3" value={cause} onChange={(event) => setCause(event.target.value)} placeholder="What led to the incident?" /></label><label>Fix and remediation<textarea rows="3" value={fix} onChange={(event) => setFix(event.target.value)} placeholder="What restored service or prevents a repeat?" /></label><button className="button button-secondary" disabled={busy} onClick={() => patch({ rootCause: cause, fix })}>Save resolution notes</button></div>
      </>}
      <div className="drawer-block"><div className="block-heading"><h3>Investigation timeline</h3><span>Updates are attributed and timestamped</span></div><div className="timeline">{[...(detail.timeline || [])].reverse().map((event) => <div className="timeline-item" key={event._id}><i /><div><strong>{event.message}</strong><span>{event.actor} · {new Date(event.createdAt).toLocaleString()}</span></div></div>)}</div>{detail.recordType !== 'public' && <div className="note-editor"><textarea value={note} onChange={(event) => setNote(event.target.value)} rows="2" placeholder="Add an investigation update…" aria-label="Investigation update" /><button className="button button-primary" disabled={!note.trim() || busy} onClick={async () => { await patch({ note }); setNote(''); }}>Add update</button></div>}</div>
      {suggestions.length > 0 && <div className="drawer-block"><div className="block-heading"><h3><Sparkles size={16} /> Similar resolved incidents</h3><span>Matched by shared keywords</span></div>{suggestions.map((row) => <article className="similar-card" key={row.incident._id}><strong>{row.incident.title}</strong><span>{row.incident.service} · {Math.round(row.score * 100)}% keyword overlap</span>{row.incident.fix && <p>Fix: {row.incident.fix}</p>}</article>)}</div>}
      {detail.status === 'Resolved' && <button className="button button-secondary report-button" onClick={() => downloadReport(detail)}><Download size={15} />Download postmortem report</button>}
      {error && <div className="form-error" role="alert">{error}</div>}
      {admin && detail.recordType !== 'public' && <button className="delete-button" onClick={deleteIncident}>Delete incident</button>}
    </aside>
  </div>;
}

function downloadReport(item) {
  const timeline = (item.timeline || []).map((event) => `- ${new Date(event.createdAt).toLocaleString()} — ${event.actor}: ${event.message}`).join('\n');
  const report = `# Postmortem: ${item.title}\n\n- Service: ${item.service}\n- Severity: ${item.severity}\n- Reported by: ${item.reportedBy}\n- Opened: ${new Date(item.openedAt).toLocaleString()}\n- Resolved: ${item.resolvedAt ? new Date(item.resolvedAt).toLocaleString() : '—'}\n\n## Summary\n${item.description}\n\n${item.impact ? `## Impact\n${item.impact}\n\n` : ''}${item.rootCause ? `## Root cause\n${item.rootCause}\n\n` : ''}${item.contributingFactors ? `## Contributing factors\n${item.contributingFactors}\n\n` : ''}## Fix and remediation\n${item.fix || 'Not recorded'}\n\n## Investigation timeline\n${timeline}\n${item.sourceUrl ? `\n## Original source\n${item.sourceLabel}: ${item.sourceUrl}\n` : ''}`;
  const url = URL.createObjectURL(new Blob([report], { type: 'text/markdown' }));
  const link = document.createElement('a'); link.href = url; link.download = `postmortem-${String(item._id).slice(-6)}.md`; link.click(); URL.revokeObjectURL(url);
}

function timeAgo(value) {
  if (!value) return 'just now';
  const minutes = Math.floor((Date.now() - new Date(value)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 14) return `${days}d ago`;
  return new Date(value).toLocaleDateString();
}
