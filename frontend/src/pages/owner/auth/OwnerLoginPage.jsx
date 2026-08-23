import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ownerLogin, getOwnerApplicationStatus } from '../../../api/ownerAuth';
import { IconZap } from '../../../components/icons';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export default function OwnerLoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    setError(null);
    setSubmitting(true);
    try {
      const { data } = await ownerLogin(values.email, values.password);
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);

      const { data: statusData } = await getOwnerApplicationStatus();
      if (!statusData.has_application) {
        navigate('/owner/onboarding');
      } else if (statusData.status === 'pending') {
        navigate('/owner/pending');
      } else if (statusData.status === 'rejected') {
        navigate('/owner/pending');
      } else {
        navigate('/owner');
      }
    } catch (err) {
      const detail = err.response?.data?.detail || err.response?.data?.non_field_errors?.[0];
      setError(detail || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="vw-auth-page">
      <div className="vw-auth-card">
        <div className="vw-auth-logo">
          <span className="vw-auth-logo-icon">
            <IconZap size={28} />
          </span>
        </div>

        <h2 className="vw-auth-title">Station Owner</h2>
        <p className="vw-auth-subtitle">Sign in to your owner portal</p>

        {error && (
          <div
            style={{
              background: '#fde8e8',
              color: '#c0392b',
              padding: '0.6rem 0.75rem',
              borderRadius: 6,
              fontSize: '0.85rem',
              marginBottom: '1rem',
            }}
            role="alert"
          >
            {error}
          </div>
        )}

        <form className="vw-auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="vw-form-group">
            <label htmlFor="email" className="vw-label">Email</label>
            <input
              id="email"
              type="email"
              className="vw-input"
              placeholder="you@example.com"
              autoComplete="email"
              {...register('email')}
            />
            {errors.email && (
              <div style={{ color: '#c0392b', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                {errors.email.message}
              </div>
            )}
          </div>

          <div className="vw-form-group">
            <label htmlFor="password" className="vw-label">Password</label>
            <input
              id="password"
              type="password"
              className="vw-input"
              placeholder="Your password"
              autoComplete="current-password"
              {...register('password')}
            />
            {errors.password && (
              <div style={{ color: '#c0392b', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                {errors.password.message}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="vw-btn vw-btn-primary"
            disabled={submitting}
            style={{ width: '100%', marginTop: '0.5rem' }}
          >
            {submitting ? (
              <>
                <div className="vw-spinner" style={{ width: 16, height: 16, marginRight: '0.5rem' }} />
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        <p className="vw-auth-footer">
          Don't have an owner account?{' '}
          <Link to="/owner/register">Apply now</Link>
        </p>
      </div>
    </div>
  );
}
