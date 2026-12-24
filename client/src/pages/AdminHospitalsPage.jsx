import { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../api/client.js';
import { EmptyState, ErrorState, Pagination, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { usePaginatedQuery } from '../hooks/usePaginatedQuery.js';
import './workflow.css';

const EMPTY_FORM = {
  name: '',
  licenseNo: '',
  city: '',
  address: '',
  lat: '31.5204',
  lng: '74.3587',
  phone: '',
};

export function AdminHospitalsPage() {
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const {
    items: hospitals,
    meta,
    isLoading,
    error,
    setPage,
    search,
    setSearch,
    refetch,
  } = usePaginatedQuery('/hospitals', {}, 15);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.post('/hospitals', {
        ...form,
        lat: Number(form.lat),
        lng: Number(form.lng),
      });
      toast.success(`Partner hospital ${form.name} added.`);
      setForm(EMPTY_FORM);
      setFormOpen(false);
      await refetch();
    } catch (err) {
      toast.error(extractApiErrorMessage(err), 'Create hospital failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (hospital) => {
    try {
      await apiClient.delete(`/hospitals/${hospital.id}`);
      toast.success(`${hospital.name} marked inactive.`);
      await refetch();
    } catch (err) {
      toast.error(extractApiErrorMessage(err), 'Cannot deactivate hospital');
    }
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">Regulatory Admin · Facilities</span>
          <h1 className="page-title">Partner Hospitals</h1>
          <p className="page-subtitle">
            Register verified tertiary care pharmacies. Deactivation is blocked (409) whenever open
            emergency loans exist.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setFormOpen(true)}
          >
            <Plus size={14} /> Add Hospital
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-search">
          <Search size={15} className="filter-search-icon" />
          <input
            className="input"
            placeholder="Search hospital name, city, or license…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : hospitals.length === 0 ? (
        <EmptyState eyebrow="Empty" title="No hospitals found" />
      ) : (
        <>
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Hospital</th>
                  <th>License #</th>
                  <th>City</th>
                  <th>Coordinates</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{h.name}</div>
                      <div className="eyebrow" style={{ marginTop: 2 }}>
                        {h.phone}
                      </div>
                    </td>
                    <td className="mono">{h.licenseNo}</td>
                    <td>{h.city}</td>
                    <td className="mono muted" style={{ fontSize: 11.5 }}>
                      {Number(h.lat).toFixed(3)}, {Number(h.lng).toFixed(3)}
                    </td>
                    <td>
                      <StatusStamp status={h.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {h.isActive && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeactivate(h)}
                        >
                          Deactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {formOpen && (
        <div className="modal-backdrop" onClick={() => setFormOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="serif" style={{ fontSize: '1.8rem', margin: 0 }}>
                Register hospital
              </h2>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setFormOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={handleCreate}
              style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}
            >
              <div className="field">
                <label className="field-label">Facility Name</label>
                <input
                  required
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-grid-2">
                <div className="field">
                  <label className="field-label">License Number</label>
                  <input
                    required
                    className="input mono"
                    value={form.licenseNo}
                    onChange={(e) => setForm({ ...form, licenseNo: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="field-label">City</label>
                  <input
                    required
                    className="input"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label className="field-label">Address</label>
                <input
                  required
                  className="input"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="form-grid-2">
                <div className="field">
                  <label className="field-label">Latitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    className="input mono"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label className="field-label">Longitude</label>
                  <input
                    required
                    type="number"
                    step="any"
                    className="input mono"
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label className="field-label">Emergency Desk Phone</label>
                <input
                  required
                  className="input mono"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-sm" onClick={() => setFormOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Saving…' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
