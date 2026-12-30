import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Edit3, Trash2 } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../api/client.js';
import { Barcode } from '../components/ui/Barcode.jsx';
import { ExpiryRibbon } from '../components/ui/ExpiryRibbon.jsx';
import { ErrorState, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../hooks/useApi.js';
import './pages.css';

export function BatchDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: batch, error, isLoading, refetch } = useApi(`/batches/${id}`);

  if (isLoading) return <TableSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!batch) return null;

  const canManage = isAdmin || user?.hospitalId === batch.hospitalId;
  const canBorrow = !isAdmin && user?.hospitalId !== batch.hospitalId && batch.unitsAvailable > 0;
  const totalUnits = Math.max(1, batch.unitsAvailable + batch.unitsReserved);
  const availPct = Math.round((batch.unitsAvailable / totalUnits) * 100);
  const reservedPct = 100 - availPct;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await apiClient.delete(`/batches/${id}`);
      toast.success(`Lot ${batch.lotNumber} removed and audited.`);
      navigate('/inventory', { replace: true });
    } catch (err) {
      toast.error(extractApiErrorMessage(err), 'Cannot delete lot');
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="vr-enter">
      <div style={{ marginBottom: 16 }}>
        <Link to="/inventory" className="btn btn-sm btn-ghost">
          <ArrowLeft size={14} /> Back to inventory ledger
        </Link>
      </div>

      <article className="vial-label vial-label-brass" aria-label="Biologic lot label card">
        <div className="vial-label-inner">
          <header className="vial-label-head">
            <div>
              <span className="eyebrow">
                {batch.drug?.code} · {batch.drug?.category}
              </span>
              <h1 className="vial-label-name">{batch.drug?.genericName}</h1>
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                {batch.drug?.description ||
                  'Emergency biologic controlled under cold-chain custody.'}
              </p>
            </div>
            <StatusStamp status={batch.expiryStatus} />
          </header>

          <div className="vial-label-grid">
            <div className="vial-label-cell">
              <span className="eyebrow">Lot Number</span>
              <span className="vial-label-val">{batch.lotNumber}</span>
            </div>
            <div className="vial-label-cell">
              <span className="eyebrow">Storage Temp</span>
              <span className="vial-label-val">{batch.drug?.storageTemp || '2°C to 8°C'}</span>
            </div>
            <div className="vial-label-cell">
              <span className="eyebrow">Storage Bay</span>
              <span className="vial-label-val">{batch.storageBay || 'UNASSIGNED'}</span>
            </div>
            <div className="vial-label-cell">
              <span className="eyebrow">Available Units</span>
              <span className="vial-label-val">
                {batch.unitsAvailable} {batch.drug?.unitLabel || 'vial'}(s)
              </span>
            </div>
            <div className="vial-label-cell">
              <span className="eyebrow">Reserved (Loans)</span>
              <span className="vial-label-val">
                {batch.unitsReserved} {batch.drug?.unitLabel || 'vial'}(s)
              </span>
            </div>
            <div className="vial-label-cell">
              <span className="eyebrow">Custodian Facility</span>
              <span
                className="vial-label-val"
                style={{ fontFamily: 'var(--font-ui)', fontSize: 13.5 }}
              >
                {batch.hospital?.name}
              </span>
            </div>
          </div>

          <div style={{ padding: '18px 28px', borderBottom: '1px solid var(--hairline)' }}>
            <span className="eyebrow">Expiration Horizon</span>
            <div style={{ marginTop: 10 }}>
              <ExpiryRibbon expiryDate={batch.expiryDate} />
            </div>

            <div style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span className="eyebrow">Vial Allocation Gauge</span>
                <span className="mono muted" style={{ fontSize: 11 }}>
                  {batch.unitsAvailable} AVAIL · {batch.unitsReserved} RESERVED ·{' '}
                  {batch.unitsAvailable + batch.unitsReserved} TOTAL
                </span>
              </div>
              <div className="alloc-gauge-track">
                <div className="alloc-avail" style={{ width: `${availPct}%` }} />
                <div className="alloc-reserved" style={{ width: `${reservedPct}%` }} />
              </div>
              <div
                className="mono muted"
                style={{ fontSize: 10.5, display: 'flex', gap: 16, marginTop: 6 }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      background: 'var(--ink)',
                      display: 'inline-block',
                    }}
                  />
                  Available ({availPct}%)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      background: 'var(--cobalt)',
                      display: 'inline-block',
                    }}
                  />
                  Reserved for IOU ({reservedPct}%)
                </span>
              </div>
            </div>
          </div>

          <footer className="vial-label-foot">
            <div style={{ width: 220 }}>
              <Barcode value={`${batch.lotNumber}`} height={36} />
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {canBorrow && (
                <Link to={`/network?drugId=${batch.drugId}`} className="btn btn-primary btn-sm">
                  Request Emergency Loan <ArrowRight size={14} className="btn-arrow" />
                </Link>
              )}
              {canManage && (
                <>
                  <Link to={`/inventory/${id}/edit`} className="btn btn-sm">
                    <Edit3 size={14} /> Edit Lot
                  </Link>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setConfirmDelete(true)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={isDeleting}
                        onClick={handleDelete}
                      >
                        {isDeleting ? 'Deleting…' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setConfirmDelete(false)}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </footer>
        </div>
      </article>
    </section>
  );
}
