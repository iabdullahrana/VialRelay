import { ChevronLeft, ChevronRight } from 'lucide-react';
import './ui.css';

export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="skeleton-stack" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-row">
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ eyebrow = 'No records', title, description, action }) {
  return (
    <div className="state-panel">
      <span className="eyebrow">{eyebrow}</span>
      <h3 className="state-title">{title}</h3>
      {description && <p className="state-desc">{description}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Unable to load records.', onRetry }) {
  return (
    <div className="state-panel" role="alert">
      <span className="eyebrow" style={{ color: 'var(--vermilion)' }}>
        Request error
      </span>
      <h3 className="state-title">Could not reach the ledger</h3>
      <p className="state-desc">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-sm" onClick={onRetry} style={{ marginTop: 6 }}>
          Retry request
        </button>
      )}
    </div>
  );
}

export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.total === 0) return null;
  const start = (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.total, meta.page * meta.limit);

  return (
    <div className="pagination-bar">
      <span className="pagination-meta">
        SHOWING {start}–{end} OF {meta.total} RECORDS · PAGE {meta.page} / {meta.totalPages}
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-sm"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
