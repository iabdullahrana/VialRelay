import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Lock, Minus, Plus, Save } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../api/client.js';
import { Barcode } from '../components/ui/Barcode.jsx';
import { ExpiryRibbon } from '../components/ui/ExpiryRibbon.jsx';
import { ErrorState, TableSkeleton } from '../components/ui/StateViews.jsx';
import { StatusStamp } from '../components/ui/StatusStamp.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { useExpiryCountdown } from '../hooks/useExpiryCountdown.js';
import './pages.css';

const batchSchema = z.object({
  drugId: z.string().uuid('Select a biologic from the catalog'),
  hospitalId: z.string().optional(),
  lotNumber: z.string().min(2, 'Lot number is required').max(64),
  expiryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format')
    .refine((val) => {
      const today = new Date().toISOString().slice(0, 10);
      return val >= today;
    }, 'Expiry date cannot be in the past'),
  unitsAvailable: z.coerce
    .number()
    .int('Units must be a whole number')
    .min(0, 'Units cannot be negative'),
  storageBay: z.string().max(64).optional(),
});

export function BatchFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();
  const toast = useToast();

  const { data: drugsResp } = useApi('/drugs?limit=100');
  const { data: hospitalsResp } = useApi(isAdmin ? '/hospitals?limit=100' : null, {
    immediate: isAdmin,
  });
  const {
    data: existingBatch,
    isLoading: loadingBatch,
    error: batchError,
    refetch,
  } = useApi(isEdit ? `/batches/${id}` : null, { immediate: isEdit });

  const drugs = drugsResp?.data ?? [];
  const hospitals = hospitalsResp?.data ?? [];

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      drugId: '',
      hospitalId: user?.hospitalId || '',
      lotNumber: '',
      expiryDate: '',
      unitsAvailable: 10,
      storageBay: '',
    },
  });

  useEffect(() => {
    if (existingBatch) {
      reset({
        drugId: existingBatch.drugId,
        hospitalId: existingBatch.hospitalId,
        lotNumber: existingBatch.lotNumber,
        expiryDate: String(existingBatch.expiryDate).slice(0, 10),
        unitsAvailable: existingBatch.unitsAvailable,
        storageBay: existingBatch.storageBay || '',
      });
    }
  }, [existingBatch, reset]);

  const wDrugId = watch('drugId');
  const wLot = watch('lotNumber');
  const wExpiry = watch('expiryDate');
  const wUnits = watch('unitsAvailable');
  const wBay = watch('storageBay');
  const selectedDrug = drugs.find((d) => d.id === wDrugId);
  const previewExpiry = useExpiryCountdown(wExpiry);

  const onSubmit = async (values) => {
    try {
      if (isEdit) {
        const res = await apiClient.patch(`/batches/${id}`, {
          lotNumber: values.lotNumber.trim(),
          expiryDate: values.expiryDate,
          unitsAvailable: values.unitsAvailable,
          storageBay: values.storageBay?.trim() || null,
        });
        toast.success(`Lot ${res.data.lotNumber} updated and logged in audit trail.`);
        navigate(`/inventory/${id}`);
      } else {
        const payload = {
          drugId: values.drugId,
          lotNumber: values.lotNumber.trim(),
          expiryDate: values.expiryDate,
          unitsAvailable: values.unitsAvailable,
          storageBay: values.storageBay?.trim() || undefined,
        };
        if (isAdmin && values.hospitalId) {
          payload.hospitalId = values.hospitalId;
        }
        const res = await apiClient.post('/batches', payload);
        toast.success(`Lot ${res.data.lotNumber} recorded into inventory.`);
        navigate(`/inventory/${res.data.id}`);
      }
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractApiErrorMessage(err);
      if (status === 409) {
        setError('lotNumber', { message: msg });
      } else {
        toast.error(msg, 'Unable to save lot');
      }
    }
  };

  if (isEdit && loadingBatch) return <TableSkeleton rows={4} />;
  if (isEdit && batchError) return <ErrorState message={batchError} onRetry={refetch} />;

  return (
    <section className="vr-enter">
      <div style={{ marginBottom: 16 }}>
        <Link to={isEdit ? `/inventory/${id}` : '/inventory'} className="btn btn-sm btn-ghost">
          <ArrowLeft size={14} /> Back to {isEdit ? 'label card' : 'inventory ledger'}
        </Link>
      </div>

      <div className="page-head">
        <div>
          <span className="eyebrow">{isEdit ? 'Inventory · Update' : 'Inventory · Intake'}</span>
          <h1 className="page-title">{isEdit ? 'Edit biologic lot' : 'Log new biologic batch'}</h1>
          <p className="page-subtitle">
            Every creation and stock adjustment is committed inside a PostgreSQL transaction with an
            atomic audit record.
          </p>
        </div>
      </div>

      <div className="form-preview-grid">
        <form className="ledger-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="field">
            <label
              htmlFor="batch-drug"
              className="field-label"
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              Biologic Product {isEdit && <Lock size={11} />}
            </label>
            <select
              id="batch-drug"
              className={`select ${errors.drugId ? 'input-error' : ''}`}
              disabled={isEdit}
              {...register('drugId')}
            >
              <option value="">Select biologic…</option>
              {drugs.map((drug) => (
                <option key={drug.id} value={drug.id}>
                  {drug.genericName} ({drug.code})
                </option>
              ))}
            </select>
            {errors.drugId && <span className="field-error">{errors.drugId.message}</span>}
          </div>

          {isAdmin && !isEdit && (
            <div className="field">
              <label htmlFor="batch-hospital" className="field-label">
                Hospital Facility
              </label>
              <select id="batch-hospital" className="select" {...register('hospitalId')}>
                <option value="">Select partner hospital…</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} — {h.city}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="batch-lot" className="field-label">
                Manufacturer Lot Number
              </label>
              <input
                id="batch-lot"
                className={`input mono ${errors.lotNumber ? 'input-error' : ''}`}
                placeholder="VR-ASV-26901"
                {...register('lotNumber')}
              />
              {errors.lotNumber && <span className="field-error">{errors.lotNumber.message}</span>}
            </div>

            <div className="field">
              <label htmlFor="batch-expiry" className="field-label">
                Expiration Date
              </label>
              <input
                id="batch-expiry"
                type="date"
                className={`input mono ${errors.expiryDate ? 'input-error' : ''}`}
                {...register('expiryDate')}
              />
              {errors.expiryDate && (
                <span className="field-error">{errors.expiryDate.message}</span>
              )}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="batch-units" className="field-label">
                Units Available
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn"
                  style={{ width: 38, padding: 0, height: 38 }}
                  aria-label="Decrease units"
                  onClick={() =>
                    setValue('unitsAvailable', Math.max(0, Number(wUnits || 0) - 1), {
                      shouldValidate: true,
                    })
                  }
                >
                  <Minus size={14} />
                </button>
                <input
                  id="batch-units"
                  type="number"
                  min="0"
                  className={`input mono ${errors.unitsAvailable ? 'input-error' : ''}`}
                  style={{ textAlign: 'center' }}
                  {...register('unitsAvailable')}
                />
                <button
                  type="button"
                  className="btn"
                  style={{ width: 38, padding: 0, height: 38 }}
                  aria-label="Increase units"
                  onClick={() =>
                    setValue('unitsAvailable', Number(wUnits || 0) + 1, { shouldValidate: true })
                  }
                >
                  <Plus size={14} />
                </button>
              </div>
              {errors.unitsAvailable && (
                <span className="field-error">{errors.unitsAvailable.message}</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="batch-bay" className="field-label">
                Cold-Chain Storage Bay
              </label>
              <input
                id="batch-bay"
                className="input mono"
                placeholder="COLD-A2"
                {...register('storageBay')}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, paddingTop: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              <Save size={14} />{' '}
              {isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create batch'}
            </button>
            <Link to={isEdit ? `/inventory/${id}` : '/inventory'} className="btn">
              Cancel
            </Link>
          </div>
        </form>

        {/* Sticky Live Label Preview */}
        <aside className="live-preview-card" aria-label="Live vial label preview">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="eyebrow">Live Label Preview</span>
            {wExpiry && (
              <StatusStamp
                status={previewExpiry.status}
                label={
                  previewExpiry.status === 'CRITICAL' ? 'CRITICAL EXPIRY' : previewExpiry.status
                }
              />
            )}
          </div>
          <div
            className="serif"
            style={{ fontSize: '1.6rem', lineHeight: 1.08, margin: '10px 0 8px' }}
          >
            {selectedDrug?.genericName || 'Select a biologic'}
          </div>
          <div
            className="mono muted"
            style={{
              fontSize: 11.5,
              display: 'flex',
              justifyContent: 'space-between',
              padding: '8px 0',
              borderTop: '1px solid var(--hairline)',
              borderBottom: '1px solid var(--hairline)',
            }}
          >
            <span>LOT {wLot?.trim().toUpperCase() || 'PENDING'}</span>
            <span>{wBay?.trim().toUpperCase() || 'BAY TBD'}</span>
          </div>
          <div style={{ margin: '12px 0' }}>
            <span className="eyebrow">Units</span>
            <div className="serif" style={{ fontSize: '2.2rem', lineHeight: 1 }}>
              {Number(wUnits) >= 0 ? wUnits : 0}{' '}
              <span className="eyebrow" style={{ verticalAlign: 'middle' }}>
                {selectedDrug?.unitLabel || 'vial'}(s)
              </span>
            </div>
          </div>
          {wExpiry && (
            <div style={{ marginBottom: 14 }}>
              <ExpiryRibbon expiryDate={wExpiry} />
            </div>
          )}
          <Barcode value={wLot?.trim().toUpperCase() || 'VR-PREVIEW'} height={28} />
        </aside>
      </div>
    </section>
  );
}
