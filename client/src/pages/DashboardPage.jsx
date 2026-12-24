import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Radar } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import './workflow.css';

const HEAT_COLORS = ['var(--vermilion)', 'var(--amber)', 'var(--cobalt)', 'var(--sage)'];

export function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { data: summary, isLoading, error, refetch } = useApi('/dashboard/summary');

  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!summary) return null;

  const { kpis, expiryDistribution = [], actionQueue = [], recentAuditActivity = [] } = summary;
  const maxBucketUnits = Math.max(1, ...expiryDistribution.map((b) => b.units));

  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">
            {summary.scope === 'NETWORK'
              ? 'Network Regulator Command View'
              : `Facility Overview · ${user?.hospital?.name || ''}`}
          </span>
          <h1 className="page-title">Clearinghouse Dashboard</h1>
          <p className="page-subtitle">
            Live custody obligations, cold-chain expiration horizons, and loans requiring your
            sign-off.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/network" className="btn">
            <Radar size={15} /> Emergency Search
          </Link>
          <Link to="/inventory/new" className="btn btn-primary">
            <Plus size={15} /> Log Batch
          </Link>
        </div>
      </div>

      <div className="kpi-strip" aria-label="Key performance indicators">
        <div className="kpi-cell">
          <span className="eyebrow">Incoming Requests</span>
          <div className="kpi-num">{kpis.incomingRequests}</div>
          <div className="kpi-sub">Awaiting lender review</div>
        </div>
        <div className="kpi-cell">
          <span className="eyebrow">In Transit</span>
          <div className="kpi-num">{kpis.activeInTransit}</div>
          <div className="kpi-sub">Cold courier en route</div>
        </div>
        <div className="kpi-cell">
          <span className="eyebrow">Outstanding IOUs</span>
          <div className="kpi-num">{kpis.outstandingIous}</div>
          <div className="kpi-sub">{kpis.settledLoans} settled all-time</div>
        </div>
        <div className="kpi-cell">
          <span className="eyebrow">Overdue IOUs</span>
          <div
            className="kpi-num"
            style={{ color: kpis.overdueIous > 0 ? 'var(--vermilion)' : 'inherit' }}
          >
            {kpis.overdueIous}
          </div>
          <div className="kpi-sub">Past replacement due date</div>
        </div>
        <div className="kpi-cell">
          <span className="eyebrow">Expiring ≤ 14d</span>
          <div
            className="kpi-num"
            style={{ color: kpis.expiringIn14Days > 0 ? 'var(--vermilion)' : 'inherit' }}
          >
            {kpis.expiringIn14Days}
          </div>
          <div className="kpi-sub">{kpis.expiringUnits14} unit(s) critical</div>
        </div>
      </div>

      <div className="dashboard-split">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div>
              <span className="eyebrow">Priority Queue</span>
              <h2 className="serif" style={{ fontSize: '1.8rem', margin: '4px 0 12px' }}>
                Needs your action
              </h2>
            </div>
            <Link to="/loans" className="btn btn-sm btn-ghost">
              All loans <ArrowRight size={13} />
            </Link>
          </div>

          {actionQueue.length === 0 ? (
            <EmptyState
              eyebrow="All clear"
              title="No pending loan actions"
              description="Every emergency request and IOU within your scope is settled or up to date."
            />
          ) : (
            <div className="ledger-table-wrap">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Ref Code</th>
                    <th>Biologic</th>
                    <th>Units</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Open</th>
                  </tr>
                </thead>
                <tbody>
                  {actionQueue.map((item) => (
                    <tr key={item.id}>
                      <td className="mono">{item.refCode}</td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{item.drugName}</div>
                        <div className="eyebrow" style={{ marginTop: 2 }}>
                          {item.borrowerName} ← {item.lenderName}
                        </div>
                      </td>
                      <td className="mono">{item.units}</td>
                      <td>
                        <StatusStamp status={item.displayStatus} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to={`/loans/${item.id}`} className="btn btn-sm">
                          Ticket
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div>
            <span className="eyebrow">Expiry Heat Strip</span>
            <h2 className="serif" style={{ fontSize: '1.8rem', margin: '4px 0 6px' }}>
              {kpis.totalAvailableUnits} active units
            </h2>
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>
              Distribution across {kpis.totalBatches} cold-chain batch lots.
            </p>
            <div className="heat-strip">
              {expiryDistribution.map((bucket, idx) => (
                <div key={bucket.label} className="heat-row">
                  <span className="mono" style={{ fontSize: 11.5 }}>
                    {bucket.label}
                  </span>
                  <div className="heat-track">
                    <div
                      className="heat-fill"
                      style={{
                        width: `${Math.round((bucket.units / maxBucketUnits) * 100)}%`,
                        background: HEAT_COLORS[idx] || 'var(--sage)',
                      }}
                    />
                  </div>
                  <span className="mono muted" style={{ fontSize: 11, textAlign: 'right' }}>
                    {bucket.units} u / {bucket.batches} lot
                  </span>
                </div>
              ))}
            </div>
          </div>

          {isAdmin && recentAuditActivity.length > 0 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 8,
                }}
              >
                <span className="eyebrow">Latest Custody Entries</span>
                <Link to="/admin/audit" className="btn btn-sm btn-ghost">
                  Full ledger <ArrowRight size={13} />
                </Link>
              </div>
              <div style={{ borderTop: '1px solid var(--ink)' }}>
                {recentAuditActivity.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      padding: '10px 0',
                      borderBottom: '1px solid var(--hairline)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontSize: 11.5 }}>
                        {log.action}
                      </div>
                      <div className="eyebrow" style={{ marginTop: 2 }}>
                        {log.actor?.email || log.actorRole}
                      </div>
                    </div>
                    <span className="mono muted" style={{ fontSize: 10.5 }}>
                      {new Date(log.createdAt).toISOString().slice(11, 16)} UTC
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
