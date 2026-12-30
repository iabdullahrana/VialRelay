import { useState } from 'react';
import { Lock, Plus, Search, X } from 'lucide-react';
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

function getInitials(name = '') {
  return name
    .replace(/^(Dr\.|Mr\.|Ms\.)\s*/i, '')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();
}

function getPasswordStrength(pw = '') {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}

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

  const admins = users.filter((u) => u.role === 'NETWORK_ADMIN');
  const hospitalUsers = users.filter((u) => u.role !== 'NETWORK_ADMIN');
  const adminsCount = admins.length;
  const pharmaCount = hospitalUsers.length;
  const inactiveCount = hospitalUsers.filter((u) => !u.isActive).length;
  const pwStrength = getPasswordStrength(form.password);
  const pwColor =
    pwStrength >= 4 ? 'var(--sage)' : pwStrength >= 2 ? 'var(--amber)' : 'var(--vermilion)';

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
      toast.success(
        `${acct.email} ${acct.isActive ? 'deactivated — refresh sessions revoked.' : 'reactivated.'}`,
      );
      await refetch();
    } catch (err) {
      toast.error(extractApiErrorMessage(err), 'Update failed');
    }
  };

  return (
    <section className="vr-enter">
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

      {/* Role Summary Strip */}
      <div className="mini-stat-strip" aria-label="Role summary">
        <span className="mono">
          <strong>{adminsCount}</strong> <span className="muted">NETWORK ADMINS</span>
        </span>
        <span className="mono">
          <strong>{pharmaCount}</strong> <span className="muted">PHARMACISTS</span>
        </span>
        <span className="mono">
          <strong>{inactiveCount}</strong> <span className="muted">INACTIVE</span>
        </span>
        <span className="eyebrow" style={{ marginLeft: 'auto' }}>
          ADMIN: ALL · AUDIT · USERS &nbsp;|&nbsp; PHARMACIST: OWN HOSPITAL
        </span>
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
      ) : hospitalUsers.length === 0 ? (
        <EmptyState eyebrow="Empty" title="No hospital accounts match your search" />
      ) : (
        <>
          {admins.length > 0 && (
            <div
              className="panel-framed"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 16,
                padding: '12px 16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="eyebrow">Protected Regulators</span>
                {admins.map((adminAcct) => (
                  <span
                    key={adminAcct.id}
                    className="mono"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11.5,
                      padding: '4px 10px',
                      border: '1px solid var(--hairline-strong)',
                      borderRadius: 'var(--radius-xs)',
                      background: 'var(--paper-sunken)',
                    }}
                  >
                    <Lock size={11} />
                    {adminAcct.email}
                  </span>
                ))}
              </div>
              <span className="eyebrow" style={{ color: 'var(--sage)' }}>
                Cannot be deactivated
              </span>
            </div>
          )}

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
                {hospitalUsers.map((acct) => (
                  <tr key={acct.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="avatar-monogram" aria-hidden="true">
                          {getInitials(acct.fullName)}
                        </span>
                        <span style={{ fontWeight: 500 }}>{acct.fullName}</span>
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {acct.email}
                    </td>
                    <td>
                      <StatusStamp status="OK" label={acct.role.replace('_', ' ')} />
                    </td>
                    <td>{acct.hospital?.name || <span className="muted">Unassigned</span>}</td>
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
          <div className="modal-sheet vr-enter" onClick={(e) => e.stopPropagation()}>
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
                <div className="pw-meter" aria-hidden="true">
                  {[1, 2, 3, 4].map((seg) => (
                    <span
                      key={seg}
                      className="pw-seg"
                      style={{
                        background: seg <= pwStrength ? pwColor : 'var(--hairline)',
                      }}
                    />
                  ))}
                </div>
              </div>
              <div className="field">
                <label className="field-label">Role</label>
                <div className="seg-control">
                  {['PHARMACIST', 'NETWORK_ADMIN'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`seg-btn ${form.role === r ? 'seg-active-cobalt' : ''}`}
                      onClick={() => setForm({ ...form, role: r })}
                    >
                      {r.replace('_', ' ')}
                    </button>
                  ))}
                </div>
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
              <span className="eyebrow" style={{ fontSize: 9.5, marginTop: 2 }}>
                Passwords are hashed with bcrypt (cost 12). Refresh sessions revoke on deactivation.
              </span>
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
