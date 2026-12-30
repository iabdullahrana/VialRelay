import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Radar, Send, X } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../api/client.js';
import { ExpiryRibbon } from '../components/ui/ExpiryRibbon.jsx';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../hooks/useApi.js';
import './workflow.css';

function projectPoint(lat, lng) {
  const x = ((lng - 70.5) / (75.5 - 70.5)) * 320 + 20;
  const y = ((34.6 - lat) / (34.6 - 29.4)) * 270 + 18;
  return { x: Math.max(20, Math.min(340, x)), y: Math.max(18, Math.min(288, y)) };
}

export function NetworkSearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { isAdmin, user } = useAuth();

  const { data: drugsResp } = useApi('/drugs?limit=100');
  const { data: hospitalsResp } = useApi(isAdmin ? '/hospitals?limit=100' : null, {
    immediate: isAdmin,
  });
  const drugs = drugsResp?.data ?? [];
  const hospitals = hospitalsResp?.data ?? [];

  const [drugId, setDrugId] = useState(searchParams.get('drugId') || '');
  const [units, setUnits] = useState(2);
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [borrowerHospitalId, setBorrowerHospitalId] = useState(user?.hospitalId || '');
  const [urgency, setUrgency] = useState('CRITICAL');
  const [clinicalNote, setClinicalNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    data: searchData,
    isLoading,
    error,
    execute,
  } = useApi('/batches/network-search', { immediate: false });

  const handleSearch = (e) => {
    e.preventDefault();
    if (!drugId) {
      toast.error('Select a biologic first.');
      return;
    }
    execute({ params: { drugId, units: Number(units) || 1 } });
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBatch) return;
    setIsSubmitting(true);
    try {
      const payload = {
        sourceBatchId: selectedBatch.id,
        units: Number(units) || 1,
        urgency,
        clinicalNote: clinicalNote.trim() || undefined,
      };
      if (isAdmin && borrowerHospitalId) {
        payload.borrowerHospitalId = borrowerHospitalId;
      }
      const res = await apiClient.post('/loans', payload);
      toast.success(`IOU ticket ${res.data.refCode} submitted.`);
      navigate(`/loans/${res.data.id}`);
    } catch (err) {
      toast.error(extractApiErrorMessage(err), 'Loan request failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const results = searchData?.results ?? [];
  const originPoint = searchData?.origin
    ? projectPoint(searchData.origin.lat, searchData.origin.lng)
    : null;

  return (
    <section className="vr-enter">
      <div className="page-head">
        <div>
          <span className="eyebrow">Emergency Lookup · Haversine Ranking</span>
          <h1 className="page-title">Regional Biologic Search</h1>
          <p className="page-subtitle">
            Find the closest partner hospital holding non-expired stock, ranked by proximity and
            soonest expiration first to reduce regional waste.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSearch}
        className="panel-framed"
        style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 28, alignItems: 'end' }}
      >
        <div className="field" style={{ flex: 1, minWidth: 260 }}>
          <label htmlFor="ns-drug" className="field-label">
            Biologic Needed
          </label>
          <select
            id="ns-drug"
            className="select"
            value={drugId}
            onChange={(e) => setDrugId(e.target.value)}
          >
            <option value="">Select emergency biologic…</option>
            {drugs.map((drug) => (
              <option key={drug.id} value={drug.id}>
                {drug.genericName} ({drug.code})
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ width: 120 }}>
          <label htmlFor="ns-units" className="field-label">
            Min Units
          </label>
          <input
            id="ns-units"
            type="number"
            min="1"
            className="input mono"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={isLoading}>
          <Radar size={15} /> {isLoading ? 'Scanning…' : 'Search Network'}
        </button>
      </form>

      <div className="network-grid">
        <aside className="map-card" aria-label="Regional hospital distance map">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Grayscale Topology · Haversine Radii</span>
            {isLoading && <span className="pulse-dot" style={{ background: 'var(--cobalt)' }} />}
          </div>
          <svg viewBox="0 0 360 306" width="100%" style={{ marginTop: 12 }}>
            <defs>
              <pattern id="ns-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="var(--hairline)"
                  strokeWidth="0.6"
                />
              </pattern>
            </defs>
            <rect width="360" height="306" fill="url(#ns-grid)" />

            {originPoint && (
              <>
                <circle
                  cx={originPoint.x}
                  cy={originPoint.y}
                  r="42"
                  fill="none"
                  stroke="var(--cobalt)"
                  strokeWidth="1"
                  className="ring-pulse"
                />
                <circle
                  cx={originPoint.x}
                  cy={originPoint.y}
                  r="88"
                  fill="none"
                  stroke="var(--cobalt)"
                  strokeWidth="0.8"
                  strokeDasharray="4 4"
                  opacity="0.35"
                />
              </>
            )}

            {results.map((item) => {
              const p = projectPoint(item.hospital.lat, item.hospital.lng);
              const active = hoveredId === item.id;
              return (
                <g key={item.id} style={{ transition: 'opacity 180ms ease' }}>
                  {originPoint && (
                    <line
                      x1={originPoint.x}
                      y1={originPoint.y}
                      x2={p.x}
                      y2={p.y}
                      stroke="var(--cobalt)"
                      strokeWidth={active ? '1.8' : '0.9'}
                      strokeDasharray={active ? 'none' : '3 3'}
                      opacity={active ? '1' : '0.45'}
                    />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={active ? '7.5' : '5'}
                    fill={active ? 'var(--cobalt)' : 'var(--ink)'}
                  />
                  <text
                    x={p.x + 10}
                    y={p.y + 3}
                    fontFamily="Geist Mono, monospace"
                    fontSize={active ? '10' : '9'}
                    fill={active ? 'var(--ink)' : 'var(--graphite)'}
                  >
                    {item.hospital.city}
                    {item.distanceKm !== null ? ` · ${item.distanceKm}km` : ''}
                  </text>
                </g>
              );
            })}

            {originPoint && (
              <g>
                <circle cx={originPoint.x} cy={originPoint.y} r="6.5" fill="var(--cobalt)" />
                <circle cx={originPoint.x} cy={originPoint.y} r="2.5" fill="#fff" />
              </g>
            )}
          </svg>
        </aside>

        <div>
          {isLoading ? (
            <TableSkeleton rows={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => execute({ params: { drugId, units } })} />
          ) : !searchData ? (
            <EmptyState
              eyebrow="Ready to scan"
              title="Select a biologic to locate partner stock"
              description="Your own hospital is excluded automatically. Results rank nearest distance first, breaking ties by soonest expiration."
            />
          ) : results.length === 0 ? (
            <EmptyState
              eyebrow="No matches"
              title="No partner hospital holds enough stock"
              description="Try lowering the minimum unit count or checking back once replenishment arrives."
            />
          ) : (
            <div>
              <div style={{ marginBottom: 10 }} className="eyebrow">
                {results.length} matching lot(s) ranked by distance → soonest expiry
              </div>
              {results.map((item, index) => (
                <div
                  key={item.id}
                  className={`lender-row ${hoveredId === item.id ? 'lender-row-active' : ''}`}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  <div>
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}
                    >
                      <span className="mono muted">#{String(index + 1).padStart(2, '0')}</span>
                      <strong style={{ fontSize: 15 }}>{item.hospital.name}</strong>
                      <StatusStamp status={item.expiryStatus} />
                    </div>
                    <div
                      className="mono muted"
                      style={{
                        fontSize: 11.5,
                        marginTop: 6,
                        display: 'flex',
                        gap: 14,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>{item.hospital.city}</span>
                      <span>
                        {item.distanceKm !== null ? `${item.distanceKm} km away` : 'Network wide'}
                      </span>
                      <span>LOT {item.lotNumber}</span>
                      <strong>{item.unitsAvailable} units avail</strong>
                    </div>
                    <div style={{ marginTop: 10, maxWidth: 260 }}>
                      <ExpiryRibbon expiryDate={item.expiryDate} />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setSelectedBatch(item)}
                  >
                    <Send size={13} /> Request Loan
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedBatch && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Request emergency loan"
          onClick={() => setSelectedBatch(null)}
        >
          <div className="modal-sheet vr-enter" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
              <div>
                <span className="eyebrow">One-Tap IOU Request</span>
                <h2 className="serif" style={{ fontSize: '1.9rem', margin: '4px 0 0' }}>
                  {selectedBatch.hospital.name}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setSelectedBatch(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={handleRequestSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 18 }}
            >
              <div className="mono muted" style={{ fontSize: 12 }}>
                LOT {selectedBatch.lotNumber} · {selectedBatch.unitsAvailable} available · Exp{' '}
                {selectedBatch.expiryDate}
              </div>

              {isAdmin && (
                <div className="field">
                  <label htmlFor="req-borrower" className="field-label">
                    Borrowing Hospital
                  </label>
                  <select
                    id="req-borrower"
                    className="select"
                    required
                    value={borrowerHospitalId}
                    onChange={(e) => setBorrowerHospitalId(e.target.value)}
                  >
                    <option value="">Select borrower hospital…</option>
                    {hospitals
                      .filter((h) => h.id !== selectedBatch.hospitalId)
                      .map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.city})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="field">
                <label htmlFor="req-units" className="field-label">
                  Units Requested
                </label>
                <input
                  id="req-units"
                  type="number"
                  min="1"
                  max={selectedBatch.unitsAvailable}
                  className="input mono"
                  value={units}
                  onChange={(e) => setUnits(e.target.value)}
                />
              </div>

              <div className="field">
                <span className="field-label">Clinical Urgency</span>
                <div className="seg-control" role="group" aria-label="Clinical urgency">
                  {[
                    { value: 'CRITICAL', label: 'CRITICAL · ER', tone: 'vermilion' },
                    { value: 'HIGH', label: 'HIGH · 24H', tone: 'amber' },
                    { value: 'ROUTINE', label: 'ROUTINE', tone: 'neutral' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`seg-btn ${urgency === opt.value ? `seg-active-${opt.tone}` : ''}`}
                      onClick={() => setUrgency(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label htmlFor="req-note" className="field-label">
                  Clinical Justification Note (no patient PII)
                </label>
                <textarea
                  id="req-note"
                  className="textarea"
                  placeholder="Acute admission context…"
                  value={clinicalNote}
                  onChange={(e) => setClinicalNote(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-sm" onClick={() => setSelectedBatch(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting…' : 'Issue Emergency Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
