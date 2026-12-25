import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerMaintenance, createMaintenanceTicket, resolveTicket, getOwnerStations } from '../../api/owner';
import { LoadingState, EmptyState } from '../../components/ui';
import SelectMenu from '../../components/SelectMenu';
import { IconMaintenance, IconCheck, IconPlus } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open', color: 'var(--vw-danger)' },
  { value: 'assigned', label: 'Assigned', color: 'var(--vw-info)' },
  { value: 'in_progress', label: 'In Progress', color: 'var(--vw-success)' },
  { value: 'resolved', label: 'Resolved', color: 'var(--vw-muted)' },
];

const PRIORITY_FILTERS = [
  { value: '', label: 'All priorities' },
  { value: 'low', label: 'Low', color: 'var(--vw-muted)' },
  { value: 'medium', label: 'Medium', color: 'var(--vw-info)' },
  { value: 'high', label: 'High', color: 'var(--vw-warning)' },
  { value: 'critical', label: 'Critical', color: 'var(--vw-danger)' },
];

const ISSUE_TYPES = ['Hardware', 'Software', 'Connectivity', 'Electrical', 'Other'];

const EMPTY_FORM = {
  station: '',
  charger_type: 'ccs',
  title: '',
  description: '',
  issue_type: 'Hardware',
  priority: 'medium',
  estimated_cost: '',
};

const CHARGER_TYPES = [
  { value: 'ccs', label: 'CCS' },
  { value: 'chademo', label: 'CHAdeMO' },
  { value: 'type2', label: 'Type 2' },
  { value: 'tesla', label: 'Tesla' },
  { value: 'type1', label: 'Type 1' },
];

export default function OwnerMaintenancePage() {
  const {t, tf, dir, tl} = useUi();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'maintenance', statusFilter, priorityFilter],
    queryFn: () => getOwnerMaintenance({
      status: statusFilter || undefined,
      priority: priorityFilter || undefined,
    }).then((r) => r.data),
  });

  const { data: stationsData } = useQuery({
    queryKey: ['owner', 'stations'],
    queryFn: () => getOwnerStations().then((r) => r.data),
  });

  const stations = stationsData?.results || [];

  const createMutation = useMutation({
    mutationFn: createMaintenanceTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'maintenance'] });
      setShowForm(false);
      setForm(EMPTY_FORM);
    },
  });

  const resolveMutation = useMutation({
    mutationFn: resolveTicket,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'maintenance'] }),
  });

  const tickets = data?.results || [];

  const canSubmit = form.station && form.title.trim();

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            <IconMaintenance size={20} /> {t('Maintenance')}
            <span className="vw-map-count">{data?.count ?? tickets.length}</span>
          </h1>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? t('Cancel') : <><IconPlus size={14} /> {t('New Ticket')}</>}
        </button>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ minWidth: 190 }}>
          <SelectMenu
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTERS}
            placeholder={t('All statuses')}
            searchable={false}
          />
        </div>
        <div style={{ minWidth: 180 }}>
          <SelectMenu
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={PRIORITY_FILTERS}
            placeholder={t('All priorities')}
            searchable={false}
          />
        </div>
      </div>

      {showForm && (
        <div className="vw-card vw-staff-form-card" style={{ marginBottom: 20 }}>
          <div className="vw-card-body">
            <h4 style={{ marginTop: 0 }}>{t('Report an issue')}</h4>
            <div className="vw-staff-form-grid">
              <div className="vw-form-group">
                <label className="vw-label">{t('Station *')}</label>
                <select
                  className={`vw-input ${!form.station ? 'vw-input-error' : ''}`}
                  value={form.station}
                  onChange={(e) => setForm({ ...form, station: e.target.value, connector: '' })}
                >
                  <option value="">{t('Select station')}</option>
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>{tl(s.name)}</option>
                  ))}
                </select>
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Charger type *')}</label>
                <select
                  className="vw-input"
                  value={form.charger_type}
                  onChange={(e) => setForm({ ...form, charger_type: e.target.value })}
                >
                  {CHARGER_TYPES.map((ct) => (
                    <option key={ct.value} value={ct.value}>{ct.label}</option>
                  ))}
                </select>
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Issue type')}</label>
                <select
                  className="vw-input"
                  value={form.issue_type}
                  onChange={(e) => setForm({ ...form, issue_type: e.target.value })}
                >
                  {ISSUE_TYPES.map((type) => <option key={type} value={type}>{t(type)}</option>)}
                </select>
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Priority')}</label>
                <select
                  className="vw-input"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                >
                  {PRIORITY_FILTERS.filter((p) => p.value).map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="vw-form-group" style={{ marginTop: 12 }}>
              <label className="vw-label">{t('Title *')}</label>
              <input
                className={`vw-input ${!form.title.trim() ? 'vw-input-error' : ''}`}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t('Brief summary of the problem')}
              />
            </div>
            <div className="vw-form-group">
              <label className="vw-label">{t('Description')}</label>
              <textarea
                className="vw-textarea"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={t('What exactly is happening?')}
              />
            </div>
            <div className="vw-form-group" style={{ maxWidth: 220 }}>
              <label className="vw-label">{t('Estimated cost ($)')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="vw-input"
                value={form.estimated_cost}
                onChange={(e) => setForm({ ...form, estimated_cost: e.target.value })}
                placeholder="0.00"
              />
            </div>

            {createMutation.isError && (
              <div className="vw-alert vw-alert-danger" style={{ marginTop: 10 }}>
                {createMutation.error?.response?.data?.detail || 'Failed to create ticket.'}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setShowForm(false)}>{t('Cancel')}</button>
              <button
                className="vw-btn vw-btn-primary vw-btn-sm"
                onClick={() => createMutation.mutate({
                  ...form,
                  station: Number(form.station),
                  charger_type: form.charger_type,
                  estimated_cost: form.estimated_cost || 0,
                })}
                disabled={!canSubmit || createMutation.isPending}
              >
                {createMutation.isPending ? 'Submitting…' : 'Submit Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? <LoadingState /> : tickets.length === 0 ? (
        <div className="vw-card">
          <EmptyState title={t('No maintenance tickets')} description={t('Tickets you report will appear here.')} />
        </div>
      ) : (
        <div className="vw-stations-grid">
          {tickets.map((ticket) => (
            <div key={ticket.id} className="vw-card">
              <div className="vw-card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, gap: 8 }}>
                  <h6 className="vw-card-title" style={{ margin: 0 }}>{tl(ticket.title)}</h6>
                  <span className={`vw-st-pill pr-${ticket.priority}`}>
                    <i />
                    {t('status.' + ticket.priority)}
                  </span>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)', marginBottom: 8 }}>
                  {tl(ticket.station_name)} · {tf('Charger #{n}', { n: ticket.connector })}
                </div>
                {tl(ticket.description) && <p style={{ fontSize: '0.85rem', margin: '0 0 8px' }}>{tl(ticket.description)}</p>}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`vw-st-pill mt-${ticket.status}`}>
                    <i />
                    {t(STATUS_FILTERS.find((f) => f.value === ticket.status)?.label || ticket.status)}
                  </span>
                  {ticket.status !== 'resolved' && ticket.status !== 'cancelled' && (
                    <button
                      className="vw-action-circle is-success"
                      onClick={() => resolveMutation.mutate(ticket.id)}
                      disabled={resolveMutation.isPending}
                      title={t('Mark as resolved')}
                    >
                      <IconCheck size={15} />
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
