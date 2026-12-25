import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerPricing, createOwnerPricing, updateOwnerPricing, deleteOwnerPricing, getOwnerStations } from '../../api/owner';
import SelectMenu from '../../components/SelectMenu';
import { IconPlus, IconTrash, IconEdit } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const TYPE_META = {
  base: { label: 'Base', cls: 'pt-base' },
  peak: { label: 'Peak', cls: 'pt-peak' },
  weekend: { label: 'Weekend', cls: 'pt-weekend' },
  off_peak: { label: 'Off-Peak', cls: 'pt-off' },
  holiday: { label: 'Holiday', cls: 'pt-holiday' },
};

const EMPTY_FORM = {
  station: '',
  name: '',
  pricing_type: 'base',
  price_per_kwh: '',
  idle_fee_per_minute: '0',
  session_fee: '0',
};

export default function OwnerPricingPage() {
  const {t, tf, dir, tl} = useUi();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [stationFilter, setStationFilter] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [actionError, setActionError] = useState('');

  const { data: stationsData } = useQuery({
    queryKey: ['owner', 'stations'],
    queryFn: () => getOwnerStations().then((r) => r.data),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['owner', 'pricing'],
    queryFn: () => getOwnerPricing({ page_size: 1000 }).then((r) => r.data),
  });

  const stations = useMemo(() => stationsData?.results || [], [stationsData]);
  const stationNameById = useMemo(() => {
    const map = {};
    stations.forEach((s) => { map[s.id] = tl(s.name); });
    return map;
  }, [stations, tl]);

  const allRules = useMemo(() => data?.results || [], [data]);

  const visibleRules = useMemo(() => {
    const base = stationFilter
      ? allRules.filter((r) => String(r.station) === String(stationFilter))
      : allRules;
    return [...base].sort((a, b) => b.priority - a.priority);
  }, [allRules, stationFilter]);

  const stationOptions = useMemo(() => (
    [{ value: '', label: t('All stations') },
      ...stations.map((s) => ({
        value: String(s.id),
        label: tl(s.name),
        hint: tl(s.city),
      }))]
  ), [stations, t, tl]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['owner', 'pricing'] });
    setActionError('');
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        station: Number(form.station),
        name: form.name,
        pricing_type: form.pricing_type,
        price_per_kwh: form.price_per_kwh,
        idle_fee_per_minute: form.idle_fee_per_minute || 0,
        session_fee: form.session_fee || 0,
      };
      return editingId ? updateOwnerPricing(editingId, payload) : createOwnerPricing(payload);
    },
    onSuccess: () => {
      invalidate();
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    },
    onError: (err) => setActionError(err.response?.data?.detail || 'Failed to save the pricing rule.'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOwnerPricing,
    onSuccess: () => { setActionError(''); setConfirmDelete(null); queryClient.invalidateQueries({ queryKey: ['owner', 'pricing'] }); },
    onError: (err) => setActionError(err.response?.data?.detail || 'Failed to delete the pricing rule.'),
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, station: stationFilter });
    setShowForm(true);
  };

  const openEdit = (rule) => {
    setEditingId(rule.id);
    setForm({
      station: String(rule.station),
      name: rule.name,
      pricing_type: rule.pricing_type,
      price_per_kwh: String(rule.price_per_kwh),
      idle_fee_per_minute: String(rule.idle_fee_per_minute ?? 0),
      session_fee: String(rule.session_fee ?? 0),
    });
    setStationFilter(String(rule.station));
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const canSave = form.station && form.name.trim() && form.price_per_kwh !== '';

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            {t('Pricing')}
            <span className="vw-map-count">
              {stationFilter ? tf('{shown} of {total} rules', { shown: visibleRules.length, total: allRules.length }) : tf('{n} rules', { n: allRules.length })}
            </span>
          </h1>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button
          className="vw-btn vw-btn-primary vw-btn-sm"
          onClick={() => (showForm && !editingId ? closeForm() : openCreate())}
          disabled={!stations.length}
        >
          {showForm && !editingId ? t('Cancel') : <><IconPlus size={14} /> {t('Add Rule')}</>}
        </button>
      </div>

      {actionError && (
        <div className="vw-alert vw-alert-danger" style={{ marginBottom: '1rem' }}>{actionError}</div>
      )}

      <div className="vw-card vw-owners-toolbar">
        <div className="vw-card-body vw-owners-toolbar-body">
          <div className="vw-form-group vw-owners-field" style={{ minWidth: 260 }}>
            <span className="vw-label">{t('Filter by station')}</span>
            <SelectMenu
              value={stationFilter}
              onChange={(v) => { setStationFilter(v); if (showForm && !editingId) setForm((f) => ({ ...f, station: v })); }}
              options={stationOptions}
              placeholder={t('All stations')}
              searchable={stations.length > 7}
            />
          </div>
          {(stationFilter || showForm) && (
            <button
              type="button"
              className="vw-btn vw-btn-ghost vw-btn-sm vw-owners-reset"
              onClick={() => { if (!showForm || editingId) { setStationFilter(''); closeForm(); } else { setStationFilter(''); } }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <div className="vw-card vw-staff-form-card" style={{ marginBottom: 16 }}>
          <div className="vw-card-body">
            <h4 style={{ marginTop: 0 }}>{editingId ? tf('Edit "{name}"', { name: form.name }) : t('New Pricing Rule')}</h4>
            <div className="vw-staff-form-grid">
              <div className="vw-form-group">
                <label className="vw-label">{t('Station *')}</label>
                <select
                  className={`vw-input ${!form.station ? 'vw-input-error' : ''}`}
                  value={form.station}
                  onChange={(e) => setForm({ ...form, station: e.target.value })}
                >
                  <option value="">{t('Select station')}</option>
                  {stations.map((s) => (
                    <option key={s.id} value={s.id}>{tl(s.name)}</option>
                  ))}
                </select>
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Name *')}</label>
                <input
                  className={`vw-input ${!form.name.trim() ? 'vw-input-error' : ''}`}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={t('e.g. Peak Hours')}
                />
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Type')}</label>
                <select
                  className="vw-input"
                  value={form.pricing_type}
                  onChange={(e) => setForm({ ...form, pricing_type: e.target.value })}
                >
                  {Object.entries(TYPE_META).map(([value, meta]) => (
                    <option key={value} value={value}>{meta.label}</option>
                  ))}
                </select>
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Price ($/kWh) *')}</label>
                <input
                  type="number"
                  step="0.0001"
                  min="0"
                  className={`vw-input ${form.price_per_kwh === '' ? 'vw-input-error' : ''}`}
                  value={form.price_per_kwh}
                  onChange={(e) => setForm({ ...form, price_per_kwh: e.target.value })}
                />
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Idle fee ($/min)')}</label>
                <input
                  type="number"
                  step="0.0001"
                  min="0"
                  className="vw-input"
                  value={form.idle_fee_per_minute}
                  onChange={(e) => setForm({ ...form, idle_fee_per_minute: e.target.value })}
                />
              </div>
              <div className="vw-form-group">
                <label className="vw-label">{t('Session fee ($)')}</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="vw-input"
                  value={form.session_fee}
                  onChange={(e) => setForm({ ...form, session_fee: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}>
              <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={closeForm}>{t('Cancel')}</button>
              <button
                type="button"
                className="vw-btn vw-btn-primary vw-btn-sm"
                onClick={() => saveMutation.mutate()}
                disabled={!canSave || saveMutation.isPending}
              >
                {saveMutation.isPending ? 'Saving…' : editingId ? 'Save Changes' : 'Create Rule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : visibleRules.length === 0 ? (
        <div className="vw-card">
          <EmptyState
            title={allRules.length === 0 ? 'No pricing rules configured' : 'No rules match this station'}
            description={allRules.length === 0
              ? 'Add your first rule to start controlling charging prices.'
              : 'Try another station or clear the filter.'}
            action={allRules.length === 0
              ? null
              : (
                <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setStationFilter('')}>
                  Show all rules
                </button>
              )}
          />
        </div>
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('Rule')}</th>
                <th>{t('Station')}</th>
                <th>{t('Type')}</th>
                <th>{t('Price ($/kWh)')}</th>
                <th>{t('Idle ($/min)')}</th>
                <th>{t('Session Fee')}</th>
                <th>{t('Priority')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibleRules.map((rule) => {
                const meta = TYPE_META[rule.pricing_type] || { label: rule.pricing_type, cls: '' };
                const editingThis = editingId === rule.id;
                return (
                  <tr key={rule.id} style={editingThis ? { background: 'rgba(15,123,75,0.05)' } : undefined}>
                    <td data-label={t('Rule')}><strong>{tl(rule.name)}</strong></td>
                    <td data-label={t('Station')}>
                      <span className="vw-owner-cell" title={stationNameById[rule.station]}>
                        {stationNameById[rule.station] || `#${rule.station}`}
                      </span>
                    </td>
                    <td data-label={t('Type')}>
                      <span className={`vw-type-chip ${meta.cls}`}>{meta.label}</span>
                    </td>
                    <td data-label={t('Price ($/kWh)')}>
                      <span className="vw-price-value">${Number(rule.price_per_kwh || 0).toFixed(4)}</span>
                    </td>
                    <td data-label={t('Idle ($/min)')} className="vw-text-muted">
                      ${Number(rule.idle_fee_per_minute || 0).toFixed(4)}
                    </td>
                    <td data-label={t('Session Fee')} className="vw-text-muted">
                      ${Number(rule.session_fee || 0).toFixed(2)}
                    </td>
                    <td data-label={t('Priority')}>
                      <span className="vw-station-count-chip">P{rule.priority}</span>
                    </td>
                    <td data-label="">
                      <div className="vw-row-circle-actions">
                        <button
                          className="vw-action-circle is-muted"
                          onClick={() => openEdit(rule)}
                          title={t('Edit rule')}
                        >
                          <IconEdit size={15} />
                        </button>
                        {confirmDelete === rule.id ? (
                          <button
                            className="vw-action-circle is-danger"
                            onClick={() => deleteMutation.mutate(rule.id)}
                            disabled={deleteMutation.isPending}
                            title={t('Confirm delete')}
                          >
                            <IconTrash size={15} />
                          </button>
                        ) : (
                          <button
                            className="vw-action-circle is-danger"
                            onClick={() => setConfirmDelete(rule.id)}
                            title={t('Remove rule')}
                          >
                            <IconTrash size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
