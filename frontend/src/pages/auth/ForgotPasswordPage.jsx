import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPassword } from '../../api/auth';
import AuthCard from '../../components/auth/AuthCard';
import AuthLayout from '../../components/auth/AuthLayout';
import { AuthField, SubmitButton } from '../../components/auth/AuthFields';
import { usePageTitle } from '../../hooks/usePageTitle';
import { IconZap } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.'),
});

export default function ForgotPasswordPage() {
  const { t, tf, dir, lang } = useUi();
  usePageTitle(t('Reset password'));
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }) => {
    setError(null);
    setBusy(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch {
      setError('Could not send the reset email. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <AuthCard>
        <div className="vw-auth-logo">
          <span className="vw-auth-logo-icon"><IconZap size={22} /></span>
        </div>
        <h2 className="vw-auth-title">{t('Forgot your password?')}</h2>

        {sent ? (
          <>
            <p className="vw-auth-subtitle">
              {t('If an account exists for that address, we have sent a reset link. Check your inbox; the link expires in one hour.')}
            </p>
            <p className="vw-auth-footer">
              <Link to="/login">{t('Back to sign in')}</Link>
            </p>
          </>
        ) : (
          <>
            <p className="vw-auth-subtitle">
              {t('Enter your account email and we will send you a secure reset link.')}
            </p>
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
              <SubmitButton busy={busy} busyText={t('Sending...')}>
                {t('Send reset link')}
              </SubmitButton>
            </form>
            <p className="vw-auth-footer">
              {t('Remembered it?')} <Link to="/login">{t('Back to sign in')}</Link>
            </p>
          </>
        )}
      </AuthCard>
    </AuthLayout>
  );
}
