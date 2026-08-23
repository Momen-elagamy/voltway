import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { getOwnerMaintenance, createMaintenanceTicket, resolveTicket, getOwnerStations } from '../../api/owner';
import { LoadingState, EmptyState, StatusBadge, Badge } from '../../components/ui';
import { IconMaintenance, IconCheck, IconPlus } from '../../components/icons';

const PRIORITY_VARIANT = { low: 'muted', medium: 'warning', high: 'danger', critical: 'danger' };

export default function OwnerMaintenancePage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'maintenance', statusFilter],
    queryFn: () => getOwnerMaintenance({ status: statusFilter || undefined }).then((r) => r.data),
  });

  const { data: stationsData } = useQuery({
    queryKey: ['owner', 'stations'],
    queryFn: () => getOwnerStations().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: createMaintenanceTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'maintenance'] });
      setShowForm(false);
      reset();
    },
  });

  const resolveMutation = useMutation({
    mutationFn: resolveTicket,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'maintenance'] }),
  });

  const tickets = data?.results || [];
  const stations = stationsData?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title"><IconMaintenance size={20} /> Maintenance</h1>
          <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : <><IconPlus size={14} /> New Ticket</>}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="vw-card" style={{ marginBottom: 24 }}>
          <div className="vw-card-body">
            <h4 style={{ marginBottom: 16 }}>Report Issue</h4>
            <form onSubmit={handleSubmit((v) => createMutation.mutate(v))}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="vw-form-group">
                  <label className="vw-label">Station *</label>
                  <select className={`vw-input ${errors.station ? 'vw-input-error' : ''}`} {...register('station', { required: true })}>
                    <option value="">Select station</option>
                    {stations.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="vw-form-group">
                  <label className="vw-label">Connector ID *</label>
                  <input type="number" className={`vw-input ${errors.connector ? 'vw-input-error' : ''}`} {...register('connector', { required: true })} placeholder="Connector ID" />
                </div>
              </div>
              <div className="vw-form-group">
                <label className="vw-label">Title *</label>
                <input className={`vw-input ${errors.title ? 'vw-input-error' : ''}`} {...register('title', { required: true })} placeholder="Brief description of the issue" />
              </div>
              <div className="vw-form-group">
                <label className="vw-label">Description</label>
                <textarea className="vw-textarea" rows={3} {...register('description')} placeholder="Detailed description..." />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="vw-form-group">
                  <label className="vw-label">Issue Type</label>
                  <input className="vw-input" {...register('issue_type')} placeholder="e.g. Hardware, Software" />
                </div>
                <div className="vw-form-group">
                  <label className="vw-label">Priority</label>
                  <select className="vw-select" {...register('priority')}>
                    <option value="low">Low</option>
                    <option value="medium" selected>Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              <div className="vw-form-group">
                <label className="vw-label">Estimated Cost</label>
                <input type="number" step="0.01" className="vw-input" {...register('estimated_cost')} placeholder="0.00" />
              </div>
              {createMutation.isError && (
                <div className="vw-alert vw-alert-danger" style={{ marginBottom: 16 }}>
                  {createMutation.error?.response?.data?.detail || 'Failed to create ticket.'}
                </div>
              )}
              <button type="submit" className="vw-btn vw-btn-primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['', 'open', 'assigned', 'in_progress', 'resolved'].map((s) => (
          <button key={s} className={`vw-btn vw-btn-sm ${statusFilter === s ? 'vw-btn-primary' : 'vw-btn-outline'}`} onClick={() => setStatusFilter(s)}>
            {s ? s.replace('_', ' ') : 'All'}
          </button>
        ))}
      </div>

      {isLoading ? <LoadingState /> : tickets.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No maintenance tickets" />
        </div>
      ) : (
        <div className="vw-stations-grid">
          {tickets.map((t) => (
            <div key={t.id} className="vw-card">
              <div className="vw-card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <h6 className="vw-card-title" style={{ margin: 0 }}>{t.title}</h6>
                  <Badge variant={PRIORITY_VARIANT[t.priority] || 'default'}>{t.priority}</Badge>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)', marginBottom: 8 }}>{t.station_name} · Charger #{t.connector}</div>
                {t.description && <p style={{ fontSize: '0.85rem', margin: '0 0 8px' }}>{t.description}</p>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <StatusBadge status={t.status} />
                  {t.status !== 'resolved' && t.status !== 'cancelled' && (
                    <button className="vw-btn vw-btn-sm vw-btn-primary" onClick={() => resolveMutation.mutate(t.id)}>
                      <IconCheck size={14} /> Resolve
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
