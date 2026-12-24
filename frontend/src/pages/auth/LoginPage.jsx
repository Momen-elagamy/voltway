import { useState } from 'react';
import { DEMO_LOGIN, DEMO_MODE } from '../../api/demoBackend';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../../contexts/AuthContext';
import AuthCard from '../../components/auth/AuthCard';
import AuthLayout from '../../components/auth/AuthLayout';
import { AuthField, PasswordField, SubmitButton } from '../../components/auth/AuthFields';
import { describeAuthError } from '../../components/auth/authErrors';
import { usePageTitle } from '../../hooks/usePageTitle';
import { IconZap } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
  otp: z.string().optional(),
});

export default function LoginPage() {
  const { t, tf, dir, lang } = useUi();
  usePageTitle(t('Sign in'));
  const { login } = useAuth();
  const location = useLocation();
  // Route guards stash the page the user actually wanted in state.from
  // (e.g. visiting /owner/stations while logged out).
  const intendedPath = location.state?.from?.pathname;
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [shakeSignal, setShakeSignal] = useState(0);
  const [needsOtp, setNeedsOtp] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setError(null);
    setBusy(true);
    try {
      await login((values.email || '').trim(), values.password, values.otp, intendedPath);
    } catch (err) {
      const otpError = err.response?.data?.otp?.[0];
      if (otpError === 'two_factor_required') {
        setNeedsOtp(true);
        setError('Enter the 6-digit code from your authenticator app.');
      } else if (otpError) {
        setError(otpError);
        setShakeSignal((signal) => signal + 1);
      } else {
        setError(describeAuthError(err, 'Invalid email or password.'));
        setShakeSignal((signal) => signal + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <AuthCard shakeSignal={shakeSignal}>
        <div className="vw-auth-logo">
          <span className="vw-auth-logo-icon"><IconZap size={22} /></span>
        </div>
        <h2 className="vw-auth-title">{t('Welcome back')}</h2>
        <p className="vw-auth-subtitle">{t('Sign in to your VoltWay account')}</p>

        {error && (
          <div className="vw-alert vw-alert-danger" role="alert">{t(error)}</div>
        )}

        <form className="vw-auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <AuthField
            id="email"
            type="email"
            label={t('Email')}
            placeholder="you@example.com"
            autoComplete="email"
            registration={register('email')}
            error={errors.email?.message}
          />

          <PasswordField
            id="password"
            label={t('Password')}
            placeholder={t('Your password')}
            autoComplete="current-password"
            registration={register('password')}
            error={errors.password?.message}
          />

          {needsOtp && (
            <AuthField
              id="otp"
              type="text"
              label={t('Authentication code')}
              placeholder="123456"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={6}
              registration={register('otp')}
              error={errors.otp?.message}
            />
          )}

          <SubmitButton busy={busy} busyText={t('Signing in...')}>
            {t('Sign in')}
          </SubmitButton>
        </form>

        {DEMO_MODE && (
          <div className="vw-demo-login">
            <p className="vw-demo-login-title">{t('Demo build — no live network behind this')}</p>
            <p className="vw-demo-login-body">
              {t('Sign in with')} <strong dir="ltr">{DEMO_LOGIN.email}</strong> {t('and')} <strong dir="ltr">{DEMO_LOGIN.password}</strong>. {t('Or use the button below. Stations and bookings in this build are demo data.')}
            </p>
            <button
              type="button"
              className="vw-btn vw-btn-ghost vw-btn-block"
              onClick={() => { setValue('email', DEMO_LOGIN.email); setValue('password', DEMO_LOGIN.password); handleSubmit(onSubmit)(); }}
            >
              {t('Sign in with the demo account')}
            </button>
          </div>
        )}

        <p className="vw-auth-footer">
          <Link to="/forgot-password">{t('Forgot your password?')}</Link>
        </p>
        <p className="vw-auth-footer">
          {t('Don')}{t('&apos;t have an account?')} <Link to="/register">{t('Create one')}</Link>
        </p>
      </AuthCard>
    </AuthLayout>
  );
}
