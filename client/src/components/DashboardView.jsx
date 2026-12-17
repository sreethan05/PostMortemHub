import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  LoaderCircle,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { timeAgo } from './IncidentModals.jsx';

const slug = (value = '') => value.toLowerCase().replaceAll(' ', '-');

export default function DashboardView({
  incidents,
  total,
  page,
  pages,
  loading,
  error,
  metrics,
  query,
  status,
  severity,
  recordType,
  service,
  services,
  promptText,
  asked,
  searchInputRef,
  onPromptChange,
  onAskHistory,
  onClearSearch,
  onClearAllFilters,
  onStatusChange,
  onSeverityChange,
  onServiceChange,
  onRecordTypeChange,
  onPageChange,
  onRetry,
  onOpenReport,
  onSelectIncident,
}) {
  const rangeStart = total === 0 ? 0 : (page - 1) * 10 + 1;
  const rangeEnd = Math.min(page * 10, total);
  const hasActiveFilters = Boolean(query || status || severity || service || recordType);

  return (
    <div className="pm-container">
      <div className="pm-page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Coordinate response, link code fixes, and learn from recurring causes.</p>
        </div>
        <div className="pm-page-head-actions">
          <button type="button" className="pm-btn pm-btn-primary" onClick={onOpenReport}>
            <Plus size={16} /> Report incident
          </button>
        </div>
      </div>

      {/* Search Card in clean portal style */}
      <section className="pm-quickstart" aria-label="Search incidents">
        <div className="pm-quickstart-top">
          <h2 className="pm-quickstart-title">Search incident history</h2>
          <div className="pm-seg-group" role="group" aria-label="Record source filter">
            {[
              ['', 'All records'],
              ['workspace', 'Workspace'],
              ['public', 'Public reports'],
            ].map(([val, label]) => (
              <button
                key={label}
                type="button"
                className={`pm-seg-btn ${recordType === val ? 'active' : ''}`}
                onClick={() => onRecordTypeChange(val)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <p className="pm-quickstart-desc">
          Search by symptom, service, root cause, or status/severity phrase (e.g. &ldquo;critical network outage&rdquo;).
        </p>

        <form
          className="pm-code-bar"
          onSubmit={(event) => {
            event.preventDefault();
            onAskHistory();
          }}
        >
          <input
            ref={searchInputRef}
            aria-label="Search incident history"
            value={promptText}
            onChange={(event) => onPromptChange(event.target.value)}
            placeholder="Search a service, symptom, or fix…"
          />
          {asked && (
            <button
              type="button"
              className="pm-icon-btn"
              aria-label="Clear active search"
              onClick={onClearSearch}
            >
              <X size={15} />
            </button>
          )}
          <button
            type="submit"
            className="pm-btn pm-btn-primary pm-btn-sm"
            disabled={!promptText.trim()}
            aria-label="Search incident history"
          >
            <ArrowRight size={15} />
          </button>
        </form>
      </section>

      {asked && (
        <div className="pm-alert pm-alert-info">
          <span>
            Showing <strong>{total}</strong> {total === 1 ? 'record' : 'records'} matching &ldquo;{asked}&rdquo;
          </span>
          <button type="button" className="pm-btn pm-btn-outline pm-btn-sm" onClick={onClearSearch}>
            Clear search
          </button>
        </div>
      )}

      {error && (
        <div className="pm-alert pm-alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="pm-btn pm-btn-outline pm-btn-sm" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      {/* Workspace-only metrics from /api/incidents/metrics */}
      <section className="pm-metrics-grid" aria-label="Workspace metrics">
        <article className="pm-metric-card">
          <div>
            <div className="pm-metric-value">{metrics.open ?? 0}</div>
            <div className="pm-metric-label">Open workspace incidents</div>
          </div>
          <div className="pm-metric-axis">
            <span>Critical: {metrics.critical ?? 0}</span>
            <span>Excludes public examples</span>
          </div>
        </article>

        <article className="pm-metric-card">
          <div>
            <div className="pm-metric-value">{metrics.services ?? 0}</div>
            <div className="pm-metric-label">Affected services</div>
          </div>
          <div className="pm-metric-axis">
            <span>Open workspace records</span>
          </div>
        </article>

        <article className="pm-metric-card">
          <div>
            <div className="pm-metric-value">{metrics.avgResolutionHours ?? 0}h</div>
            <div className="pm-metric-label">Avg resolution time</div>
          </div>
          <div className="pm-metric-axis">
            <span>Resolved workspace records</span>
          </div>
        </article>

        <article className="pm-metric-card">
          <div>
            <div className="pm-metric-value">{metrics.repeatRootCauses ?? 0}</div>
            <div className="pm-metric-label">Repeated root causes</div>
          </div>
          <div className="pm-metric-axis pm-metric-axis-stacked">
            <span>{metrics.incidentsWithRepeatRootCause ?? 0} resolved incidents in repeated groups</span>
            <span>Same service and normalized cause text</span>
          </div>
        </article>

        <article className="pm-metric-card">
          <div>
            <div className="pm-metric-value">{metrics.openActions ?? 0}</div>
            <div className="pm-metric-label">Open prevention actions</div>
          </div>
          <div className="pm-metric-axis">
            <span>Overdue: {metrics.overdueActions ?? 0}</span>
            <span>Workspace follow-ups</span>
          </div>
        </article>
      </section>

      {/* Filter Row */}
      <div className="pm-range-row">
        <div className="pm-pill-tabs" role="tablist" aria-label="Filter by status">
          {[
            ['', 'All'],
            ['Open', 'Open'],
            ['Investigating', 'Investigating'],
            ['Mitigated', 'Mitigated'],
            ['Resolved', 'Resolved'],
          ].map(([val, label]) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={status === val}
              className={`pm-pill-tab ${status === val ? 'active' : ''}`}
              onClick={() => onStatusChange(val)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="pm-filter-controls">
          <label className="pm-select-wrap">
            <Filter size={13} />
            <select
              value={severity}
              onChange={(event) => onSeverityChange(event.target.value)}
              aria-label="Filter severity"
            >
              <option value="">Any severity</option>
              {['Critical', 'High', 'Medium', 'Low'].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <ChevronDown size={13} />
          </label>

          <label className="pm-select-wrap">
            <select
              value={service}
              onChange={(event) => onServiceChange(event.target.value)}
              aria-label="Filter service"
            >
              <option value="">All services</option>
              {services.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <ChevronDown size={13} />
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              className="pm-btn pm-btn-outline pm-btn-sm"
              onClick={onClearAllFilters}
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Incident Table */}
      <section id="incidents" className="pm-table-card">
        <div className="pm-table-head">
          <div>
            <h2>Incidents</h2>
            <p>Workspace records and attributed public postmortems</p>
          </div>
          <span className="pm-overline">{total} total</span>
        </div>

        <div className="pm-table-scroll">
          <table className="pm-table">
            <thead>
              <tr>
                <th>Incident</th>
                <th>Service</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Updated</th>
                <th>
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '36px' }}>
                    <LoaderCircle className="spin" size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                    Loading incidents…
                  </td>
                </tr>
              ) : incidents.length ? (
                incidents.map((item) => (
                  <tr
                    key={item._id}
                    className="pm-row"
                    tabIndex={0}
                    onClick={() => onSelectIncident(item)}
                    onKeyDown={(event) => event.key === 'Enter' && onSelectIncident(item)}
                  >
                    <td>
                      <div className="pm-title-cell">
                        <strong>{item.title}</strong>
                        <div className="pm-title-meta">
                          <span>#{String(item._id).slice(-6).toUpperCase()}</span>
                          {item.recordType === 'public' && (
                            <span className="pm-pill-badge warm" style={{ height: 18, fontSize: 10 }}>
                              Public report
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>{item.service}</td>
                    <td>
                      <span className={`pm-pill-badge ${slug(item.severity)}`}>
                        <i />
                        {item.severity}
                      </span>
                    </td>
                    <td>
                      <span className={`pm-pill-badge ${slug(item.status)}`}>
                        <i />
                        {item.status}
                      </span>
                    </td>
                    <td>{item.assignee || 'Unassigned'}</td>
                    <td>
                      {item.recordType === 'public'
                        ? new Date(item.resolvedAt || item.openedAt).toLocaleDateString()
                        : timeAgo(item.updatedAt)}
                    </td>
                    <td>
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">
                    <div className="pm-empty">
                      <strong>No incidents match the current filters</strong>
                      <span>Adjust filters above or report a new workspace incident.</span>
                      <button type="button" className="pm-btn pm-btn-secondary" onClick={onOpenReport}>
                        <Plus size={15} /> Report incident
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pm-table-foot">
          <span>
            Showing <strong>{rangeStart}&ndash;{rangeEnd}</strong> of <strong>{total}</strong>
          </span>
          <div className="pm-pagination">
            <button
              type="button"
              className="pm-icon-btn"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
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
              disabled={page >= pages}
              onClick={() => onPageChange(page + 1)}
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
