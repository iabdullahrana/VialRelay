import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { EmptyState, ErrorState, Pagination, TableSkeleton } from '../components/ui/StateViews.jsx';
import { usePaginatedQuery } from '../hooks/usePaginatedQuery.js';
import './workflow.css';

const ACTION_OPTIONS = [
  '',
  'LOAN_REQUESTED',
  'LOAN_ACCEPTED',
  'LOAN_REJECTED',
  'LOAN_DISPATCHED',
  'LOAN_RECEIVED',
  'LOAN_CANCELLED',
  'LOAN_SETTLED',
  'BATCH_CREATED',
  'BATCH_UPDATED',
  'BATCH_DELETED',
];

export function AdminAuditPage() {
  const [expandedId, setExpandedId] = useState(null);
  const {
    items: logs,
    meta,
    isLoading,
    error,
    setPage,
    filters,
    updateFilter,
    resetFilters,
    refetch,
  } = usePaginatedQuery('/audit-logs', { actor: '', action: '', entityType: '' }, 20);

  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">Regulatory Admin · Append-Only</span>
          <h1 className="page-title">Chain-of-Custody Audit Ledger</h1>
          <p className="page-subtitle">
            Immutable server-side record of every committed loan and batch change. Credentials,
            tokens, and unauthorized guard rejections are excluded by design.
          </p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-search">
          <Search size={15} className="filter-search-icon" />
          <input
            className="input"
            aria-label="Filter by actor"
            placeholder="Filter by actor email or name…"
            value={filters.actor}
            onChange={(e) => updateFilter('actor', e.target.value)}
          />
        </div>

        <select
          className="select"
          aria-label="Filter by action"
          style={{ width: 'auto', minWidth: 190 }}
          value={filters.action}
          onChange={(e) => updateFilter('action', e.target.value)}
        >
          {ACTION_OPTIONS.map((act) => (
            <option key={act || 'ALL'} value={act}>
              {act || 'All actions'}
            </option>
          ))}
        </select>

        <select
          className="select"
          aria-label="Filter by entity type"
          style={{ width: 'auto', minWidth: 160 }}
          value={filters.entityType}
          onChange={(e) => updateFilter('entityType', e.target.value)}
        >
          <option value="">All entities</option>
          <option value="EmergencyLoan">EmergencyLoan</option>
          <option value="BiologicBatch">BiologicBatch</option>
        </select>

        {(filters.actor || filters.action || filters.entityType) && (
          <button type="button" className="btn btn-sm" onClick={resetFilters}>
            Reset
          </button>
        )}
      </div>

      {isLoading ? (
        <TableSkeleton rows={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : logs.length === 0 ? (
        <EmptyState
          eyebrow="No audit records"
          title="No custody entries match these filters"
          description="Try clearing your actor or action filter."
        />
      ) : (
        <>
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }} />
                  <th>Timestamp (UTC)</th>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Entity</th>
                  <th>Record ID</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const isOpen = expandedId === log.id;
                  return (
                    <Fragment key={log.id}>
                      <tr
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(isOpen ? null : log.id)}
                      >
                        <td>{isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                        <td className="mono" style={{ fontSize: 11.5 }}>
                          {new Date(log.createdAt).toISOString().replace('T', ' ').slice(0, 19)}
                        </td>
                        <td className="mono" style={{ fontWeight: 500 }}>
                          {log.action}
                        </td>
                        <td>
                          <div>{log.actor?.fullName || 'System'}</div>
                          <div className="eyebrow" style={{ marginTop: 2 }}>
                            {log.actorRole}
                          </div>
                        </td>
                        <td className="mono">{log.entityType}</td>
                        <td className="mono muted" style={{ fontSize: 11.5 }}>
                          {String(log.entityId).slice(0, 8)}…
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ background: 'var(--paper-elevated)', padding: 16 }}
                          >
                            <div className="eyebrow">
                              Sanitized Metadata &amp; Before/After Diff · IP {log.ip || 'N/A'}
                            </div>
                            <pre className="audit-diff-pre">
                              {JSON.stringify(log.metadata ?? {}, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </section>
  );
}
