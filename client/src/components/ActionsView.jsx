import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  LoaderCircle,
  Search,
} from 'lucide-react';
import { request } from '../api.js';

const slug = (value = '') => value.toLowerCase().replaceAll(' ', '-');

function formatDueDate(value) {
  if (!value) return 'No due date';
  return new Date(`${value}T12:00:00.000Z`).toLocaleDateString(undefined, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
}

export default function ActionsView({ token, metrics, revision, onSelectIncident }) {
  const [actions, setActions] = useState([]);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [status, setStatus] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openIncidentId, setOpenIncidentId] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeoutId);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({
      q: debouncedQuery,
      status,
      due: overdueOnly ? 'overdue' : '',
      page: String(page),
      limit: '10',
    });

    setLoading(true);
    setError('');
    request(`/actions?${params}`, { token, signal: controller.signal })
      .then((data) => {
        if (!active) return;
        setActions(data.items || []);
        setTotal(data.total || 0);
        setPages(Math.max(1, data.pages || 1));
      })
      .catch((requestError) => {
        if (active && requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedQuery, overdueOnly, page, retryKey, revision, status, token]);

  const openIncident = async (incidentId) => {
    setOpenIncidentId(incidentId);
    setError('');
    try {
      const data = await request(`/incidents/${incidentId}`, { token });
      onSelectIncident(data.incident);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setOpenIncidentId('');
    }
  };

  const rangeStart = total === 0 ? 0 : (page - 1) * 10 + 1;
  const rangeEnd = Math.min(page * 10, total);
  const activeFilters = Boolean(query || status || overdueOnly);

  return (
    <div className="pm-container">
      <div className="pm-page-head">
        <div>
          <h1>Prevention actions</h1>
          <p>Track the work that reduces the chance of an incident happening again.</p>
        </div>
      </div>

      <section className="pm-metrics-grid pm-action-board-metrics" aria-label="Action summary">
        <article className="pm-metric-card">
          <div>
            <div className="pm-metric-value">{metrics.openActions ?? 0}</div>
            <div className="pm-metric-label">Open actions</div>
          </div>
          <div className="pm-metric-axis">
            <span>Assigned follow-up work</span>
          </div>
        </article>
        <article className="pm-metric-card">
          <div>
            <div className="pm-metric-value">{metrics.overdueActions ?? 0}</div>
            <div className="pm-metric-label">Overdue actions</div>
          </div>
          <div className="pm-metric-axis">
            <span>Past their due date</span>
          </div>
        </article>
      </section>

      <div className="pm-action-board-toolbar">
        <label className="pm-action-board-search">
          <Search size={15} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search actions, owners, incidents, or services…"
            aria-label="Search prevention actions"
          />
        </label>
        <label className="pm-select-wrap">
          <span className="sr-only">Filter action status</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Filter action status"
          >
            <option value="">All statuses</option>
            {['Open', 'In Progress', 'Done'].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={`pm-seg-btn ${overdueOnly ? 'active' : ''}`}
          aria-pressed={overdueOnly}
          onClick={() => {
            setOverdueOnly((current) => !current);
            setPage(1);
          }}
        >
          Overdue only
        </button>
        {activeFilters && (
          <button
            type="button"
            className="pm-btn pm-btn-outline pm-btn-sm"
            onClick={() => {
              setQuery('');
              setDebouncedQuery('');
              setStatus('');
              setOverdueOnly(false);
              setPage(1);
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {error && (
        <div className="pm-alert pm-alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="pm-btn pm-btn-outline pm-btn-sm"
            onClick={() => setRetryKey((current) => current + 1)}
          >
            Retry
          </button>
        </div>
      )}

      <section className="pm-table-card">
        <div className="pm-table-head">
          <div>
            <h2>Corrective action queue</h2>
            <p>Workspace actions linked to their incident reports</p>
          </div>
          <span className="pm-overline">{total} total</span>
        </div>
        <div className="pm-table-scroll">
          <table className="pm-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Incident</th>
                <th>Service</th>
                <th>Owner</th>
                <th>Due date</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Open incident</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 34 }}>
                    <LoaderCircle
                      className="spin"
                      size={17}
                      style={{ verticalAlign: 'middle', marginRight: 7 }}
                    />
                    Loading prevention actions…
                  </td>
                </tr>
              ) : actions.length ? (
                actions.map((action) => {
                  const overdue =
                    action.status !== 'Done' &&
                    action.dueDate < new Date().toISOString().slice(0, 10);
                  return (
                    <tr key={action._id}>
                      <td className="pm-action-board-title">
                        <ClipboardCheck size={15} />
                        <strong>{action.title}</strong>
                      </td>
                      <td>{action.incident.title}</td>
                      <td>{action.incident.service}</td>
                      <td>{action.owner}</td>
                      <td className={overdue ? 'pm-action-due-overdue' : ''}>
                        {formatDueDate(action.dueDate)}
                        {overdue ? ' · Overdue' : ''}
                      </td>
                      <td>
                        <span
                          className={`pm-pill-badge pm-action-status-badge ${slug(action.status)}`}
                        >
                          <i />
                          {action.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="pm-icon-btn"
                          aria-label={`Open incident: ${action.incident.title}`}
                          title="Open incident details"
                          disabled={openIncidentId === action.incident._id}
                          onClick={() => openIncident(action.incident._id)}
                        >
                          {openIncidentId === action.incident._id ? (
                            <LoaderCircle className="spin" size={15} />
                          ) : (
                            <ArrowUpRight size={15} />
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7">
                    <div className="pm-empty">
                      <strong>
                        {activeFilters
                          ? 'No actions match these filters'
                          : 'No prevention actions yet'}
                      </strong>
                      <span>
                        {activeFilters
                          ? 'Clear a filter or search for another owner or incident.'
                          : 'Resolve an incident with its cause and fix, then assign follow-up work.'}
                      </span>
                      {activeFilters && (
                        <button
                          type="button"
                          className="pm-btn pm-btn-secondary"
                          onClick={() => {
                            setQuery('');
                            setDebouncedQuery('');
                            setStatus('');
                            setOverdueOnly(false);
                          }}
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pm-table-foot">
          <span>
            Showing{' '}
            <strong>
              {rangeStart}–{rangeEnd}
            </strong>{' '}
            of <strong>{total}</strong>
          </span>
          <div className="pm-pagination">
            <button
              type="button"
              className="pm-icon-btn"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button
              type="button"
              className="pm-icon-btn"
              disabled={page >= pages || loading}
              onClick={() => setPage((current) => current + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
