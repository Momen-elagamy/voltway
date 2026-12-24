import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { verifyEmail } from '../../api/auth';
import AuthCard from '../../components/auth/AuthCard';
import AuthLayout from '../../components/auth/AuthLayout';
import { usePageTitle } from '../../hooks/usePageTitle';
import { IconZap } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

export default function VerifyEmailPage() {
  const { t, tf, dir, lang } = useUi();
  usePageTitle(t('Verify email'));
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [state, setState] = useState(token ? 'verifying' : 'missing');
  const [detail, setDetail] = useState('');
  const attempted = useRef(false);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;
    verifyEmail(token)
      .then(({ data }) => {
        setState('success');
        setDetail(data.email ? tf('{email} is now verified.', { email: data.email }) : t('Your email is verified.'));
      })
      .catch((err) => {
        setState('error');
        setDetail(err.response?.data?.detail || 'This verification link is invalid or has expired.');
      });
  }, [token]);

  return (
    <AuthLayout>
      <AuthCard>
        <div className="vw-auth-logo">
          <span className="vw-auth-logo-icon"><IconZap size={22} /></span>
        </div>
        <h2 className="vw-auth-title">{t('Email verification')}</h2>

        {state === 'verifying' && (
          <p className="vw-auth-subtitle" role="status">{t('Verifying your email…')}</p>
        )}
        {state === 'success' && (
          <>
            <div className="vw-alert vw-alert-success" role="status">{t(detail)}</div>
            <p className="vw-auth-footer">
              <Link to="/dashboard">{t('Continue to your dashboard')}</Link>
            </p>
          </>
        )}
        {state === 'error' && (
          <>
            <div className="vw-alert vw-alert-danger" role="alert">{t(detail)}</div>
            <p className="vw-auth-subtitle">
              {t('You can request a new verification email from your profile page.')}
            </p>
            <p className="vw-auth-footer">
              <Link to="/login">{t('Back to sign in')}</Link>
            </p>
          </>
        )}
        {state === 'missing' && (
          <>
            <p className="vw-auth-subtitle">
              {t('This page needs a verification token. Use the link from your email.')}
            </p>
            <p className="vw-auth-footer">
              <Link to="/login">{t('Back to sign in')}</Link>
            </p>
          </>
        )}
      </AuthCard>
    </AuthLayout>
  );
}
