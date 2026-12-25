import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile, uploadAvatar } from '../api/auth';
import { PageHeader } from '../components/ui';
import { useUi } from '../lib/ui/UiContext';

const profileSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone_number: z.string().optional(),
});

export default function WorkspaceProfilePage() {
  const { t, tl } = useUi();
  const { user, updateUser } = useAuth();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileInputRef = useRef(null);

  const avatarUrl = user?.profile?.avatar;

  const onPickAvatar = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.');
      return;
    }
    setSuccess(false);
    setError(null);
    setAvatarBusy(true);
    try {
      const { data } = await uploadAvatar(file);
      updateUser(data);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to upload photo');
    } finally {
      setAvatarBusy(false);
    }
  };

  const joined = user?.date_joined
    ? new Date(user.date_joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null;

  const roleLabel = user?.role?.replace('_', ' ');

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(profileSchema),
    values: {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      phone_number: user?.phone_number || '',
    },
  });

  const onSubmit = async (values) => {
    setSuccess(false);
    setError(null);
    setSubmitting(true);
    try {
      const { data } = await updateProfile(values);
      updateUser(data);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="vw-page-container vw-profile-page">
      <PageHeader
        title={`${user?.role === "station_owner" ? "Owner" : "Admin"} Profile`}
        subtitle={t('Manage your identity and contact details.')}
        actions={(
          <button
            type="button"
            className="vw-btn vw-btn-ghost"
            onClick={() => fileInputRef.current?.click()}
            disabled={avatarBusy}
          >
            {avatarBusy ? t('Uploading…') : avatarUrl ? t('Change photo') : t('Upload photo')}
          </button>
        )}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={onPickAvatar}
      />

      {success && (
        <div className="vw-alert vw-alert-success" role="status" style={{ marginBottom: 'var(--vw-space-4)' }}>{t('Profile updated successfully.')}</div>
      )}
      {error && (
        <div className="vw-alert vw-alert-danger" style={{ marginBottom: 'var(--vw-space-4)' }}>{error}</div>
      )}

      <div className="vw-profile-cover">
        <div className="vw-profile-avatar-wrap">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Your profile" className="vw-avatar-img" />
          ) : (
            <div className="vw-avatar-placeholder">
              {(user?.first_name?.[0] || user?.email?.[0] || '?').toUpperCase()}
            </div>
          )}
        </div>

        <div className="vw-profile-meta">
          <h2>{[tl(user?.first_name), tl(user?.last_name)].filter(Boolean).join(' ') || user?.email}</h2>
          <p>{user?.email}</p>
          <div className="vw-profile-chips">
            {roleLabel && <span className="vw-profile-role">{roleLabel}</span>}
            {joined && (
              <span className="vw-profile-joined">
                Member since {joined}
                {avatarBusy ? ' • Uploading photo…' : ''}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="vw-profile-grid">
        <div className="vw-card">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">{t('Personal information')}</h3>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="vw-form-row">
                <div className="vw-form-group">
                  <label htmlFor="first_name" className="vw-label">{t('First name')}</label>
                  <input
                    id="first_name"
                    className={`vw-input ${errors.first_name ? 'vw-input-error' : ''}`}
                    {...register('first_name')}
                  />
                  {errors.first_name && <span className="vw-form-error">{errors.first_name.message}</span>}
                </div>
                <div className="vw-form-group">
                  <label htmlFor="last_name" className="vw-label">{t('Last name')}</label>
                  <input
                    id="last_name"
                    className={`vw-input ${errors.last_name ? 'vw-input-error' : ''}`}
                    {...register('last_name')}
                  />
                  {errors.last_name && <span className="vw-form-error">{errors.last_name.message}</span>}
                </div>
              </div>

              <div className="vw-form-group">
                <label htmlFor="phone_number" className="vw-label">{t('Phone number (optional)')}</label>
                <input
                  id="phone_number"
                  className="vw-input"
                  placeholder="+20 10 0000 0000"
                  {...register('phone_number')}
                />
              </div>

              <button type="submit" className="vw-btn vw-btn-primary" disabled={submitting}>
                {submitting ? t('Saving...') : t('Save Changes')}
              </button>
            </form>
          </div>
        </div>

        <div className="vw-card vw-profile-side">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">{t('Account')}</h3>
            <div className="vw-info-row">
              <span className="vw-label">{t('Email')}</span>
              <span className="vw-info-value">{user?.email}</span>
            </div>
            <div className="vw-info-row">
              <span className="vw-label">{t('Role')}</span>
              <span className="vw-info-value">{roleLabel || '-'}</span>
            </div>
            <div className="vw-info-row">
              <span className="vw-label">{t('Member since')}</span>
              <span className="vw-info-value">{joined || '-'}</span>
            </div>
            <p className="vw-form-hint" style={{ marginTop: 'var(--vw-space-3)' }}>
              Email and role are managed by VoltWay.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

