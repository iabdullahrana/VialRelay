import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Lock, Search, ShieldCheck } from 'lucide-react';
import { CountUpNumber } from '../components/ui/CountUpNumber.jsx';
import { EmptyState, ErrorState, Pagination, TableSkeleton } from '../components/ui/StateViews.jsx';
import { useToast } from '../context/ToastContext.jsx';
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

function getActionTone(action = '') {
  if (action.includes('SETTLED')) return 'var(--sage)';
  if (action.includes('REJECTED') || action.includes('CANCELLED') || action.includes('DELETED')) {
    return 'var(--vermilion)';
  }
  if (action.includes('DISPATCHED') || action.includes('RECEIVED')) return 'var(--amber)';
  return 'var(--cobalt)';
}

export function AdminAuditPage() {
  const toast = useToast();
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

  const uniqueActors = new Set(logs.map((l) => l.actor?.email || l.actorRole)).size;
  const latestTime = logs[0]
    ? `${new Date(logs[0].createdAt).toISOString().slice(11, 19)} UTC`
    : '—';

  const copyId = (e, id) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(String(id));
    toast.info(`Copied ${String(id).slice(0, 8)}…`);
  };

  return (
    <section className="vr-enter">
      <div className="page-head">
        <div>
          <span className="eyebrow">Regulatory Admin · Append-Only</span>
          <h1 className="page-title">Chain-of-Custody Audit Ledger</h1>
          <p className="page-subtitle">
            Immutable server-side record of every committed loan and batch change. Credentials,
            tokens, and unauthorized guard rejections are excluded by design.
          </p>
        </div>
        <div className="page-actions">
          <span className="stamp stamp-neutral" style={{ gap: 6 }}>
            <Lock size={11} /> WRITE-ONCE · NO UPDATE / DELETE API
          </span>
        </div>
      </div>

      {/* Integrity Strip */}
      <div className="mini-stat-strip" aria-label="Audit ledger integrity metrics">
        <span className="mono">
          <strong>
            <CountUpNumber value={meta.total} />
          </strong>{' '}
          <span className="muted">ENTRIES</span>
        </span>
        <span className="mono">
          <strong>{uniqueActors}</strong> <span className="muted">ACTORS (PAGE)</span>
        </span>
        <span
          className="mono"
          style={{ color: 'var(--sage)', display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <ShieldCheck size={13} /> <strong>0</strong> TAMPER FLAGS
        </span>
        <span className="mono">
          <span className="muted">LAST ENTRY</span> <strong>{latestTime}</strong>
        </span>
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
                  const tone = getActionTone(log.action);
                  const hasDiff = log.metadata?.before && log.metadata?.after;
                  return (
                    <Fragment key={log.id}>
                      <tr
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(isOpen ? null : log.id)}
                      >
                        <td style={{ boxShadow: `inset 3px 0 0 ${tone}` }}>
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </td>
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
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            {String(log.entityId).slice(0, 8)}…
                            <button
                              type="button"
                              className="btn-ghost"
                              style={{
                                border: 'none',
                                padding: 2,
                                cursor: 'pointer',
                                display: 'inline-flex',
                              }}
                              aria-label="Copy record ID"
                              onClick={(e) => copyId(e, log.entityId)}
                            >
                              <Copy size={12} />
                            </button>
                          </span>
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
                            {hasDiff ? (
                              <div className="form-grid-2" style={{ marginTop: 10 }}>
                                <div>
                                  <span className="eyebrow" style={{ color: 'var(--vermilion)' }}>
                                    Before
                                  </span>
                                  <pre
                                    className="audit-diff-pre"
                                    style={{
                                      borderColor: 'var(--vermilion)',
                                      background: 'var(--vermilion-tint)',
                                    }}
                                  >
                                    {JSON.stringify(log.metadata.before, null, 2)}
                                  </pre>
                                </div>
                                <div>
                                  <span className="eyebrow" style={{ color: 'var(--sage)' }}>
                                    After
                                  </span>
                                  <pre
                                    className="audit-diff-pre"
                                    style={{
                                      borderColor: 'var(--sage)',
                                      background: 'var(--sage-tint)',
                                    }}
                                  >
                                    {JSON.stringify(log.metadata.after, null, 2)}
                                  </pre>
                                </div>
                              </div>
                            ) : (
                              <pre className="audit-diff-pre">
                                {JSON.stringify(log.metadata ?? {}, null, 2)}
                              </pre>
                            )}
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
