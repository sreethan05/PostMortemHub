import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  Download,
  Github,
  ClipboardCheck,
  LoaderCircle,
  Plus,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { request } from '../api.js';
import { formatElapsed } from '../analytics.js';
import { buildPostmortemReport } from '../postmortemReport.js';

const slug = (value = '') => value.toLowerCase().replaceAll(' ', '-');

function defaultActionDueDate() {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatActionDueDate(value) {
  if (!value) return 'No due date';
  return new Date(`${value}T12:00:00.000Z`).toLocaleDateString(undefined, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
}

export function IncidentModal({ token, services, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    service: services[0] || 'API Gateway',
    severity: 'High',
    codeLinkUrl: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [draftSuggestions, setDraftSuggestions] = useState([]);
  const [draftSimilarLoading, setDraftSimilarLoading] = useState(false);
  const [draftSimilarError, setDraftSimilarError] = useState('');

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  useEffect(() => {
    if (form.title.trim().length < 5 || form.description.trim().length < 15) {
      setDraftSuggestions([]);
      setDraftSimilarLoading(false);
      setDraftSimilarError('');
      return undefined;
    }

    let active = true;
    const controller = new AbortController();
    setDraftSuggestions([]);
    setDraftSimilarError('');
    const timeoutId = window.setTimeout(async () => {
      setDraftSimilarLoading(true);
      setDraftSimilarError('');
      try {
        const data = await request('/incidents/similar', {
          token,
          method: 'POST',
          signal: controller.signal,
          body: JSON.stringify({
            title: form.title,
            description: form.description,
            service: form.service,
          }),
        });
        if (active) setDraftSuggestions(data.suggestions || []);
      } catch (requestError) {
        if (active && requestError.name !== 'AbortError') {
          setDraftSuggestions([]);
          setDraftSimilarError(
            'Incident history could not be checked. You can still submit the report.',
          );
        }
      } finally {
        if (active) setDraftSimilarLoading(false);
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [form.description, form.service, form.title, token]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await request('/incidents', {
        token,
        method: 'POST',
        body: JSON.stringify(form),
      });
      await onCreated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="pm-overlay"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <form className="pm-dialog" onSubmit={submit}>
        <div className="pm-dialog-head">
          <div>
            <span className="pm-overline">New Incident</span>
            <h2>Report an incident</h2>
            <p>Share what happened. Your team can assign owners and add timeline updates later.</p>
          </div>
          <button type="button" className="pm-icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>

        <label className="pm-field">
          Incident title
          <input
            name="title"
            value={form.title}
            onChange={update}
            minLength="5"
            maxLength="140"
            placeholder="e.g. Checkout requests are timing out"
            required
          />
        </label>

        <label className="pm-field">
          Description
          <textarea
            name="description"
            value={form.description}
            onChange={update}
            minLength="15"
            maxLength="5000"
            rows="4"
            placeholder="Describe the impact, symptoms, and when it started."
            required
          />
        </label>

        {form.title.trim().length >= 5 && form.description.trim().length >= 15 && (
          <section className="pm-draft-matches" aria-label="Similar resolved incidents">
            <div className="pm-draft-matches-head">
              <h3>
                <Sparkles size={15} /> Check incident history
              </h3>
              {draftSimilarLoading && <span>Searching resolved records…</span>}
            </div>
            {draftSimilarError && (
              <p className="pm-draft-match-note" role="status">
                {draftSimilarError}
              </p>
            )}
            {!draftSimilarLoading && !draftSimilarError && draftSuggestions.length === 0 && (
              <p className="pm-draft-match-note">No closely related resolved incidents found.</p>
            )}
            {draftSuggestions.map((row) => (
              <article className="pm-draft-match-card" key={row.incident._id}>
                <div className="pm-draft-match-title">
                  <strong>{row.incident.title}</strong>
                  <span>
                    {row.incident.service} · {Math.round(row.score * 100)}% keyword match
                  </span>
                </div>
                {row.reasons?.length > 0 && (
                  <ul className="pm-similar-reasons" aria-label="Why this incident matched">
                    {row.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                )}
                {row.incident.rootCause && (
                  <p>
                    <b>Recorded cause:</b> {row.incident.rootCause}
                  </p>
                )}
                {row.incident.fix && (
                  <p>
                    <b>Recorded fix:</b> {row.incident.fix}
                  </p>
                )}
                {row.incident.sourceUrl && (
                  <a href={row.incident.sourceUrl} target="_blank" rel="noreferrer">
                    Read cited source <ArrowUpRight size={13} />
                  </a>
                )}
              </article>
            ))}
          </section>
        )}

        <label className="pm-field">
          GitHub issue or pull request <span className="pm-field-optional">Optional</span>
          <input
            name="codeLinkUrl"
            type="url"
            maxLength="300"
            value={form.codeLinkUrl}
            onChange={update}
            placeholder="https://github.com/team/repo/issues/42"
          />
          <small className="pm-field-hint">Link the code work connected to this incident.</small>
        </label>

        <div className="pm-field-grid">
          <label className="pm-field">
            Service
            <select name="service" value={form.service} onChange={update}>
              {[
                ...new Set([
                  ...services,
                  'API Gateway',
                  'Billing Engine',
                  'Job Scheduler',
                  'Other',
                ]),
              ].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="pm-field">
            Severity
            <select name="severity" value={form.severity} onChange={update}>
              {['Critical', 'High', 'Medium', 'Low'].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <div className="pm-alert pm-alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <div className="pm-dialog-actions">
          <button type="button" className="pm-btn pm-btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="pm-btn pm-btn-primary" disabled={busy}>
            {busy && <LoaderCircle className="spin" size={15} />}
            Create incident
          </button>
        </div>
      </form>
    </div>
  );
}

export function DetailDrawer({ item, token, admin, onClose, onChanged, onDeleted }) {
  const [detail, setDetail] = useState(item);
  const [note, setNote] = useState('');
  const [cause, setCause] = useState(item.rootCause || '');
  const [fix, setFix] = useState(item.fix || '');
  const [assignee, setAssignee] = useState(item.assignee || '');
  const [codeLinkUrl, setCodeLinkUrl] = useState(item.codeLinkUrl || '');
  const [actionForm, setActionForm] = useState({
    title: '',
    owner: '',
    dueDate: defaultActionDueDate(),
  });
  const [suggestions, setSuggestions] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(null);

  useEffect(() => {
    setDetail(item);
    setCause(item.rootCause || '');
    setFix(item.fix || '');
    setAssignee(item.assignee || '');
    setCodeLinkUrl(item.codeLinkUrl || '');
    setActionForm({ title: '', owner: '', dueDate: defaultActionDueDate() });
    setError('');
    setCopyFeedback(null);
    setSimilarLoading(true);
    let active = true;
    request(`/incidents/${item._id}/similar`, { token })
      .then((data) => {
        if (active) setSuggestions(data.suggestions || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setSimilarLoading(false);
      });
    return () => {
      active = false;
    };
  }, [item, token]);

  useEffect(() => {
    if (!copyFeedback) return undefined;
    const timeoutId = window.setTimeout(() => setCopyFeedback(null), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [copyFeedback]);

  const copyIncidentId = async () => {
    try {
      await navigator.clipboard.writeText(String(detail._id));
      setCopyFeedback({ type: 'success', message: 'Full incident ID copied.' });
    } catch {
      setCopyFeedback({ type: 'error', message: 'Unable to copy incident ID.' });
    }
  };

  const patch = async (body) => {
    setBusy(true);
    setError('');
    try {
      const data = await request(`/incidents/${item._id}`, {
        token,
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setDetail(data.incident);
      await onChanged();
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveAction = async (body, actionId) => {
    setBusy(true);
    setError('');
    try {
      const path = actionId
        ? `/incidents/${item._id}/actions/${actionId}`
        : `/incidents/${item._id}/actions`;
      const data = await request(path, {
        token,
        method: actionId ? 'PATCH' : 'POST',
        body: JSON.stringify(body),
      });
      setDetail(data.incident);
      if (!actionId) setActionForm({ title: '', owner: '', dueDate: defaultActionDueDate() });
      await onChanged();
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const deleteIncident = async () => {
    if (!window.confirm('Delete this incident permanently?')) return;
    try {
      await request(`/incidents/${item._id}`, { token, method: 'DELETE' });
      await onDeleted();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const setStatus = (next) =>
    next === 'Resolved' ? patch({ status: next, rootCause: cause, fix }) : patch({ status: next });

  return (
    <div
      className="pm-overlay pm-overlay-drawer"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <aside className="pm-drawer" aria-label={`Incident details: ${detail.title}`}>
        <div className="pm-dialog-head">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="pm-overline">
                Incident &middot; #{String(item._id).slice(-6).toUpperCase()}
              </span>
              <button
                type="button"
                className="pm-icon-btn"
                style={{ width: 24, height: 24, padding: 4, flexShrink: 0 }}
                onClick={copyIncidentId}
                aria-label="Copy full incident ID"
                title="Copy full incident ID"
              >
                <Copy size={14} />
              </button>
            </div>
            <h2>{detail.title}</h2>
          </div>
          <button
            type="button"
            className="pm-icon-btn"
            onClick={onClose}
            aria-label="Close details"
          >
            <X size={18} />
          </button>
        </div>

        {copyFeedback && (
          <div
            className={`pm-alert ${copyFeedback.type === 'success' ? 'pm-alert-info' : 'pm-alert-error'}`}
            role={copyFeedback.type === 'success' ? 'status' : 'alert'}
            style={{ marginBottom: 10, padding: '7px 10px', fontSize: 12 }}
          >
            <span>{copyFeedback.message}</span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <span className={`pm-pill-badge ${slug(detail.severity)}`}>
            <i />
            {detail.severity}
          </span>
          <span className={`pm-pill-badge ${slug(detail.status)}`}>
            <i />
            {detail.status}
          </span>
          <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{detail.service}</span>
        </div>

        <p
          style={{
            fontSize: 13.5,
            lineHeight: 1.6,
            color: 'var(--ink-secondary)',
            margin: '0 0 12px',
          }}
        >
          {detail.description}
        </p>

        {detail.recordType === 'public' && detail.sourceUrl && (
          <a
            className="pm-btn pm-btn-outline pm-btn-sm"
            style={{ marginBottom: 10 }}
            href={detail.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            {detail.sourceLabel} &middot; Open original postmortem <ArrowUpRight size={14} />
          </a>
        )}

        {detail.recordType === 'public' && (
          <div className="pm-alert pm-alert-info" style={{ marginBottom: 12, fontSize: 12 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Shield size={14} /> Public reference record &middot; read-only source example
            </span>
          </div>
        )}

        <div className="pm-analytics-box">
          <div className="pm-drawer-block-head" style={{ marginBottom: 0 }}>
            <h3>Incident analytics</h3>
            <span>From recorded data</span>
          </div>
          <div className="pm-analytics-grid">
            <div className="pm-analytics-cell">
              <strong>{formatElapsed(detail.openedAt, detail.resolvedAt)}</strong>
              <span>{detail.status === 'Resolved' ? 'Resolution time' : 'Time open'}</span>
            </div>
            <div className="pm-analytics-cell">
              <strong>{detail.timeline?.length || 0}</strong>
              <span>Timeline entries</span>
            </div>
            <div className="pm-analytics-cell">
              <strong>{similarLoading ? '…' : suggestions.length}</strong>
              <span>Related matches</span>
            </div>
          </div>
        </div>

        {detail.recordType === 'public' ? (
          <div className="pm-drawer-block">
            <div className="pm-drawer-block-head">
              <h3>Source report details</h3>
              <span>Summary &middot; see original for full report</span>
            </div>
            <div
              style={{
                display: 'grid',
                gap: 12,
                fontSize: 13,
                color: 'var(--ink-secondary)',
                lineHeight: 1.55,
              }}
            >
              <div>
                <strong style={{ display: 'block', color: 'var(--ink)', marginBottom: 3 }}>
                  Customer impact
                </strong>
                <span>{detail.impact || detail.description}</span>
              </div>
              <div>
                <strong style={{ display: 'block', color: 'var(--ink)', marginBottom: 3 }}>
                  Root cause
                </strong>
                <span>{detail.rootCause}</span>
              </div>
              {detail.contributingFactors && (
                <div>
                  <strong style={{ display: 'block', color: 'var(--ink)', marginBottom: 3 }}>
                    Contributing factors
                  </strong>
                  <span>{detail.contributingFactors}</span>
                </div>
              )}
              <div>
                <strong style={{ display: 'block', color: 'var(--ink)', marginBottom: 3 }}>
                  Recovery and follow-up
                </strong>
                <span>{detail.fix}</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="pm-drawer-block">
              <div className="pm-drawer-block-head">
                <h3>Owner</h3>
                <span>Keep responsibility clear</span>
              </div>
              <div className="pm-inline-row">
                <input
                  className="pm-auth-input"
                  style={{ height: 38 }}
                  maxLength="100"
                  value={assignee}
                  onChange={(event) => setAssignee(event.target.value)}
                  placeholder="Name or leave unassigned"
                  aria-label="Incident owner"
                />
                <button
                  type="button"
                  className="pm-btn pm-btn-outline"
                  disabled={busy}
                  onClick={() => patch({ assignee })}
                >
                  Save
                </button>
              </div>
            </div>

            <div className="pm-drawer-block">
              <div className="pm-drawer-block-head">
                <h3>Code work</h3>
                <span>Connect the incident to its fix</span>
              </div>
              {detail.codeLinkUrl && (
                <a
                  className="pm-btn pm-btn-outline pm-btn-sm pm-code-link"
                  href={detail.codeLinkUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Github size={14} /> Open GitHub issue or pull request <ArrowUpRight size={13} />
                </a>
              )}
              <div className="pm-inline-row">
                <input
                  className="pm-auth-input"
                  type="url"
                  maxLength="300"
                  style={{ height: 38 }}
                  value={codeLinkUrl}
                  onChange={(event) => setCodeLinkUrl(event.target.value)}
                  placeholder="https://github.com/team/repo/pull/108"
                  aria-label="GitHub issue or pull request URL"
                />
                <button
                  type="button"
                  className="pm-btn pm-btn-outline"
                  disabled={busy}
                  onClick={() => patch({ codeLinkUrl })}
                >
                  Save link
                </button>
              </div>
            </div>

            <div className="pm-drawer-block">
              <div className="pm-drawer-block-head">
                <h3>Status</h3>
                <span>Update response stage</span>
              </div>
              <div className="pm-status-pills">
                {['Open', 'Investigating', 'Mitigated', 'Resolved'].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`pm-status-pill ${detail.status === value ? 'active' : ''}`}
                    onClick={() => setStatus(value)}
                    disabled={busy}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="pm-drawer-block">
              <div className="pm-drawer-block-head">
                <h3>Resolution</h3>
                <span>Cause and fix are required to resolve</span>
              </div>
              <label className="pm-field">
                Root cause
                <textarea
                  rows="3"
                  maxLength="5000"
                  value={cause}
                  onChange={(event) => setCause(event.target.value)}
                  placeholder="What led to the incident?"
                />
              </label>
              <label className="pm-field">
                Fix and remediation
                <textarea
                  rows="3"
                  maxLength="5000"
                  value={fix}
                  onChange={(event) => setFix(event.target.value)}
                  placeholder="What restored service or prevents a repeat?"
                />
              </label>
              <button
                type="button"
                className="pm-btn pm-btn-outline pm-btn-sm"
                disabled={busy}
                onClick={() => patch({ rootCause: cause, fix })}
              >
                Save resolution notes
              </button>
            </div>
          </>
        )}

        {detail.recordType !== 'public' && (
          <section className="pm-drawer-block" aria-label="Corrective actions">
            <div className="pm-drawer-block-head">
              <h3>
                <ClipboardCheck size={15} /> Prevention actions
              </h3>
              <span>
                {
                  (detail.correctiveActions || []).filter((action) => action.status !== 'Done')
                    .length
                }{' '}
                open
              </span>
            </div>
            <p className="pm-action-intro">
              Turn the incident’s cause and fix into assigned work that prevents a repeat.
            </p>

            {(detail.correctiveActions || []).length > 0 ? (
              <div className="pm-action-list">
                {detail.correctiveActions.map((action) => {
                  const overdue =
                    action.status !== 'Done' &&
                    action.dueDate < new Date().toISOString().slice(0, 10);
                  return (
                    <article className="pm-action-card" key={action._id}>
                      <div className="pm-action-card-copy">
                        <strong>{action.title}</strong>
                        <span>
                          Owner: {action.owner} · Due {formatActionDueDate(action.dueDate)}
                        </span>
                        {overdue && <span className="pm-action-overdue">Overdue</span>}
                      </div>
                      <label className="sr-only" htmlFor={`action-status-${action._id}`}>
                        Status for {action.title}
                      </label>
                      <select
                        id={`action-status-${action._id}`}
                        className="pm-auth-input pm-action-status"
                        value={action.status}
                        disabled={busy}
                        onChange={(event) => saveAction({ status: event.target.value }, action._id)}
                      >
                        {['Open', 'In Progress', 'Done'].map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </article>
                  );
                })}
              </div>
            ) : detail.status !== 'Resolved' ? (
              <div className="pm-action-empty">
                Resolve this incident with a root cause and fix to create prevention work.
              </div>
            ) : (
              <div className="pm-action-empty">No prevention actions recorded yet.</div>
            )}

            {detail.status === 'Resolved' && (
              <form
                className="pm-action-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  await saveAction(actionForm);
                }}
              >
                <label className="pm-field">
                  Action
                  <input
                    className="pm-auth-input"
                    value={actionForm.title}
                    onChange={(event) =>
                      setActionForm({ ...actionForm, title: event.target.value })
                    }
                    maxLength="140"
                    minLength="5"
                    required
                    placeholder="What should the team change or automate?"
                  />
                </label>
                <div className="pm-field-grid">
                  <label className="pm-field">
                    Owner
                    <input
                      className="pm-auth-input"
                      value={actionForm.owner}
                      onChange={(event) =>
                        setActionForm({ ...actionForm, owner: event.target.value })
                      }
                      maxLength="100"
                      required
                      placeholder="Name"
                    />
                  </label>
                  <label className="pm-field">
                    Due date
                    <input
                      className="pm-auth-input"
                      type="date"
                      value={actionForm.dueDate}
                      onChange={(event) =>
                        setActionForm({ ...actionForm, dueDate: event.target.value })
                      }
                      required
                    />
                  </label>
                </div>
                <button type="submit" className="pm-btn pm-btn-outline pm-btn-sm" disabled={busy}>
                  {busy ? <LoaderCircle className="spin" size={14} /> : <Plus size={14} />}
                  Add prevention action
                </button>
              </form>
            )}
          </section>
        )}

        <div className="pm-drawer-block">
          <div className="pm-drawer-block-head">
            <h3>Investigation timeline</h3>
            <span>Attributed &amp; timestamped</span>
          </div>
          <div className="pm-timeline">
            {[...(detail.timeline || [])].reverse().map((event, idx) => (
              <div className="pm-timeline-item" key={event._id || idx}>
                <strong>{event.message}</strong>
                <span>
                  {event.actor} &middot; {new Date(event.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
          {detail.recordType !== 'public' && (
            <div className="pm-inline-row" style={{ marginTop: 10 }}>
              <textarea
                className="pm-auth-input"
                style={{ height: 'auto', padding: '10px 12px' }}
                maxLength="1200"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows="2"
                placeholder="Add an investigation update…"
                aria-label="Investigation update"
              />
              <button
                type="button"
                className="pm-btn pm-btn-primary"
                disabled={!note.trim() || busy}
                onClick={async () => {
                  if (await patch({ note })) setNote('');
                }}
              >
                Add update
              </button>
            </div>
          )}
        </div>

        {suggestions.length > 0 && (
          <div className="pm-drawer-block">
            <div className="pm-drawer-block-head">
              <h3>
                <Sparkles size={15} /> Similar resolved incidents
              </h3>
              <span>Shared keywords</span>
            </div>
            {suggestions.map((row) => (
              <article className="pm-similar-card" key={row.incident._id}>
                <strong>{row.incident.title}</strong>
                <span>
                  {row.incident.service} &middot; {Math.round(row.score * 100)}% match score
                </span>
                {row.reasons?.length > 0 && (
                  <ul className="pm-similar-reasons" aria-label="Why this incident matched">
                    {row.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                )}
                {row.incident.fix && (
                  <p>
                    <b>Recorded fix:</b> {row.incident.fix}
                  </p>
                )}
                {row.incident.sourceUrl && (
                  <a href={row.incident.sourceUrl} target="_blank" rel="noreferrer">
                    Read sourced postmortem <ArrowUpRight size={13} />
                  </a>
                )}
              </article>
            ))}
          </div>
        )}

        {error && (
          <div className="pm-alert pm-alert-error" role="alert" style={{ marginTop: 12 }}>
            <span>{error}</span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            paddingTop: 14,
          }}
        >
          {detail.status === 'Resolved' && (
            <button
              type="button"
              className="pm-btn pm-btn-secondary"
              onClick={() => downloadReport(detail)}
            >
              <Download size={14} /> Download postmortem report
            </button>
          )}
          {admin && detail.recordType !== 'public' && (
            <button
              type="button"
              className="pm-btn pm-btn-outline"
              style={{ color: 'var(--danger)', borderColor: 'var(--danger-border)' }}
              onClick={deleteIncident}
            >
              Delete incident
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}

export function downloadReport(item) {
  const report = buildPostmortemReport(item);
  const url = URL.createObjectURL(new Blob([report], { type: 'text/markdown' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `postmortem-${String(item._id).slice(-6)}.md`;
  link.click();
  URL.revokeObjectURL(url);
}

export function timeAgo(value) {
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
