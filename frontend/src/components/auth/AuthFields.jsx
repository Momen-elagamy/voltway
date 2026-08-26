import { useState } from 'react';
import { IconEye, IconEyeOff } from '../icons';
import { scorePassword } from './authValidation';

export function AuthField({
  id,
  label,
  error,
  hint,
  type = 'text',
  autoComplete,
  placeholder,
  registration,
  ...rest
}) {
  return (
    <div className="vw-form-group">
      <label htmlFor={id} className="vw-label">{label}</label>
      <input
        id={id}
        type={type}
        className={`vw-input ${error ? 'vw-input-error' : ''}`}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...registration}
        {...rest}
      />
      {hint && !error && (
        <span id={`${id}-hint`} className="vw-field-hint">{hint}</span>
      )}
      {error && (
        <span id={`${id}-error`} className="vw-error" role="alert">{error}</span>
      )}
    </div>
  );
}

export function PasswordField({
  id,
  label = 'Password',
  error,
  autoComplete = 'new-password',
  placeholder,
  registration,
  showStrength = false,
  value = '',
}) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? scorePassword(value) : null;

  return (
    <div className="vw-form-group">
      <label htmlFor={id} className="vw-label">{label}</label>
      <div className="vw-password-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={`vw-input ${error ? 'vw-input-error' : ''}`}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [error ? `${id}-error` : null, strength && value ? `${id}-strength` : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          {...registration}
        />
        <button
          type="button"
          className="vw-password-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          title={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <IconEyeOff size={16} /> : <IconEye size={16} />}
        </button>
      </div>

      {strength && value ? (
        <div id={`${id}-strength`} className="vw-password-meter" data-score={strength.score}>
          <div className="vw-password-meter-track" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`vw-password-meter-seg ${i <= strength.score ? 'on' : ''}`} />
            ))}
          </div>
          <span className="vw-password-meter-label" aria-live="polite">
            {strength.label}
          </span>
        </div>
      ) : null}

      {error && (
        <span id={`${id}-error`} className="vw-error" role="alert">{error}</span>
      )}
    </div>
  );
}

export function SubmitButton({ busy, children, busyText = 'Please wait...' }) {
  return (
    <button
      type="submit"
      className="vw-btn vw-btn-primary vw-btn-block"
      disabled={busy}
      aria-busy={busy}
    >
      {busy && <span className="vw-spinner vw-btn-spinner" aria-hidden="true" />}
      {busy ? busyText : children}
    </button>
  );
}
