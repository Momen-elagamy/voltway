import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '../../contexts/AuthContext';
import { getOwnerApplicationStatus, ownerRegister } from '../../api/ownerAuth';
import { IconVehicle, IconZap } from '../icons';
import AuthCard from './AuthCard';
import AuthLayout from './AuthLayout';
import { AuthField, PasswordField, SubmitButton } from './AuthFields';
import { collectFieldErrors, describeAuthError } from './authErrors';
import { buildRegisterSchema } from './authValidation';
import { useUi } from '../../lib/ui/UiContext';

const COPY = {
  driver: {
    title: 'Create your driver account',
    subtitle: 'Find and reserve EV charging stations near you',
    icon: <IconVehicle size={26} />,
    submitLabel: 'Create account',
    busyLabel: 'Creating account...',
  },
  owner: {
    title: 'Become a station owner',
    subtitle: 'Apply to list your charging stations on VoltWay',
    icon: <IconZap size={26} />,
    submitLabel: 'Create owner account',
    busyLabel: 'Creating account...',
  },
};

/**
 * Single registration form for every public user type.
 * Pass userType="driver" or "owner" — fields, endpoint and post-signup
 * routing adapt automatically.
 */
export default function RegisterForm({ userType }) {
  const { t, tf } = useUi();
  const copy = COPY[userType];
  if (!copy) throw new Error(`RegisterForm: unknown userType "${userType}"`);

  const navigate = useNavigate();
  const { register: registerAndLogin } = useAuth();
  const [bannerError, setBannerError] = useState(null);
  const [serverErrors, setServerErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [shakeSignal, setShakeSignal] = useState(0);

  const schema = useMemo(() => buildRegisterSchema(), []);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone_number: '',
      password: '',
      password_confirm: '',
    },
  });

  const [passwordValue, setPasswordValue] = useState('');

  // Wrap RHF's register() so editing a field clears its server-side error
  // and the password field feeds the strength meter.
  const registerField = (name) => {
    const registration = register(name);
    return {
      ...registration,
      onChange: (event) => {
        if (name === 'password') setPasswordValue(event.target.value);
        setServerErrors((prev) => {
          if (!prev[name]) return prev;
          const next = { ...prev };
          delete next[name];
          return next;
        });
        return registration.onChange(event);
      },
    };
  };

  const onSubmit = async (values) => {
    setBannerError(null);
    setServerErrors({});
    setBusy(true);
    try {
      if (userType === 'driver') {
        await registerAndLogin({ ...values, role: 'customer' });
      } else {
        const { data } = await ownerRegister(values);
        localStorage.setItem('access_token', data.tokens.access);
        localStorage.setItem('refresh_token', data.tokens.refresh);
        const { data: statusData } = await getOwnerApplicationStatus();
        navigate(
          statusData.has_application ? '/owner/pending' : '/owner/onboarding'
        );
      }
    } catch (err) {
      const fieldErrors = collectFieldErrors(err.response?.data || {});
      if (Object.keys(fieldErrors).length > 0) {
        setServerErrors(fieldErrors);
      } else {
        setBannerError(describeAuthError(err, 'Registration failed. Please try again.'));
      }
      setShakeSignal((signal) => signal + 1);
    } finally {
      setBusy(false);
    }
  };

  const errorFor = (field) => errors[field]?.message || serverErrors[field];

  return (
    <AuthLayout>
      <AuthCard shakeSignal={shakeSignal}>
        <div className="vw-auth-logo">
          <span className="vw-auth-logo-icon">{copy.icon}</span>
        </div>
        <h2 className="vw-auth-title">{t(copy.title)}</h2>
        <p className="vw-auth-subtitle">{t(copy.subtitle)}</p>

        {bannerError && (
          <div className="vw-alert vw-alert-danger" role="alert">{t(bannerError)}</div>
        )}

        <form className="vw-auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="vw-form-row">
            <AuthField
              id="first_name"
              label={t('First name')}
              autoComplete="given-name"
              registration={registerField('first_name')}
              error={errorFor('first_name')}
            />
            <AuthField
              id="last_name"
              label={t('Last name')}
              autoComplete="family-name"
              registration={registerField('last_name')}
              error={errorFor('last_name')}
            />
          </div>

          <AuthField
            id="email"
            type="email"
            label={t('Email')}
            placeholder="you@example.com"
            autoComplete="email"
            registration={registerField('email')}
            error={errorFor('email')}
          />

          <AuthField
            id="phone_number"
            type="tel"
            label={t('Phone (optional)')}
            placeholder="555-0100"
            autoComplete="tel"
            registration={registerField('phone_number')}
            error={errorFor('phone_number')}
          />

          <PasswordField
            id="password"
            registration={registerField('password')}
            error={errorFor('password')}
            value={passwordValue}
            showStrength
          />

          <PasswordField
            id="password_confirm"
            label={t('Confirm password')}
            placeholder={t('Repeat your password')}
            registration={registerField('password_confirm')}
            error={errorFor('password_confirm')}
          />

          <SubmitButton busy={busy} busyText={copy.busyLabel}>
            {t(copy.submitLabel)}
          </SubmitButton>
        </form>

        <p className="vw-auth-footer">
          {t('Already have an account?')} <Link to="/login">{t('Sign in')}</Link>
        </p>
      </AuthCard>
    </AuthLayout>
  );
}
