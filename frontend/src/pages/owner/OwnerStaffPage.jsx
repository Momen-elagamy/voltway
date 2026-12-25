import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerStaff, addStaff, removeStaff, getOwnerStations } from '../../api/owner';
import { LoadingState, EmptyState } from '../../components/ui';
import { IconStaff, IconPlus, IconTrash } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const ROLE_OPTIONS = ['Operator', 'Technician', 'Manager'];

const AVATAR_COLORS = ['var(--vw-primary)', '#2563eb', 'var(--vw-warning)', '#7c3aed', '#be185d', '#0e7490'];

function avatarColor(email) {
  let hash = 0;
  for (let i = 0; i < (email || '').length; i += 1) hash = (hash * 31 + email.charCodeAt(i)) % 997;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function staffInitials(s) {
  const name = s.user_name || s.user_email || '?';
  const parts = name.trim().split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
}

export default function OwnerStaffPage() {
  const {t, tf, dir, tl} = useUi();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ station: '', user_email: '', role: 'Operator' });

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'staff'],
    queryFn: () => getOwnerStaff().then((r) => r.data),
  });

  const { data: stationsData } = useQuery({
    queryKey: ['owner', 'stations'],
    queryFn: () => getOwnerStations().then((r) => r.data),
  });

  const stations = stationsData?.results || [];
  const staff = data?.results || [];

  const addMutation = useMutation({
    mutationFn: addStaff,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'staff'] });
      setShowForm(false);
      setForm({ station: '', user_email: '', role: 'Operator' });
    },
  });

  const removeMutation = useMutation({
    mutationFn: removeStaff,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'staff'] }),
  });

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            <IconStaff size={20} /> Staff
            <span className="vw-map-count">{staff.length}</span>
          </h1>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => setShowForm(!showForm)}>
          {showForm ? t('Cancel') : <><IconPlus size={14} /> {t('Add Staff')}</>}
        </button>
      </div>

      {showForm && (
        <div className="vw-card vw-staff-form-card">
          <div className="vw-card-body vw-staff-form-grid">
            <div className="vw-form-group">
              <label className="vw-label">{t('Station *')}</label>
              <select
                className="vw-input"
                value={form.station}
                onChange={(e) => setForm({ ...form, station: e.target.value })}
              >
                <option value="">{t('Select station')}</option>
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>{tl(s.name)}</option>
                ))}
              </select>
            </div>

            <div className="vw-form-group vw-staff-user-field">
              <label className="vw-label">{t('Staff member email *')}</label>
              <input
                type="email"
                className="vw-input"
                value={form.user_email}
                onChange={(e) => setForm({ ...form, user_email: e.target.value })}
                placeholder="staff@example.com"
              />
            </div>

            <div className="vw-form-group">
              <label className="vw-label">{t('Role')}</label>
              <input
                className="vw-input"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder={t('e.g. Operator')}
              />
            </div>
            <div className="vw-form-group">
              <label className="vw-label">&nbsp;</label>
              <button
                className="vw-btn vw-btn-primary"
                style={{ width: '100%' }}
                onClick={() => addMutation.mutate({ ...form, station: parseInt(form.station) })}
                disabled={!form.station || !form.user_email.trim() || !form.role.trim() || addMutation.isPending}
              >
                {addMutation.isPending ? 'Adding…' : t('Add')}
              </button>
            </div>
          </div>

          <div className="vw-staff-role-hints">
            {t('Quick pick:')}
            {ROLE_OPTIONS.map((r) => (
              <button key={r} type="button" className={`vw-issue-chip${form.role === r ? ' is-active' : ''}`} onClick={() => setForm({ ...form, role: r })}>
                {t(r)}
              </button>
            ))}
            {t('— or type any custom role above.')}
          </div>

          {addMutation.isError && (
            <div className="vw-alert vw-alert-danger" style={{ margin: '0 1.2rem 1rem' }}>
              {addMutation.error?.response?.data?.detail || 'Failed to add staff member.'}
            </div>
          )}
        </div>
      )}

      {isLoading ? <LoadingState /> : staff.length === 0 ? (
        <div className="vw-card">
          <EmptyState title={t('No staff members yet')} description={t('Add your first team member to get started.')} />
        </div>
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('Member')}</th>
                <th>{t('Station')}</th>
                <th>{t('Role')}</th>
                <th>{t('Joined')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id}>
                  <td data-label={t('Member')}>
                    <div className="vw-user-cell">
                      <span className="vw-user-avatar" style={{ background: avatarColor(s.user_email) }}>
                        {staffInitials(s)}
                      </span>
                      <div className="vw-user-cell-text">
                        <strong>{s.user_name || s.user_email}</strong>
                        <small>{s.user_email}</small>
                      </div>
                    </div>
                  </td>
                  <td data-label={t('Station')}>{tl(s.station_name)}</td>
                  <td data-label={t('Role')}>
                    <span className="vw-role-chip is-customer">{s.role}</span>
                  </td>
                  <td data-label={t('Joined')} className="vw-text-muted">
                    {new Date(s.joined_at).toLocaleDateString()}
                  </td>
                  <td data-label="">
                    <button
                      className="vw-action-circle is-danger"
                      onClick={() => removeMutation.mutate(s.id)}
                      disabled={removeMutation.isPending}
                      title={tf('Remove {name}', { name: s.user_name || s.user_email })}
                    >
                      <IconTrash size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
