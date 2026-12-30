import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Columns3, List, Radar } from 'lucide-react';
import { EmptyState, ErrorState, Pagination, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { usePaginatedQuery } from '../hooks/usePaginatedQuery.js';
import './workflow.css';

const KANBAN_COLS = ['REQUESTED', 'ACCEPTED', 'IN_TRANSIT', 'OUTSTANDING', 'SETTLED'];
const STAGE_INDEX = {
  REQUESTED: 0,
  ACCEPTED: 1,
  IN_TRANSIT: 2,
  OUTSTANDING: 3,
  SETTLED: 4,
};

export function LoansPage() {
  const [view, setView] = useState('kanban');
  const {
    items: loans,
    meta,
    isLoading,
    error,
    setPage,
    filters,
    updateFilter,
    refetch,
  } = usePaginatedQuery('/loans', { direction: 'all', status: '' }, 50);

  const settledCount = loans.filter((l) => l.status === 'SETTLED').length;
  const activeCount = loans.length - settledCount;

  return (
    <section className="vr-enter">
      <div className="page-head">
        <div>
          <span className="eyebrow">Workflow · Custody &amp; Settlement</span>
          <h1 className="page-title">Emergency Loans &amp; IOUs</h1>
          <p className="page-subtitle">
            Track lot-matched biologic borrowing from initial ER request through cold-chain transit
            and fresher-lot replacement settlement.
          </p>
        </div>
        <div className="page-actions">
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`btn btn-sm ${view === 'kanban' ? 'btn-primary' : ''}`}
              onClick={() => setView('kanban')}
            >
              <Columns3 size={14} /> Kanban
            </button>
            <button
              type="button"
              className={`btn btn-sm ${view === 'table' ? 'btn-primary' : ''}`}
              onClick={() => setView('table')}
            >
              <List size={14} /> Ledger
            </button>
          </div>
          <Link to="/network" className="btn btn-primary btn-sm">
            <Radar size={14} /> New Loan Request
          </Link>
        </div>
      </div>

      <div
        className="filter-chips"
        role="group"
        aria-label="Loan direction filters"
        style={{ justifyContent: 'space-between', alignItems: 'center' }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { label: 'All Loans', value: 'all' },
            { label: 'Incoming (We Lend)', value: 'incoming' },
            { label: 'Outgoing (We Borrow)', value: 'outgoing' },
          ].map((chip) => (
            <button
              key={chip.value}
              type="button"
              className={`chip ${filters.direction === chip.value ? 'active' : ''}`}
              onClick={() => updateFilter('direction', chip.value)}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <span className="eyebrow">
          {activeCount} Active · {settledCount} Settled
        </span>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : loans.length === 0 ? (
        <EmptyState
          eyebrow="No loans"
          title="No emergency loans match this view"
          description="Use Regional Biologic Search to issue an emergency borrowing request."
          action={
            <Link to="/network" className="btn btn-primary btn-sm">
              Launch Network Search
            </Link>
          }
        />
      ) : view === 'kanban' ? (
        <div className="kanban-board">
          {KANBAN_COLS.map((colStatus) => {
            const colLoans = loans.filter((l) => l.status === colStatus);
            return (
              <div key={colStatus} className="kanban-col">
                <div className="kanban-col-head">
                  <span className="eyebrow">{colStatus.replace('_', ' ')}</span>
                  <span className="mono muted" style={{ fontSize: 11 }}>
                    {colLoans.length}
                  </span>
                </div>
                {colLoans.length === 0 ? (
                  <div
                    className="eyebrow"
                    style={{
                      padding: '18px 8px',
                      textAlign: 'center',
                      border: '1px dashed var(--hairline-strong)',
                      opacity: 0.65,
                    }}
                  >
                    — Empty —
                  </div>
                ) : (
                  colLoans.map((loan) => {
                    const step = STAGE_INDEX[loan.status] ?? 0;
                    const urgencyCls =
                      loan.urgency === 'CRITICAL'
                        ? 'urgency-critical'
                        : loan.urgency === 'HIGH'
                          ? 'urgency-high'
                          : 'urgency-routine';
                    return (
                      <Link
                        key={loan.id}
                        to={`/loans/${loan.id}`}
                        className={`kanban-card ${urgencyCls}`}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                          <span className="mono" style={{ fontSize: 11.5, fontWeight: 500 }}>
                            {loan.refCode}
                          </span>
                          <StatusStamp status={loan.displayStatus} />
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 500, lineHeight: 1.3 }}>
                          {loan.sourceBatch?.drug?.genericName || 'Biologic'}
                        </div>
                        <div className="eyebrow" style={{ marginTop: 2 }}>
                          {loan.units} unit(s) · {loan.borrowerHospital?.city} ←{' '}
                          {loan.lenderHospital?.city}
                        </div>
                        <div className="stage-dots" aria-hidden="true">
                          {[0, 1, 2, 3, 4].map((dot) => (
                            <span
                              key={dot}
                              className={`stage-dot ${dot <= step ? 'filled' : ''} ${
                                dot === step && loan.status !== 'SETTLED' ? 'current' : ''
                              }`}
                            />
                          ))}
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Ref Code</th>
                  <th>Biologic</th>
                  <th>Borrower ← Lender</th>
                  <th>Units</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Ticket</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((loan) => (
                  <tr key={loan.id} className={loan.isOverdue ? 'row-critical' : ''}>
                    <td className="mono">{loan.refCode}</td>
                    <td>{loan.sourceBatch?.drug?.genericName}</td>
                    <td>
                      {loan.borrowerHospital?.name}{' '}
                      <span className="muted">← {loan.lenderHospital?.name}</span>
                    </td>
                    <td className="mono">{loan.units}</td>
                    <td className="mono">{String(loan.dueDate).slice(0, 10)}</td>
                    <td>
                      <StatusStamp status={loan.displayStatus} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={`/loans/${loan.id}`} className="btn btn-sm">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </section>
  );
}
