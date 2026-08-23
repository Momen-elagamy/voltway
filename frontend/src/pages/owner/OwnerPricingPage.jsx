import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerPricing, createOwnerPricing, deleteOwnerPricing } from '../../api/owner';
import { LoadingState, EmptyState } from '../../components/ui';
import { IconPricing, IconPlus, IconTrash } from '../../components/icons';
import { useForm } from 'react-hook-form';

export default function OwnerPricingPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'pricing'],
    queryFn: () => getOwnerPricing().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: createOwnerPricing,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['owner', 'pricing'] }); setShowForm(false); reset(); },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOwnerPricing,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'pricing'] }),
  });

  const rules = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title"><IconPricing size={20} /> Pricing</h1>
          <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : <><IconPlus size={14} /> Add Rule</>}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="vw-card" style={{ marginBottom: 24 }}>
          <div className="vw-card-body">
            <form onSubmit={handleSubmit((v) => createMutation.mutate(v))}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16, alignItems: 'end' }}>
                <div>
                  <label className="vw-label">Name</label>
                  <input className={`vw-input ${errors.name ? 'vw-input-error' : ''}`} {...register('name', { required: true })} placeholder="e.g. Base Rate" />
                </div>
                <div>
                  <label className="vw-label">Type</label>
                  <select className="vw-select" {...register('pricing_type')}>
                    <option value="base">Base</option>
                    <option value="peak">Peak</option>
                    <option value="weekend">Weekend</option>
                    <option value="off_peak">Off-Peak</option>
                  </select>
                </div>
                <div>
                  <label className="vw-label">$/kWh</label>
                  <input type="number" step="0.0001" className={`vw-input ${errors.price_per_kwh ? 'vw-input-error' : ''}`} {...register('price_per_kwh', { required: true })} />
                </div>
                <div>
                  <label className="vw-label">Idle $/min</label>
                  <input type="number" step="0.0001" className="vw-input" defaultValue="0" {...register('idle_fee_per_minute')} />
                </div>
                <div>
                  <label className="vw-label">Station ID</label>
                  <input type="number" className={`vw-input ${errors.station ? 'vw-input-error' : ''}`} {...register('station', { required: true })} />
                </div>
                <div>
                  <button type="submit" className="vw-btn vw-btn-primary" disabled={createMutation.isPending} style={{ width: '100%' }}>Save</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {isLoading ? <LoadingState /> : rules.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No pricing rules configured" />
        </div>
      ) : (
        <div className="vw-stations-grid">
          {rules.map((r) => (
            <div key={r.id} className="vw-card">
              <div className="vw-card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <h6 className="vw-card-title" style={{ margin: 0 }}>{r.name}</h6>
                  <span className="vw-badge" style={{ background: 'var(--vw-bg)', color: 'var(--vw-text)' }}>{r.pricing_type}</span>
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--vw-primary)', marginBottom: 4 }}>${Number(r.price_per_kwh).toFixed(4)}/kWh</div>
                {Number(r.idle_fee_per_minute) > 0 && <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)' }}>${Number(r.idle_fee_per_minute).toFixed(4)}/min idle fee</div>}
                {Number(r.session_fee) > 0 && <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)' }}>${Number(r.session_fee).toFixed(2)} session fee</div>}
                <button className="vw-btn vw-btn-outline vw-btn-sm vw-btn-danger" style={{ marginTop: 12 }} onClick={() => deleteMutation.mutate(r.id)}>
                  <IconTrash size={14} /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
