import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Radar } from 'lucide-react';
import { CountUpNumber } from '../components/ui/CountUpNumber.jsx';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import './workflow.css';

const HEAT_COLORS = ['var(--vermilion)', 'var(--amber)', 'var(--cobalt)', 'var(--sage)'];
const SPARK_PATHS = [
  'M2 14 L18 10 L34 12 L50 6 L66 8 L82 4',
  'M2 10 L18 12 L34 8 L50 11 L66 9 L82 7',
  'M2 9 L18 10 L34 9 L50 8 L66 10 L82 9',
  'M2 14 L18 12 L34 13 L50 9 L66 8 L82 5',
  'M2 6 L18 8 L34 7 L50 11 L66 12 L82 14',
];

function MiniSparkline({ path, color }) {
  return (
    <svg
      width="84"
      height="18"
      viewBox="0 0 84 18"
      style={{ display: 'block', marginTop: 8 }}
      aria-hidden="true"
    >
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HealthRadial({ percent = 100 }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, percent)) / 100) * circumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <svg width="68" height="68" viewBox="0 0 68 68" aria-label={`Cold-chain health ${percent}%`}>
        <circle cx="34" cy="34" r={radius} fill="none" stroke="var(--hairline)" strokeWidth="4.5" />
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke={
            percent >= 80 ? 'var(--sage)' : percent >= 60 ? 'var(--amber)' : 'var(--vermilion)'
          }
          strokeWidth="4.5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="butt"
          transform="rotate(-90 34 34)"
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
        <text
          x="34"
          y="38"
          textAnchor="middle"
          fontFamily="Geist Mono, monospace"
          fontSize="12"
          fill="var(--ink)"
        >
          {percent}%
        </text>
      </svg>
      <span className="eyebrow" style={{ fontSize: 9 }}>
        Cold-Chain
      </span>
    </div>
  );
}

export function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { data: summary, isLoading, error, refetch } = useApi('/dashboard/summary');

  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!summary) return null;

  const { kpis, expiryDistribution = [], actionQueue = [], recentAuditActivity = [] } = summary;
  const maxBucketUnits = Math.max(1, ...expiryDistribution.map((b) => b.units));
  const healthPct =
    kpis.totalAvailableUnits > 0
      ? Math.round(
          ((kpis.totalAvailableUnits - kpis.expiringUnits14) / kpis.totalAvailableUnits) * 100,
        )
      : 100;

  return (
    <section className="vr-enter">
      <div className="page-head">
        <div>
          <span className="eyebrow">
            {summary.scope === 'NETWORK'
              ? 'Network Regulator Command View'
              : `Facility Overview · ${user?.hospital?.name || ''}`}
          </span>
          <h1 className="page-title">Clearinghouse Dashboard</h1>
          <p className="page-subtitle">
            Real-time emergency biologic loans, cold-chain lot readiness, and replacement IOU
            obligations.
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
          <div className="kpi-num">
            <CountUpNumber value={kpis.incomingRequests} />
          </div>
          <MiniSparkline path={SPARK_PATHS[0]} color="var(--cobalt)" />
          <div className="kpi-sub">Awaiting lender review</div>
        </div>
        <div className="kpi-cell">
          <span className="eyebrow">In Transit</span>
          <div className="kpi-num">
            <CountUpNumber value={kpis.activeInTransit} />
          </div>
          <MiniSparkline path={SPARK_PATHS[1]} color="var(--amber)" />
          <div className="kpi-sub">Cold courier en route</div>
        </div>
        <div className="kpi-cell">
          <span className="eyebrow">Outstanding IOUs</span>
          <div className="kpi-num">
            <CountUpNumber value={kpis.outstandingIous} />
          </div>
          <MiniSparkline path={SPARK_PATHS[2]} color="var(--graphite)" />
          <div className="kpi-sub">{kpis.settledLoans} settled all-time</div>
        </div>
        <div className={`kpi-cell ${kpis.overdueIous > 0 ? 'kpi-cell-alert' : ''}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Overdue IOUs</span>
            {kpis.overdueIous > 0 && (
              <span className="pulse-dot" style={{ background: 'var(--vermilion)' }} />
            )}
          </div>
          <div
            className="kpi-num"
            style={{ color: kpis.overdueIous > 0 ? 'var(--vermilion)' : 'inherit' }}
          >
            <CountUpNumber value={kpis.overdueIous} />
          </div>
          <MiniSparkline path={SPARK_PATHS[3]} color="var(--vermilion)" />
          <div className="kpi-sub">Past replacement due date</div>
        </div>
        <div className={`kpi-cell ${kpis.expiringIn14Days > 0 ? 'kpi-cell-alert' : ''}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Expiring ≤ 14d</span>
            {kpis.expiringIn14Days > 0 && (
              <span className="pulse-dot" style={{ background: 'var(--vermilion)' }} />
            )}
          </div>
          <div
            className="kpi-num"
            style={{ color: kpis.expiringIn14Days > 0 ? 'var(--vermilion)' : 'inherit' }}
          >
            <CountUpNumber value={kpis.expiringIn14Days} />
          </div>
          <MiniSparkline path={SPARK_PATHS[4]} color="var(--vermilion)" />
          <div className="kpi-sub">{kpis.expiringUnits14} unit(s) critical</div>
        </div>
      </div>

      <div className="dashboard-split">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div>
              <span className="eyebrow">Priority Queue</span>
              <h2 className="serif" style={{ fontSize: '1.9rem', margin: '4px 0 12px' }}>
                Needs your action
              </h2>
            </div>
            <Link to="/loans" className="btn btn-sm btn-ghost">
              All loans <ArrowRight size={13} className="btn-arrow" />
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
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {actionQueue.map((item) => (
                    <tr key={item.id} className={item.isOverdue ? 'row-critical' : ''}>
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
          <div className="panel-framed">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <div>
                <span className="eyebrow">Expiry Heat Strip</span>
                <h2 className="serif" style={{ fontSize: '1.85rem', margin: '4px 0 4px' }}>
                  <CountUpNumber value={kpis.totalAvailableUnits} /> active units
                </h2>
                <p className="muted" style={{ fontSize: 12.5, margin: 0 }}>
                  Across {kpis.totalBatches} cold-chain batch lots.
                </p>
              </div>
              <HealthRadial percent={healthPct} />
            </div>

            <div className="heat-strip" style={{ marginTop: 20 }}>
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
                  Full ledger <ArrowRight size={13} className="btn-arrow" />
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
