import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { getOwnerChargers, createStationCharger, updateOwnerCharger, deleteOwnerCharger, getOwnerStations } from '../../api/owner';
import SelectMenu from '../../components/SelectMenu';
import { IconPlus, IconTrash } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'available', label: 'Available', color: 'var(--vw-success)' },
  { value: 'occupied', label: 'Occupied', color: 'var(--vw-warning)' },
  { value: 'offline', label: 'Offline', color: 'var(--vw-muted)' },
  { value: 'maintenance', label: 'Maintenance', color: 'var(--vw-warning)' },
];

export default function OwnerChargersPage() {
  const {t, tf, dir, tl} = useUi();
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['owner', 'chargers', statusFilter],
    queryFn: () => getOwnerChargers(statusFilter ? { status: statusFilter } : {}).then((r) => r.data),
  });

  const { data: stationsData } = useQuery({
    queryKey: ['owner', 'stations'],
    queryFn: () => getOwnerStations().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: ({ stationId, ...rest }) => createStationCharger(stationId, rest),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'chargers'] });
      setShowForm(false);
      reset();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...rest }) => updateOwnerCharger(id, rest),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'chargers'] });
      setEditTarget(null);
      reset();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOwnerCharger,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'chargers'] });
      setConfirmDelete(null);
    },
  });

  const chargers = data?.results || [];
  const stations = stationsData?.results || [];

  const startEdit = (charger) => {
    setEditTarget(charger);
    setShowForm(false);
    setValue('station', charger.station);
    setValue('connector_type', charger.connector_type);
    setValue('power_kw', charger.power_kw);
    setValue('price_per_kwh', charger.price_per_kwh);
  };

  const onSubmit = (values) => {
    if (editTarget) {
      updateMutation.mutate({ id: editTarget.id, ...values });
    } else {
      createMutation.mutate({ stationId: values.station, connector_type: values.connector_type, power_kw: values.power_kw, price_per_kwh: values.price_per_kwh });
    }
  };

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            {t('Chargers')}
            <span className="vw-map-count">{data?.count ?? chargers.length}</span>
          </h1>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ minWidth: 180 }}>
              <SelectMenu
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_FILTERS}
                placeholder={t('All statuses')}
                searchable={false}
              />
            </div>
            <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => { setShowForm(!showForm); setEditTarget(null); reset(); }}>
              {showForm ? t('Cancel') : <><IconPlus size={14} /> {t('Add Charger')}</>}
            </button>
          </div>
        </div>
      </div>

      {(showForm || editTarget) && (
        <div className="vw-card" style={{ marginBottom: 24 }}>
          <div className="vw-card-body">
            <h4 style={{ marginBottom: 16 }}>{editTarget ? 'Edit Charger' : t('Add Charger')}</h4>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, alignItems: 'end' }}>
                {!editTarget && (
                  <div>
                    <label className="vw-label">{t('Station *')}</label>
                    <select className={`vw-input ${errors.station ? 'vw-input-error' : ''}`} {...register('station', { required: true })}>
                      <option value="">{t('Select station')}</option>
                      {stations.map((s) => (
                        <option key={s.id} value={s.id}>{tl(s.name)}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="vw-label">{t('Connector Type *')}</label>
                  <select className={`vw-input ${errors.connector_type ? 'vw-input-error' : ''}`} {...register('connector_type', { required: true })}>
                    <option value="CCS">CCS</option>
                    <option value="CHAdeMO">CHAdeMO</option>
                    <option value="Type2">Type 2</option>
                    <option value="Tesla">Tesla</option>
                    <option value="Type1">Type 1</option>
                  </select>
                </div>
                <div>
                  <label className="vw-label">{t('Power (kW) *')}</label>
                  <input type="number" step="0.01" className={`vw-input ${errors.power_kw ? 'vw-input-error' : ''}`} {...register('power_kw', { required: true })} />
                </div>
                <div>
                  <label className="vw-label">{t('Price ($/kWh) *')}</label>
                  <input type="number" step="0.0001" className={`vw-input ${errors.price_per_kwh ? 'vw-input-error' : ''}`} {...register('price_per_kwh', { required: true })} />
                </div>
                <div>
                  <button type="submit" className="vw-btn vw-btn-primary" disabled={createMutation.isPending || updateMutation.isPending} style={{ width: '100%' }}>
                    {editTarget ? 'Update' : 'Create'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : chargers.length === 0 ? (
        <div className="vw-card">
          <EmptyState
            title={t('No chargers found')}
            action={<Link to="/owner/stations" className="vw-btn vw-btn-primary vw-btn-sm">{t('Go to Stations')}</Link>}
          />
        </div>
      ) : (
        <div className="vw-stations-grid">
          {chargers.map((c) => (
            <div key={c.id} className="vw-card">
              <div className="vw-card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <h6 className="vw-card-title" style={{ margin: 0 }}>{c.connector_type?.toUpperCase()}</h6>
                  <span className={`vw-st-pill cs-${c.status}`}><i />{t('status.' + c.status)}</span>
                </div>
                <div style={{ color: 'var(--vw-text-muted)', fontSize: '0.85rem', marginBottom: 8 }}>{tf('Station: {n}', { n: c.station })}</div>
                <div style={{ fontSize: '0.85rem', marginBottom: 12 }}>
                  <span style={{ marginRight: 12 }}>{c.power_kw} kW</span>
                  <span>${Number(c.price_per_kwh).toFixed(4)}/kWh</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="vw-btn vw-btn-outline vw-btn-sm" style={{ flex: 1 }} onClick={() => startEdit(c)}>{t('Edit')}</button>
                  {confirmDelete === c.id ? (
                    <div style={{ display: 'flex', gap: 4, flex: 1 }}>
                      <button className="vw-btn vw-btn-danger vw-btn-sm" style={{ flex: 1 }} onClick={() => deleteMutation.mutate(c.id)} disabled={deleteMutation.isPending}>{t('Confirm')}</button>
                      <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setConfirmDelete(null)}>{t('Cancel')}</button>
                    </div>
                  ) : (
                    <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setConfirmDelete(c.id)}>
                      <IconTrash size={14} />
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
