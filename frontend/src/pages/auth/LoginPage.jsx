import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../../contexts/AuthContext';
import { IconZap } from '../../components/icons';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const { login } = useAuth();
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(values.email, values.password);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(detail || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="vw-auth-page">
      <div className="vw-auth-card">
        <div className="vw-auth-logo">
          <IconZap size={32} className="vw-auth-logo-icon" />
        </div>
        <h2 className="vw-auth-title">Welcome back</h2>
        <p className="vw-auth-subtitle">Sign in to your VoltWay account</p>

        {error && (
          <div className="vw-alert vw-alert-danger" role="alert">{error}</div>
        )}

        <form className="vw-auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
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
            <label htmlFor="password" className="vw-label">Password</label>
            <input
              id="password"
              type="password"
              className={`vw-input ${errors.password ? 'vw-input-error' : ''}`}
              placeholder="Your password"
              autoComplete="current-password"
              {...register('password')}
            />
            {errors.password && <span className="vw-error">{errors.password.message}</span>}
          </div>

          <button
            type="submit"
            className="vw-btn vw-btn-primary vw-btn-block"
            disabled={submitting}
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="vw-auth-footer">
          Don't have an account?{' '}
          <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
