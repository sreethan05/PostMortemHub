import { useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  ListFilter,
  Plus,
  X,
} from 'lucide-react';
import { formatElapsed } from '../analytics.js';
import { downloadReport } from './IncidentModals.jsx';

export default function CatalogView({
  title = 'Incidents',
  incidents,
  query,
  onQueryChange,
  page,
  pages,
  total,
  loading,
  error,
  onPageChange,
  recordTypeFilter,
  onFilterRecordType,
  onSelectIncident,
  onOpenReport,
  publicOnly = false,
}) {
  const [showFilters, setShowFilters] = useState(false);

  const filtered = incidents.filter((item) => {
    if (publicOnly && item.recordType !== 'public') return false;
    return !recordTypeFilter || item.recordType === recordTypeFilter;
  });
  const rangeStart = total === 0 ? 0 : (page - 1) * 10 + 1;
  const rangeEnd = Math.min(page * 10, total);

  return (
    <div className="pm-container">
      <div className="pm-page-head">
        <div>
          <h1>{title}</h1>
        </div>
        <div className="pm-page-head-actions">
          {!publicOnly && (
            <button
              type="button"
              className="pm-btn pm-btn-primary pm-btn-sm"
              onClick={onOpenReport}
            >
              <Plus size={15} /> Report incident
            </button>
          )}
          <button
            type="button"
            className="pm-icon-btn"
            aria-label="Toggle filters"
            onClick={() => setShowFilters((prev) => !prev)}
            title="Filter records"
          >
            <ListFilter size={18} />
          </button>
        </div>
      </div>

      {showFilters && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 18,
          }}
        >
          {!publicOnly && (
            <div className="pm-pill-tabs">
              {[
                ['', 'All'],
                ['workspace', 'Workspace'],
                ['public', 'Public reports'],
              ].map(([val, label]) => (
                <button
                  key={label}
                  type="button"
                  className={`pm-pill-tab ${recordTypeFilter === val ? 'active' : ''}`}
                  onClick={() => onFilterRecordType(val)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div style={{ position: 'relative', width: 260 }}>
            <input
              type="search"
              className="pm-auth-input"
              style={{
                width: '100%',
                height: 36,
                fontSize: 13,
                paddingRight: query ? 34 : undefined,
              }}
              placeholder="Search all incidents…"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              aria-label="Search all incidents"
            />
            {query && (
              <button
                type="button"
                className="pm-icon-btn"
                style={{
                  position: 'absolute',
                  right: 4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 28,
                  height: 28,
                }}
                onClick={() => onQueryChange('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="pm-alert pm-alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="pm-table-card">
          <div className="pm-empty">
            <strong>Loading incidents…</strong>
          </div>
        </div>
      ) : filtered.length ? (
        <div className="pm-catalog-grid">
          {filtered.map((item) => {
            const elapsed = formatElapsed(item.openedAt, item.resolvedAt);
            const isPublic = item.recordType === 'public';
            return (
              <article key={item._id} className="pm-catalog-card">
                <div className="pm-catalog-head">
                  <div>
                    <h3>{item.title}</h3>
                    <div className="pm-catalog-sub">
                      {item.service} &middot; {item.severity} &middot; {item.status}
                    </div>
                  </div>
                  {isPublic ? (
                    <span className="pm-pill-badge warm">Public</span>
                  ) : item.severity === 'Critical' ? (
                    <span className="pm-pill-badge critical">Critical</span>
                  ) : null}
                </div>

                <p className="pm-catalog-desc">{item.description}</p>

                <div className="pm-catalog-actions">
                  <button
                    type="button"
                    className="pm-btn pm-btn-secondary pm-btn-sm"
                    onClick={() => onSelectIncident(item)}
                  >
                    Open details
                  </button>
                  {item.status === 'Resolved' && (
                    <button
                      type="button"
                      className="pm-btn pm-btn-secondary pm-btn-sm"
                      onClick={() => downloadReport(item)}
                    >
                      <Download size={13} /> Export .md
                    </button>
                  )}
                  {isPublic && item.sourceUrl && (
                    <a
                      className="pm-btn pm-btn-secondary pm-btn-sm"
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Original source <ArrowUpRight size={13} />
                    </a>
                  )}
                </div>

                <div className="pm-spec-rows">
                  <div className="pm-spec-row">
                    <span>{item.status === 'Resolved' ? 'Resolution time' : 'Time open'}</span>
                    <strong>{elapsed}</strong>
                  </div>
                  <div className="pm-spec-row">
                    <span>Timeline entries</span>
                    <strong>{item.timeline?.length || 0}</strong>
                  </div>
                  <div className="pm-spec-row">
                    <span>{isPublic ? 'Source' : 'Assignee'}</span>
                    <strong>
                      {isPublic
                        ? item.sourceLabel || 'Public postmortem'
                        : item.assignee || 'Unassigned'}
                    </strong>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="pm-table-card">
          <div className="pm-empty">
            <strong>No reports in this view</strong>
            <span>Adjust filters or report a new workspace incident.</span>
            {!publicOnly && (
              <button type="button" className="pm-btn pm-btn-primary" onClick={onOpenReport}>
                <Plus size={15} /> Report incident
              </button>
            )}
          </div>
        </div>
      )}

      <div className="pm-table-foot pm-catalog-foot">
        <span>
          Showing{' '}
          <strong>
            {rangeStart}&ndash;{rangeEnd}
          </strong>{' '}
          of <strong>{total}</strong>
        </span>
        <div className="pm-pagination">
          <button
            type="button"
            className="pm-icon-btn"
            disabled={page <= 1 || loading}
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
            disabled={page >= pages || loading}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
