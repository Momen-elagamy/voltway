import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { resetPassword } from '../../api/auth';
import AuthCard from '../../components/auth/AuthCard';
import AuthLayout from '../../components/auth/AuthLayout';
import { PasswordField, SubmitButton } from '../../components/auth/AuthFields';
import { usePageTitle } from '../../hooks/usePageTitle';
import { IconZap } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const schema = z
  .object({
    password: z.string().min(8, 'Use at least 8 characters.'),
    password_confirm: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((values) => values.password === values.password_confirm, {
    path: ['password_confirm'],
    message: 'Passwords do not match.',
  });

export default function ResetPasswordPage() {
  const { t, tf, dir, lang } = useUi();
  usePageTitle(t('Set a new password'));
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const credentials = useMemo(
    () => ({
      uid: searchParams.get('uid'),
      token: searchParams.get('token'),
    }),
    [searchParams],
  );

  const missingLink = !credentials.uid || !credentials.token;

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { password: '', password_confirm: '' },
  });

  const onSubmit = async ({ password }) => {
    setError(null);
    setBusy(true);
    try {
      await resetPassword({
        uid: Number(credentials.uid),
        token: credentials.token,
        password,
        password_confirm: password,
      });
      navigate('/login?reset=1', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'This reset link is invalid or has expired. Request a new one.',
      );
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
        <h2 className="vw-auth-title">{t('Set a new password')}</h2>

        {missingLink ? (
          <>
            <p className="vw-auth-subtitle">
              {t('This page needs a valid reset link. Request one to continue.')}
            </p>
            <p className="vw-auth-footer">
              <Link to="/forgot-password">{t('Request a reset link')}</Link>
            </p>
          </>
        ) : (
          <>
            {error && (
              <div className="vw-alert vw-alert-danger" role="alert">{t(error)}</div>
            )}
            <form className="vw-auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <PasswordField
                id="password"
                label={t('New password')}
                placeholder={t('At least 8 characters')}
                autoComplete="new-password"
                showStrength
                value={watch('password')}
                registration={register('password')}
                error={errors.password?.message}
              />
              <PasswordField
                id="password_confirm"
                label={t('Confirm new password')}
                placeholder={t('Repeat your new password')}
                autoComplete="new-password"
                registration={register('password_confirm')}
                error={errors.password_confirm?.message}
              />
              <SubmitButton busy={busy} busyText={t('Updating...')}>
                {t('Update password')}
              </SubmitButton>
            </form>
            <p className="vw-auth-footer">
              <Link to="/login">{t('Back to sign in')}</Link>
            </p>
          </>
        )}
      </AuthCard>
    </AuthLayout>
  );
}
