import { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../api/client.js';
import { EmptyState, ErrorState, Pagination, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePaginatedQuery } from '../hooks/usePaginatedQuery.js';
import './workflow.css';

const EMPTY_USER = {
  fullName: '',
  email: '',
  password: '',
  role: 'PHARMACIST',
  hospitalId: '',
};

export function AdminUsersPage() {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_USER);
  const [saving, setSaving] = useState(false);

  const { data: hospitalsResp } = useApi('/hospitals?limit=100');
  const hospitals = hospitalsResp?.data ?? [];

  const {
    items: users,
    meta,
    isLoading,
    error,
    setPage,
    search,
    setSearch,
    refetch,
  } = usePaginatedQuery('/users', {}, 20);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.post('/users', {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        hospitalId: form.role === 'PHARMACIST' ? form.hospitalId : null,
      });
      toast.success(`Account created for ${form.email}`);
      setForm(EMPTY_USER);
      setModalOpen(false);
      await refetch();
    } catch (err) {
      toast.error(extractApiErrorMessage(err), 'Provisioning failed');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (acct) => {
    try {
      await apiClient.patch(`/users/${acct.id}`, { isActive: !acct.isActive });
      toast.success(`${acct.email} ${acct.isActive ? 'deactivated' : 'reactivated'}.`);
      await refetch();
    } catch (err) {
      toast.error(extractApiErrorMessage(err), 'Update failed');
    }
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <span className="eyebrow">Regulatory Admin · Access Control</span>
          <h1 className="page-title">Accounts &amp; Roles</h1>
          <p className="page-subtitle">
            Provision pharmacist accounts scoped to a partner hospital or grant NETWORK_ADMIN
            regulator clearance.
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={14} /> Provision User
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-search">
          <Search size={15} className="filter-search-icon" />
          <input
            className="input"
            placeholder="Search full name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : users.length === 0 ? (
        <EmptyState eyebrow="Empty" title="No accounts match your search" />
      ) : (
        <>
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Hospital</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((acct) => (
                  <tr key={acct.id}>
                    <td style={{ fontWeight: 500 }}>{acct.fullName}</td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {acct.email}
                    </td>
                    <td>
                      <StatusStamp
                        status={acct.role === 'NETWORK_ADMIN' ? 'REQUESTED' : 'OK'}
                        label={acct.role.replace('_', ' ')}
                      />
                    </td>
                    <td>{acct.hospital?.name || <span className="muted">All facilities</span>}</td>
                    <td>
                      <StatusStamp status={acct.isActive ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${acct.isActive ? 'btn-danger' : 'btn-sage'}`}
                        onClick={() => toggleActive(acct)}
                      >
                        {acct.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="serif" style={{ fontSize: '1.8rem', margin: 0 }}>
                Provision account
              </h2>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={handleCreate}
              style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}
            >
              <div className="field">
                <label className="field-label">Full Name</label>
                <input
                  required
                  className="input"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">Work Email</label>
                <input
                  required
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">Initial Password (min 8 chars)</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  className="input"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="field">
                <label className="field-label">Role</label>
                <select
                  className="select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="PHARMACIST">PHARMACIST</option>
                  <option value="NETWORK_ADMIN">NETWORK_ADMIN</option>
                </select>
              </div>
              {form.role === 'PHARMACIST' && (
                <div className="field">
                  <label className="field-label">Assigned Hospital</label>
                  <select
                    required
                    className="select"
                    value={form.hospitalId}
                    onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
                  >
                    <option value="">Select hospital…</option>
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.city})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Provisioning…' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
