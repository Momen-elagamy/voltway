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

const profileSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone_number: z.string().optional(),
});

export default function ProfilePage() {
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
      toast.success('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update profile');
      toast.error('Could not save your profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const joined = user?.date_joined
    ? new Date(user.date_joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : null;

  const roleLabel = user?.role?.replace('_', ' ');

  return (
    <div className="vw-page-container vw-profile-page">
      <PageHeader
        title="My Profile"
        subtitle="Keep your contact details current for account and charging notifications."
      />

      {error && (
        <div className="vw-alert vw-alert-danger" role="alert" style={{ marginBottom: 'var(--vw-space-4)' }}>{error}</div>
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
          <button
            type="button"
            className="vw-profile-camera"
            onClick={() => fileInputRef.current?.click()}
            disabled={avatarBusy}
            aria-label={avatarUrl ? 'Change photo' : 'Upload photo'}
            title={avatarUrl ? 'Change photo' : 'Upload photo'}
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
          <h2>{[user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.email}</h2>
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

        <div className="vw-profile-cover-actions">
          <button
            type="button"
            className="vw-btn vw-btn-ghost vw-btn-sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={avatarBusy}
          >
            {avatarUrl ? 'Change photo' : 'Upload photo'}
          </button>
        </div>
      </div>

      <div className="vw-profile-grid">
        <div className="vw-card">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">Personal information</h3>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="vw-profile-fields">
              <div className="vw-form-row">
                <div className="vw-form-group">
                  <label htmlFor="first_name" className="vw-label">First name</label>
                  <input
                    id="first_name"
                    className={`vw-input ${errors.first_name ? 'vw-input-error' : ''}`}
                    {...register('first_name')}
                  />
                  {errors.first_name && <span className="vw-form-error">{errors.first_name.message}</span>}
                </div>
                <div className="vw-form-group">
                  <label htmlFor="last_name" className="vw-label">Last name</label>
                  <input
                    id="last_name"
                    className={`vw-input ${errors.last_name ? 'vw-input-error' : ''}`}
                    {...register('last_name')}
                  />
                  {errors.last_name && <span className="vw-form-error">{errors.last_name.message}</span>}
                </div>
              </div>

              <div className="vw-form-group">
                <label htmlFor="phone_number" className="vw-label">Phone number (optional)</label>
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
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>

        <div className="vw-card vw-profile-side">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">Account</h3>
            <div className="vw-info-row">
              <span className="vw-label">Email</span>
              <span className="vw-info-value">{user?.email}</span>
            </div>
            <div className="vw-info-row">
              <span className="vw-label">Role</span>
              <span className="vw-info-value">{roleLabel || '-'}</span>
            </div>
            <div className="vw-info-row">
              <span className="vw-label">Member since</span>
              <span className="vw-info-value">{joined || '-'}</span>
            </div>
            <p className="vw-form-hint" style={{ marginTop: 'var(--vw-space-3)' }}>
              Email and role are managed by VoltWay. JPG, PNG or SVG photos up to a few MB work best.
            </p>
          </div>
        </div>
      </div>

      <SecurityPanel />
    </div>
  );
}
