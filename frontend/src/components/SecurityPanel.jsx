import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  activate2FA,
  changePassword,
  disable2FA,
  getMe,
  sendEmailVerification,
  setup2FA,
} from '../api/auth';
import { useAuth } from '../contexts/AuthContext';
import { PasswordField } from './auth/AuthFields';
import { Badge } from './ui';
import { useToast } from './Toast';
import { useUi } from '../lib/ui/UiContext';

const buildPasswordSchema = (t) => z
  .object({
    current_password: z.string().min(1, t('sec.errCurrentPassword')),
    new_password: z.string().min(8, t('sec.errMin8')),
    new_password_confirm: z.string().min(1, t('sec.errConfirm')),
  })
  .refine((v) => v.new_password === v.new_password_confirm, {
    path: ['new_password_confirm'],
    message: t('sec.errMismatch'),
  });

function ChangePasswordForm({ onRotated }) {
  const { t, tf } = useUi();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(buildPasswordSchema(t)),
    mode: 'onTouched',
    defaultValues: { current_password: '', new_password: '', new_password_confirm: '' },
  });

  const onSubmit = async (values) => {
    setError(null);
    setBusy(true);
    try {
      const { data } = await changePassword(values);
      onRotated(data.tokens);
      reset();
    } catch (err) {
      const data = err.response?.data;
      setError(
        data?.current_password?.[0] ||
          data?.new_password?.[0] ||
          data?.detail ||
          t('sec.errPasswordUpdate'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="vw-stack-sm">
      {error && <div className="vw-alert vw-alert-danger" role="alert">{error}</div>}
      <PasswordField
        id="current_password"
        label={t('sec.currentPassword')}
        autoComplete="current-password"
        registration={register('current_password')}
        error={errors.current_password?.message}
      />
      <PasswordField
        id="new_password"
        label={t('sec.newPassword')}
        autoComplete="new-password"
        showStrength
        value={watch('new_password')}
        registration={register('new_password')}
        error={errors.new_password?.message}
      />
      <PasswordField
        id="new_password_confirm"
        label={t('sec.confirmPassword')}
        autoComplete="new-password"
        registration={register('new_password_confirm')}
        error={errors.new_password_confirm?.message}
      />
      <button type="submit" className="vw-btn vw-btn-secondary" disabled={busy}>
        {busy ? t('sec.updating') : t('sec.changePassword')}
      </button>
      <p className="vw-form-hint">
        Changing your password signs out every other device.
      </p>
    </form>
  );
}

function TwoFactorSection({ enabled, onChanged }) {
  const { t, tf } = useUi();
  const toast = useToast();
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const startSetup = async () => {
    setError(null);
    setBusy(true);
    try {
      const { data } = await setup2FA();
      setSetup(data);
    } catch (err) {
      setError(err.response?.data?.detail || t('sec.errSetup'));
    } finally {
      setBusy(false);
    }
  };

  const confirmActivate = async () => {
    setError(null);
    setBusy(true);
    try {
      await activate2FA(code.trim());
      setSetup(null);
      setCode('');
      onChanged(true);
      toast.success(t('sec.totpActive'));
    } catch (err) {
      setError(err.response?.data?.detail || t('sec.errInvalidCode'));
    } finally {
      setBusy(false);
    }
  };

  const confirmDisable = async () => {
    setError(null);
    setBusy(true);
    try {
      await disable2FA(password, code.trim());
      setPassword('');
      setCode('');
      onChanged(false);
      toast.success(t('sec.totpDisabled'));
    } catch (err) {
      setError(err.response?.data?.detail || t('sec.errBadPassword'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="vw-stack-sm">
      <div className="vw-info-row">
        <span className="vw-label">{t('sec.status')}</span>
        <Badge variant={enabled ? 'success' : 'muted'}>
          {enabled ? t('sec.enabled') : t('sec.disabled')}
        </Badge>
      </div>

      {error && <div className="vw-alert vw-alert-danger" role="alert">{error}</div>}

      {!enabled && !setup && (
        <>
          <p className="vw-form-hint">
            {t('sec.totpHint')}
          </p>
          <button type="button" className="vw-btn vw-btn-secondary" onClick={startSetup} disabled={busy}>
            {busy ? t('sec.preparing') : t('sec.enable2fa')}
          </button>
        </>
      )}

      {!enabled && setup && (
        <>
          <p className="vw-form-hint">
            {t('sec.secretHint')}
          </p>
          <code className="vw-2fa-secret" style={{ wordBreak: 'break-all' }}>
            {setup.secret}
          </code>
          <p className="vw-form-hint" style={{ wordBreak: 'break-all' }}>
            {t('sec.uriHint')} <span dir="ltr">{setup.otpauth_uri}</span>
          </p>
          <label htmlFor="totp-activate" className="vw-label">{t('sec.code6')}</label>
          <input
            id="totp-activate"
            className="vw-input"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
            autoComplete="one-time-code"
          />
          <div className="vw-btn-row">
            <button type="button" className="vw-btn vw-btn-secondary" onClick={confirmActivate} disabled={busy}>
              {busy ? t('sec.verifying') : t('sec.activate')}
            </button>
            <button type="button" className="vw-btn vw-btn-ghost" onClick={() => { setSetup(null); setError(null); }}>
              {t('common.cancel')}
            </button>
          </div>
        </>
      )}

      {enabled && (
        <>
          <label htmlFor="totp-disable-pass" className="vw-label">{t('sec.currentPassword')}</label>
          <input
            id="totp-disable-pass"
            type="password"
            className="vw-input"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <label htmlFor="totp-disable-code" className="vw-label">6-digit code</label>
          <input
            id="totp-disable-code"
            className="vw-input"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
            autoComplete="one-time-code"
          />
          <button type="button" className="vw-btn vw-btn-danger" onClick={confirmDisable} disabled={busy}>
            {busy ? t('sec.disabling') : t('sec.disable2fa')}
          </button>
        </>
      )}
    </div>
  );
}

export default function SecurityPanel() {
  const { t, dir } = useUi();
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [resendBusy, setResendBusy] = useState(false);
  const [resendLink, setResendLink] = useState(null);

  const resend = async () => {
    setResendBusy(true);
    try {
      const { data } = await sendEmailVerification();
      if (data.verify_url) setResendLink(data.verify_url);
      toast.success(data.detail || t('sec.verificationSent'));
    } catch {
      toast.error(t('sec.errVerificationSend'));
    } finally {
      setResendBusy(false);
    }
  };

  const handleTokensRotated = async ({ access, refresh }) => {
    localStorage.setItem('access_token', access);
    if (refresh) localStorage.setItem('refresh_token', refresh);
    // Refresh profile state (email_verified etc.) under the new session.
    try {
      const { data } = await getMe();
      updateUser(data);
    } catch {
      /* non-critical */
    }
  };

  return (
    <div className="vw-card" dir={dir}>
      <div className="vw-card-body vw-stack-md">
        <h3 className="vw-panel-title">{t('sec.title')}</h3>

        {!user?.email_verified && (
          <div className="vw-alert vw-alert-warning" role="status">
            <p>{t('sec.emailUnverified')}</p>
            <button type="button" className="vw-btn vw-btn-sm vw-btn-secondary" onClick={resend} disabled={resendBusy}>
              {resendBusy ? t('sec.sending') : t('sec.sendVerification')}
            </button>
            {resendLink && (
              <p className="vw-form-hint" style={{ wordBreak: 'break-all' }}>
                {t('sec.devLink')} <a href={resendLink}>{resendLink}</a>
              </p>
            )}
          </div>
        )}

        <section aria-label={t('sec.changePasswordAria')}>
          <ChangePasswordForm onRotated={handleTokensRotated} />
        </section>

        <hr className="vw-divider" />

        <section aria-label={t('sec.twoFactor')}>
          <h4 className="vw-panel-subtitle">{t('sec.twoFactor')}</h4>
          <TwoFactorSection
            enabled={Boolean(user?.totp_enabled)}
            onChanged={(nowEnabled) =>
              updateUser({
                ...user,
                totp_enabled: nowEnabled,
                email_verified: user?.email_verified ?? false,
              })
            }
          />
        </section>
      </div>
    </div>
  );
}
