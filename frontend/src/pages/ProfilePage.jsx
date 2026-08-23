import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile } from '../api/auth';
import { PageHeader } from '../components/ui';

const profileSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone_number: z.string().optional(),
});

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
        title="My Profile"
        subtitle="Keep your contact details current for account and charging notifications."
      />

      <div className="vw-card">
        <div className="vw-card-body">
          <div className="vw-form-group">
            <div className="vw-info-grid">
              <div>
                <span className="vw-label">Email</span>
                <div className="vw-info-value">{user?.email}</div>
              </div>
              <div>
                <span className="vw-label">Role</span>
                <div className="vw-info-value">{user?.role?.replace('_', ' ')}</div>
              </div>
            </div>
          </div>

          {success && (
            <div className="vw-alert vw-alert-success">Profile updated successfully.</div>
          )}
          {error && (
            <div className="vw-alert vw-alert-danger">{error}</div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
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
    </div>
  );
}
