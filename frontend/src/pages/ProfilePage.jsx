import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile, uploadAvatar } from '../api/auth';
import { PageHeader } from '../components/ui';
import SecurityPanel from '../components/SecurityPanel';
import { useToast } from '../components/Toast';
import { IconEdit } from '../components/icons';
import { useUi } from '../lib/ui/UiContext';

const profileSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone_number: z.string().optional(),
});

export default function ProfilePage() {
  const { t, dir, lang, tl } = useUi();
  const { user, updateUser } = useAuth();
  const toast = useToast();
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
    setError(null);
    setAvatarBusy(true);
    try {
      const { data } = await uploadAvatar(file);
      updateUser(data);
      toast.success('Photo updated.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to upload photo');
      toast.error('Could not update the photo. Please try again.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(profileSchema),
    values: {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      phone_number: user?.phone_number || '',
    },
  });

  const onSubmit = async (values) => {
    setError(null);
    setSubmitting(true);
    try {
      const { data } = await updateProfile(values);
      updateUser(data);
      toast.success(t('prof.updated'));
    } catch (err) {
      setError(err.response?.data?.detail || t('prof.updateFailed'));
      toast.error(t('prof.saveFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const joined = user?.date_joined
    ? new Date(user.date_joined).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { month: 'long', year: 'numeric' })
    : null;

  const ROLE_NAMES = { customer: 'Driver', station_owner: 'Station Owner', admin: 'Administrator' };
  const roleLabel = user?.role ? tl(ROLE_NAMES[user.role] || user.role) : null;

  return (
    <div className="vw-page-container vw-profile-page" dir={dir}>
      <PageHeader
        title={t('prof.title')}
        subtitle={t('prof.subtitle')}
      />

      {error && (
        <div className="vw-alert vw-alert-danger" role="alert" style={{ marginBottom: 'var(--vw-space-4)' }}>{error}</div>
      )}

      <div className="vw-profile-cover">
        <div className="vw-profile-avatar-wrap">
          {avatarUrl ? (
            <img src={avatarUrl} alt={t('prof.avatarAlt')} className="vw-avatar-img" />
          ) : (
            <div className="vw-avatar-placeholder">
              {(user?.first_name?.[0] || user?.email?.[0] || '?').toUpperCase()}
            </div>
          )}
          <button
            type="button"
            className="vw-profile-camera"
            onClick={() => fileInputRef.current?.click()}
            disabled={avatarBusy}
            aria-label={avatarUrl ? t('prof.changePhoto') : t('prof.uploadPhoto')}
            title={avatarUrl ? t('prof.changePhoto') : t('prof.uploadPhoto')}
          >
            <IconEdit size={14} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={onPickAvatar}
          />
        </div>

        <div className="vw-profile-meta">
          <h2>{[tl(user?.first_name), tl(user?.last_name)].filter(Boolean).join(' ') || user?.email}</h2>
          <p>{user?.email}</p>
          <div className="vw-profile-chips">
            {roleLabel && <span className="vw-profile-role">{roleLabel}</span>}
            {joined && (
              <span className="vw-profile-joined">
                {t('prof.memberSince')} {joined}
                {avatarBusy ? ` • ${t('prof.uploading')}` : ''}
              </span>
            )}
          </div>
        </div>

        <div className="vw-profile-cover-actions">
          <button
            type="button"
            className="vw-btn vw-btn-ghost vw-btn-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={avatarBusy}
          >
            {avatarUrl ? t('prof.changePhoto') : t('prof.uploadPhoto')}
          </button>
        </div>
      </div>

      <div className="vw-profile-grid">
        <div className="vw-card">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">{t('prof.personal')}</h3>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="vw-profile-fields">
              <div className="vw-form-row">
                <div className="vw-form-group">
                  <label htmlFor="first_name" className="vw-label">{t('prof.firstName')}</label>
                  <input
                    id="first_name"
                    className={`vw-input ${errors.first_name ? 'vw-input-error' : ''}`}
                    {...register('first_name')}
                  />
                  {errors.first_name && <span className="vw-form-error">{errors.first_name.message}</span>}
                </div>
                <div className="vw-form-group">
                  <label htmlFor="last_name" className="vw-label">{t('prof.lastName')}</label>
                  <input
                    id="last_name"
                    className={`vw-input ${errors.last_name ? 'vw-input-error' : ''}`}
                    {...register('last_name')}
                  />
                  {errors.last_name && <span className="vw-form-error">{errors.last_name.message}</span>}
                </div>
              </div>

              <div className="vw-form-group">
                <label htmlFor="phone_number" className="vw-label">{t('prof.phone')}</label>
                <input
                  id="phone_number"
                  className="vw-input"
                  placeholder="+1 (555) 000-0000"
                  {...register('phone_number')}
                />
              </div>

              </div>
              <button
                type="submit"
                className="vw-btn vw-btn-primary"
                disabled={submitting}
              >
                {submitting ? t('prof.saving') : t('prof.save')}
              </button>
            </form>
          </div>
        </div>

        <div className="vw-card vw-profile-side">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">{t('prof.account')}</h3>
            <div className="vw-info-row">
              <span className="vw-label">{t('prof.email')}</span>
              <span className="vw-info-value">{user?.email}</span>
            </div>
            <div className="vw-info-row">
              <span className="vw-label">{t('prof.role')}</span>
              <span className="vw-info-value">{roleLabel || '-'}</span>
            </div>
            <div className="vw-info-row">
              <span className="vw-label">{t('prof.memberSince')}</span>
              <span className="vw-info-value">{joined || '-'}</span>
            </div>
            <p className="vw-form-hint" style={{ marginTop: 'var(--vw-space-3)' }}>
              {t('prof.hint')}
            </p>
          </div>
        </div>
      </div>

      <SecurityPanel />
    </div>
  );
}
