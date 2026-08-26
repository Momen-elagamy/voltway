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

const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Enter your current password.'),
    new_password: z.string().min(8, 'Use at least 8 characters.'),
    new_password_confirm: z.string().min(1, 'Confirm the new password.'),
  })
  .refine((v) => v.new_password === v.new_password_confirm, {
    path: ['new_password_confirm'],
    message: 'Passwords do not match.',
  });

function ChangePasswordForm({ onRotated }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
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
          'Could not update your password.',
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
        label="Current password"
        autoComplete="current-password"
        registration={register('current_password')}
        error={errors.current_password?.message}
      />
      <PasswordField
        id="new_password"
        label="New password"
        autoComplete="new-password"
        showStrength
        value={watch('new_password')}
        registration={register('new_password')}
        error={errors.new_password?.message}
      />
      <PasswordField
        id="new_password_confirm"
        label="Confirm new password"
        autoComplete="new-password"
        registration={register('new_password_confirm')}
        error={errors.new_password_confirm?.message}
      />
      <button type="submit" className="vw-btn vw-btn-primary" disabled={busy}>
        {busy ? 'Updating…' : 'Change password'}
      </button>
      <p className="vw-form-hint">
        Changing your password signs out every other device.
      </p>
    </form>
  );
}

function TwoFactorSection({ enabled, onChanged }) {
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
      setError(err.response?.data?.detail || 'Could not start setup.');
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
      toast.success('Two-factor authentication is now active.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid code. Try again.');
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
      toast.success('Two-factor authentication disabled.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Password or code is incorrect.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="vw-stack-sm">
      <div className="vw-info-row">
        <span className="vw-label">Status</span>
        <Badge variant={enabled ? 'success' : 'muted'}>
          {enabled ? 'Enabled' : 'Disabled'}
        </Badge>
      </div>

      {error && <div className="vw-alert vw-alert-danger" role="alert">{error}</div>}

      {!enabled && !setup && (
        <>
          <p className="vw-form-hint">
            Add a one-time code step to sign-in using any TOTP authenticator app
            (Google Authenticator, Authy, 1Password…).
          </p>
          <button type="button" className="vw-btn vw-btn-primary" onClick={startSetup} disabled={busy}>
            {busy ? 'Preparing…' : 'Enable 2FA'}
          </button>
        </>
      )}

      {!enabled && setup && (
        <>
          <p className="vw-form-hint">
            Add this secret in your authenticator app, then enter the 6-digit code:
          </p>
          <code className="vw-2fa-secret" style={{ wordBreak: 'break-all' }}>
            {setup.secret}
          </code>
          <p className="vw-form-hint" style={{ wordBreak: 'break-all' }}>
            Or paste this URI into your app: {setup.otpauth_uri}
          </p>
          <label htmlFor="totp-activate" className="vw-label">6-digit code</label>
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
            <button type="button" className="vw-btn vw-btn-primary" onClick={confirmActivate} disabled={busy}>
              {busy ? 'Verifying…' : 'Activate'}
            </button>
            <button type="button" className="vw-btn vw-btn-ghost" onClick={() => { setSetup(null); setError(null); }}>
              Cancel
            </button>
          </div>
        </>
      )}

      {enabled && (
        <>
          <label htmlFor="totp-disable-pass" className="vw-label">Current password</label>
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
            {busy ? 'Disabling…' : 'Disable 2FA'}
          </button>
        </>
      )}
    </div>
  );
}

export default function SecurityPanel() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [resendBusy, setResendBusy] = useState(false);
  const [resendLink, setResendLink] = useState(null);

  const resend = async () => {
    setResendBusy(true);
    try {
      const { data } = await sendEmailVerification();
      if (data.verify_url) setResendLink(data.verify_url);
      toast.success(data.detail || 'Verification email sent.');
    } catch {
      toast.error('Could not send the verification email.');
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
    <div className="vw-card">
      <div className="vw-card-body vw-stack-md">
        <h3 className="vw-panel-title">Security</h3>

        {!user?.email_verified && (
          <div className="vw-alert vw-alert-warning" role="status">
            <p>Your email is not verified yet.</p>
            <button type="button" className="vw-btn vw-btn-sm vw-btn-primary" onClick={resend} disabled={resendBusy}>
              {resendBusy ? 'Sending…' : 'Send verification email'}
            </button>
            {resendLink && (
              <p className="vw-form-hint" style={{ wordBreak: 'break-all' }}>
                Dev link: <a href={resendLink}>{resendLink}</a>
              </p>
            )}
          </div>
        )}

        <section aria-label="Change password">
          <ChangePasswordForm onRotated={handleTokensRotated} />
        </section>

        <hr className="vw-divider" />

        <section aria-label="Two-factor authentication">
          <h4 className="vw-panel-subtitle">Two-factor authentication</h4>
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
