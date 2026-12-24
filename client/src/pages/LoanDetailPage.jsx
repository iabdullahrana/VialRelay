import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Truck, XCircle } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../api/client.js';
import { Barcode } from '../components/ui/Barcode.jsx';
import { ErrorState, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../hooks/useApi.js';
import './workflow.css';

export function LoanDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const { data: loan, isLoading, error, refetch } = useApi(`/loans/${id}`);

  const [busyAction, setBusyAction] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [settleOpen, setSettleOpen] = useState(false);
  const [replacementLot, setReplacementLot] = useState('');
  const [replacementExpiry, setReplacementExpiry] = useState('');
  const [unitsReturned, setUnitsReturned] = useState('');
  const [settleNotes, setSettleNotes] = useState('');

  if (isLoading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!loan) return null;

  const isLender = isAdmin || user?.hospitalId === loan.lenderHospitalId;
  const isBorrower = isAdmin || user?.hospitalId === loan.borrowerHospitalId;
  const isSettled = loan.status === 'SETTLED';

  const runAction = async (label, fn) => {
    setBusyAction(label);
    try {
      await fn();
      toast.success(`Loan ${loan.refCode} updated — custody log recorded.`);
      setRejectOpen(false);
      setSettleOpen(false);
      await refetch();
    } catch (err) {
      toast.error(extractApiErrorMessage(err), `Cannot ${label}`);
    } finally {
      setBusyAction('');
    }
  };

  const handleSettleSubmit = (e) => {
    e.preventDefault();
    runAction('settle', () =>
      apiClient.post(`/loans/${id}/settle`, {
        replacementLot: replacementLot.trim(),
        replacementExpiry,
        unitsReturned: Number(unitsReturned) || loan.units,
        notes: settleNotes.trim() || undefined,
      }),
    );
  };

  return (
    <section>
      <div style={{ marginBottom: 16 }}>
        <Link to="/loans" className="btn btn-sm btn-ghost">
          <ArrowLeft size={14} /> Back to loans board
        </Link>
      </div>

      {/* Signature Perforated IOU Ticket */}
      <article className="iou-ticket-wrap" aria-label="Emergency Loan IOU Ticket">
        <div className="iou-main">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'start',
              gap: 12,
            }}
          >
            <div>
              <span className="eyebrow">Emergency Biologic Promissory Ticket</span>
              <h1
                className="serif"
                style={{ fontSize: '2.2rem', lineHeight: 1.05, margin: '6px 0 4px' }}
              >
                {loan.sourceBatch?.drug?.genericName || 'Biologic Lot'}
              </h1>
              <span className="mono muted" style={{ fontSize: 12 }}>
                SOURCE LOT {loan.sourceBatch?.lotNumber} · EXP{' '}
                {String(loan.sourceBatch?.expiryDate || '').slice(0, 10)}
              </span>
            </div>
            <StatusStamp status={loan.displayStatus} />
          </div>

          <div className="iou-detail-grid">
            <div>
              <span className="eyebrow">Borrowing Hospital</span>
              <div style={{ fontWeight: 500, marginTop: 4 }}>{loan.borrowerHospital?.name}</div>
              <div className="eyebrow" style={{ marginTop: 2 }}>
                {loan.borrowerHospital?.city}
              </div>
            </div>
            <div>
              <span className="eyebrow">Lending Hospital</span>
              <div style={{ fontWeight: 500, marginTop: 4 }}>{loan.lenderHospital?.name}</div>
              <div className="eyebrow" style={{ marginTop: 2 }}>
                {loan.lenderHospital?.city}
              </div>
            </div>
            <div>
              <span className="eyebrow">Clinical Urgency</span>
              <div className="mono" style={{ marginTop: 4 }}>
                {loan.urgency}
              </div>
            </div>
            <div>
              <span className="eyebrow">Clinical Note</span>
              <div style={{ fontSize: 13, color: 'var(--graphite)', marginTop: 4 }}>
                {loan.clinicalNote || 'Standard emergency allocation request.'}
              </div>
            </div>
          </div>

          {loan.rejectionReason && (
            <div className="login-error-banner" style={{ marginBottom: 14 }}>
              REJECTION REASON: {loan.rejectionReason}
            </div>
          )}

          {loan.settlement && (
            <div
              style={{
                border: '1px solid var(--sage)',
                background: 'var(--sage-tint)',
                padding: '12px 14px',
                borderRadius: 'var(--radius-xs)',
                marginBottom: 14,
              }}
            >
              <span className="eyebrow" style={{ color: 'var(--sage)' }}>
                Replacement Settlement Confirmed
              </span>
              <div className="mono" style={{ fontSize: 12.5, marginTop: 4 }}>
                LOT {loan.settlement.replacementLot} · {loan.settlement.unitsReturned} unit(s) · EXP{' '}
                {String(loan.settlement.replacementExpiry).slice(0, 10)}
              </div>
            </div>
          )}

          {/* Lifecycle Action Controls */}
          <div className="iou-actions">
            {loan.status === 'REQUESTED' && isLender && (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={Boolean(busyAction)}
                  onClick={() => runAction('accept', () => apiClient.patch(`/loans/${id}/accept`))}
                >
                  <CheckCircle2 size={14} />{' '}
                  {busyAction === 'accept' ? 'Locking stock…' : 'Accept & Reserve'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => setRejectOpen((v) => !v)}
                >
                  <XCircle size={14} /> Reject
                </button>
              </>
            )}

            {loan.status === 'ACCEPTED' && isLender && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  runAction('dispatch', () => apiClient.patch(`/loans/${id}/dispatch`))
                }
              >
                <Truck size={14} /> {busyAction === 'dispatch' ? 'Dispatching…' : 'Mark Dispatched'}
              </button>
            )}

            {loan.status === 'IN_TRANSIT' && isBorrower && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={Boolean(busyAction)}
                onClick={() => runAction('receive', () => apiClient.patch(`/loans/${id}/receive`))}
              >
                <CheckCircle2 size={14} /> Confirm Cold-Chain Receipt
              </button>
            )}

            {loan.status === 'OUTSTANDING' && (isBorrower || isLender) && (
              <button
                type="button"
                className="btn btn-sage btn-sm"
                onClick={() => {
                  setUnitsReturned(String(loan.units));
                  setSettleOpen((v) => !v);
                }}
              >
                Settle with Replacement Lot
              </button>
            )}

            {(loan.status === 'REQUESTED' || loan.status === 'ACCEPTED') && isBorrower && (
              <button
                type="button"
                className="btn btn-sm"
                disabled={Boolean(busyAction)}
                onClick={() => runAction('cancel', () => apiClient.patch(`/loans/${id}/cancel`))}
              >
                Cancel Request
              </button>
            )}
          </div>

          {rejectOpen && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--hairline)' }}>
              <div className="field">
                <label htmlFor="rej-reason" className="field-label">
                  Rejection Reason
                </label>
                <input
                  id="rej-reason"
                  className="input"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Explain why stock cannot be released…"
                />
              </div>
              <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={!rejectReason.trim() || Boolean(busyAction)}
                  onClick={() =>
                    runAction('reject', () =>
                      apiClient.patch(`/loans/${id}/reject`, { reason: rejectReason }),
                    )
                  }
                >
                  Confirm Reject
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setRejectOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {settleOpen && (
            <form
              onSubmit={handleSettleSubmit}
              style={{
                marginTop: 16,
                paddingTop: 16,
                borderTop: '1px solid var(--hairline)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <span className="eyebrow">
                Must expire strictly after {String(loan.sourceBatch?.expiryDate).slice(0, 10)}
              </span>
              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="settle-lot" className="field-label">
                    Replacement Lot #
                  </label>
                  <input
                    id="settle-lot"
                    required
                    className="input mono"
                    value={replacementLot}
                    onChange={(e) => setReplacementLot(e.target.value)}
                    placeholder="VR-REPL-9901"
                  />
                </div>
                <div className="field">
                  <label htmlFor="settle-exp" className="field-label">
                    Replacement Expiry
                  </label>
                  <input
                    id="settle-exp"
                    required
                    type="date"
                    className="input mono"
                    value={replacementExpiry}
                    onChange={(e) => setReplacementExpiry(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="settle-qty" className="field-label">
                    Units Returned (≥ {loan.units})
                  </label>
                  <input
                    id="settle-qty"
                    required
                    type="number"
                    min={loan.units}
                    className="input mono"
                    value={unitsReturned}
                    onChange={(e) => setUnitsReturned(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="settle-notes" className="field-label">
                    Inspection Notes
                  </label>
                  <input
                    id="settle-notes"
                    className="input"
                    value={settleNotes}
                    onChange={(e) => setSettleNotes(e.target.value)}
                    placeholder="Seal intact at 4°C"
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={Boolean(busyAction)}
                >
                  {busyAction === 'settle' ? 'Settling…' : 'Confirm Settlement'}
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setSettleOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Tear-off Stub */}
        <aside className={`iou-stub ${isSettled ? 'torn' : ''}`}>
          {isSettled && <span className="settled-seal">SETTLED</span>}
          <div>
            <span className="eyebrow">Counterfoil Stub</span>
            <div className="mono" style={{ fontSize: 15, fontWeight: 500, marginTop: 8 }}>
              {loan.refCode}
            </div>
          </div>

          <div style={{ margin: '24px 0' }}>
            <span className="eyebrow">Obligation</span>
            <div className="serif" style={{ fontSize: '3.2rem', lineHeight: 0.95, marginTop: 4 }}>
              {loan.units}
            </div>
            <div className="eyebrow">{loan.sourceBatch?.drug?.unitLabel || 'vial'}(s) owed</div>
            <div style={{ marginTop: 14 }}>
              <span className="eyebrow">Due Date</span>
              <div className="mono" style={{ fontSize: 13, marginTop: 2 }}>
                {String(loan.dueDate).slice(0, 10)}
              </div>
            </div>
          </div>

          <Barcode value={loan.refCode} height={30} showLabel={false} />
        </aside>
      </article>

      {/* Vertical Chain-of-Custody Timeline */}
      <div>
        <span className="eyebrow">Tamper-Evident Audit Ledger</span>
        <h2 className="serif" style={{ fontSize: '1.9rem', margin: '4px 0 6px' }}>
          Chain-of-custody timeline
        </h2>
        <div className="timeline">
          {(loan.timeline ?? []).map((entry) => {
            const cls =
              entry.action === 'LOAN_SETTLED'
                ? 'settled'
                : entry.action === 'LOAN_REJECTED' || entry.action === 'LOAN_CANCELLED'
                  ? 'rejected'
                  : '';
            return (
              <div key={entry.id} className={`timeline-node ${cls}`}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <span className="mono" style={{ fontSize: 12, fontWeight: 500 }}>
                    {entry.action}
                  </span>
                  <span className="mono muted" style={{ fontSize: 11 }}>
                    {new Date(entry.createdAt).toISOString().replace('T', ' ').slice(0, 19)} UTC
                  </span>
                </div>
                <div className="eyebrow" style={{ marginTop: 2 }}>
                  ROLE · {entry.actorRole}
                </div>
                {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                  <pre className="audit-diff-pre">{JSON.stringify(entry.metadata, null, 2)}</pre>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
