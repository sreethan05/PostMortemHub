import { useState } from 'react';
import { ArrowUpRight, Download, ListFilter, Plus } from 'lucide-react';
import { formatElapsed } from '../analytics.js';
import { downloadReport } from './IncidentModals.jsx';

export default function CatalogView({
  title = 'Incidents',
  incidents,
  recordTypeFilter,
  onFilterRecordType,
  onSelectIncident,
  onOpenReport,
  publicOnly = false,
}) {
  const [showFilters, setShowFilters] = useState(false);
  const [searchText, setSearchText] = useState('');

  const filtered = incidents.filter((item) => {
    if (publicOnly && item.recordType !== 'public') return false;
    if (!searchText.trim()) return true;
    const term = searchText.toLowerCase();
    return (
      item.title.toLowerCase().includes(term) ||
      item.service.toLowerCase().includes(term) ||
      item.description.toLowerCase().includes(term)
    );
  });

  return (
    <div className="pm-container">
      <div className="pm-page-head">
        <div>
          <h1>{title}</h1>
        </div>
        <div className="pm-page-head-actions">
          {!publicOnly && (
            <button type="button" className="pm-btn pm-btn-primary pm-btn-sm" onClick={onOpenReport}>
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
          <input
            type="search"
            className="pm-auth-input"
            style={{ width: 260, height: 36, fontSize: 13 }}
            placeholder="Filter by title or service…"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
      )}

      {filtered.length ? (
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
                    <strong>{isPublic ? item.sourceLabel || 'Public postmortem' : item.assignee || 'Unassigned'}</strong>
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
    </div>
  );
}
