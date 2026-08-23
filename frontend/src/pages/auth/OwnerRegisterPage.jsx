import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ownerRegister, getOwnerApplicationStatus } from '../../api/ownerAuth';
import { IconZap } from '../../components/icons';

const registerSchema = z.object({
  email: z.string().email('Enter a valid email'),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  phone_number: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  password_confirm: z.string(),
}).refine((data) => data.password === data.password_confirm, {
  message: 'Passwords do not match',
  path: ['password_confirm'],
});

export default function OwnerRegisterPage() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values) => {
    setError(null);
    setSubmitting(true);
    try {
      const { data } = await ownerRegister(values);
      localStorage.setItem('access_token', data.tokens.access);
      localStorage.setItem('refresh_token', data.tokens.refresh);

      const { data: statusData } = await getOwnerApplicationStatus();
      if (!statusData.has_application) {
        navigate('/owner/onboarding');
      } else {
        navigate('/owner/pending');
      }
    } catch (err) {
      const data = err.response?.data;
      if (data) {
        const messages = Object.entries(data)
          .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
          .join(' | ');
        setError(messages || 'Registration failed');
      } else {
        setError('Registration failed');
      }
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

        <h2 className="vw-auth-title">Become a Station Owner</h2>
        <p className="vw-auth-subtitle">Apply to list your charging stations on VoltWay</p>

        {error && (
          <div className="vw-alert vw-alert-danger" role="alert">{error}</div>
        )}

        <form className="vw-auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="vw-form-row">
            <div className="vw-form-group">
              <label htmlFor="first_name" className="vw-label">First name</label>
              <input
                id="first_name"
                className={`vw-input ${errors.first_name ? 'vw-input-error' : ''}`}
                {...register('first_name')}
              />
              {errors.first_name && <span className="vw-error">{errors.first_name.message}</span>}
            </div>
            <div className="vw-form-group">
              <label htmlFor="last_name" className="vw-label">Last name</label>
              <input
                id="last_name"
                className={`vw-input ${errors.last_name ? 'vw-input-error' : ''}`}
                {...register('last_name')}
              />
              {errors.last_name && <span className="vw-error">{errors.last_name.message}</span>}
            </div>
          </div>

          <div className="vw-form-group">
            <label htmlFor="email" className="vw-label">Email</label>
            <input
              id="email"
              type="email"
              className={`vw-input ${errors.email ? 'vw-input-error' : ''}`}
              placeholder="you@example.com"
              autoComplete="email"
              {...register('email')}
            />
            {errors.email && <span className="vw-error">{errors.email.message}</span>}
          </div>

          <div className="vw-form-group">
            <label htmlFor="phone_number" className="vw-label">Phone (optional)</label>
            <input
              id="phone_number"
              type="tel"
              className="vw-input"
              placeholder="555-0100"
              {...register('phone_number')}
            />
          </div>

          <div className="vw-form-group">
            <label htmlFor="password" className="vw-label">Password</label>
            <input
              id="password"
              type="password"
              className={`vw-input ${errors.password ? 'vw-input-error' : ''}`}
              autoComplete="new-password"
              {...register('password')}
            />
            {errors.password && <span className="vw-error">{errors.password.message}</span>}
          </div>

          <div className="vw-form-group">
            <label htmlFor="password_confirm" className="vw-label">Confirm password</label>
            <input
              id="password_confirm"
              type="password"
              className={`vw-input ${errors.password_confirm ? 'vw-input-error' : ''}`}
              autoComplete="new-password"
              {...register('password_confirm')}
            />
            {errors.password_confirm && <span className="vw-error">{errors.password_confirm.message}</span>}
          </div>

          <button
            type="submit"
            className="vw-btn vw-btn-primary vw-btn-block"
            disabled={submitting}
          >
            {submitting ? 'Creating account...' : 'Create owner account'}
          </button>
        </form>

        <p className="vw-auth-footer">
          Already have an owner account?{' '}
          <Link to="/owner/login">Sign in</Link>
          <span style={{ margin: '0 0.5rem', color: 'var(--vw-border)' }}>|</span>
          <Link to="/register/driver">Register as driver</Link>
        </p>
      </div>
    </div>
  );
}
