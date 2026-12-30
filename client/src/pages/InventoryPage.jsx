import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { ExpiryRibbon } from '../components/ui/ExpiryRibbon.jsx';
import { EmptyState, ErrorState, Pagination, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePaginatedQuery } from '../hooks/usePaginatedQuery.js';
import './pages.css';

const EXPIRY_CHIPS = [
  { label: 'All lots', value: '' },
  { label: '≤ 14d Critical', value: '14', danger: true },
  { label: '≤ 30d', value: '30' },
  { label: '≤ 60d', value: '60' },
];

export function InventoryPage() {
  const { data: drugsResp } = useApi('/drugs?limit=100');
  const drugs = drugsResp?.data ?? [];

  const {
    items: batches,
    meta,
    error,
    isLoading,
    setPage,
    search,
    setSearch,
    filters,
    updateFilter,
    resetFilters,
    refetch,
  } = usePaginatedQuery('/batches', { sort: 'expiry_asc', drugId: '', expiresWithinDays: '' }, 12);

  const pageUnits = batches.reduce((s, b) => s + (b.unitsAvailable || 0), 0);
  const pageReserved = batches.reduce((s, b) => s + (b.unitsReserved || 0), 0);
  const pageCritical = batches.filter((b) => b.expiryStatus === 'CRITICAL').length;

  return (
    <section className="vr-enter">
      <div className="page-head">
        <div>
          <span className="eyebrow">Inventory · Biologic Batches</span>
          <h1 className="page-title">Batch Ledger</h1>
          <p className="page-subtitle">
            Monitor lot expiration horizons, available cold-chain units, and reserved allocations
            across the partner hospital network.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/network" className="btn">
            Emergency Search
          </Link>
          <Link to="/inventory/new" className="btn btn-primary">
            <Plus size={15} /> Log Biologic Batch
          </Link>
        </div>
      </div>

      {/* Live Summary Mini-Strip */}
      <div className="mini-stat-strip" aria-label="Inventory summary">
        <span className="mono">
          <strong>{meta.total}</strong> <span className="muted">LOTS</span>
        </span>
        <span className="mono">
          <strong>{pageUnits}</strong> <span className="muted">AVAIL (PAGE)</span>
        </span>
        <span className="mono" style={{ color: pageCritical > 0 ? 'var(--vermilion)' : 'inherit' }}>
          <strong>{pageCritical}</strong>{' '}
          <span className={pageCritical > 0 ? '' : 'muted'}>CRITICAL ≤14D</span>
        </span>
        <span className="mono">
          <strong>{pageReserved}</strong> <span className="muted">RESERVED</span>
        </span>
      </div>

      <div className="filter-bar">
        <div className="filter-search">
          <Search size={15} className="filter-search-icon" />
          <input
            className="input"
            aria-label="Search batches"
            placeholder="Search lot number, biologic, or hospital…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="select"
          aria-label="Filter by biologic"
          style={{ width: 'auto', minWidth: 220 }}
          value={filters.drugId}
          onChange={(e) => updateFilter('drugId', e.target.value)}
        >
          <option value="">All biologics</option>
          {drugs.map((drug) => (
            <option key={drug.id} value={drug.id}>
              {drug.genericName}
            </option>
          ))}
        </select>

        <select
          className="select"
          aria-label="Sort batches"
          style={{ width: 'auto', minWidth: 170 }}
          value={filters.sort}
          onChange={(e) => updateFilter('sort', e.target.value)}
        >
          <option value="expiry_asc">Soonest expiry first</option>
          <option value="expiry_desc">Latest expiry first</option>
          <option value="units_desc">Most available units</option>
          <option value="lot_asc">Lot number (A–Z)</option>
        </select>
      </div>

      <div className="filter-chips" role="group" aria-label="Expiry window filters">
        {EXPIRY_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            className={`chip ${chip.danger ? 'chip-danger' : ''} ${
              filters.expiresWithinDays === chip.value ? 'active' : ''
            }`}
            onClick={() => updateFilter('expiresWithinDays', chip.value)}
          >
            {chip.label}
          </button>
        ))}
        {(search || filters.drugId || filters.expiresWithinDays) && (
          <button type="button" className="chip" onClick={resetFilters}>
            Reset filters
          </button>
        )}
      </div>

      {isLoading ? (
        <TableSkeleton rows={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : batches.length === 0 ? (
        <EmptyState
          eyebrow="No matching lots"
          title="No biologic batches match these filters"
          description="Try widening your expiry window or log a fresh cold-chain lot into inventory."
          action={
            <button type="button" className="btn btn-sm" onClick={resetFilters}>
              Clear filters
            </button>
          }
        />
      ) : (
        <>
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Biologic</th>
                  <th>Lot Number</th>
                  <th>Hospital</th>
                  <th>Available / Reserved</th>
                  <th>Expiry Horizon</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Label</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((batch) => (
                  <tr
                    key={batch.id}
                    className={
                      batch.expiryStatus === 'CRITICAL' || batch.expiryStatus === 'EXPIRED'
                        ? 'row-critical'
                        : ''
                    }
                  >
                    <td>
                      <div style={{ fontWeight: 500 }}>{batch.drug?.genericName}</div>
                      <div className="eyebrow" style={{ marginTop: 2 }}>
                        {batch.drug?.category} · {batch.drug?.storageTemp}
                      </div>
                    </td>
                    <td className="mono">{batch.lotNumber}</td>
                    <td>
                      <div>{batch.hospital?.name}</div>
                      <div className="eyebrow" style={{ marginTop: 2 }}>
                        {batch.hospital?.city}
                      </div>
                    </td>
                    <td className="mono">
                      <strong>{batch.unitsAvailable}</strong>
                      <span className="muted"> / {batch.unitsReserved} res</span>
                    </td>
                    <td>
                      <ExpiryRibbon expiryDate={batch.expiryDate} />
                    </td>
                    <td>
                      <StatusStamp status={batch.expiryStatus} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={`/inventory/${batch.id}`} className="btn btn-sm">
                        Inspect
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
