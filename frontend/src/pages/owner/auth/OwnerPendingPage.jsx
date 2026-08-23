import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { getOwnerApplicationStatus } from '../../../api/ownerAuth';
import { IconClock, IconX } from '../../../components/icons';

export default function OwnerPendingPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [appStatus, setAppStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getOwnerApplicationStatus()
      .then(({ data }) => {
        if (!data.has_application) {
          navigate('/owner/onboarding');
        } else if (data.status === 'approved') {
          navigate('/owner');
        } else {
          setAppStatus(data);
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  }, [navigate]);

  if (loading) {
    return (
      <div className="vw-auth-page">
        <div className="vw-auth-card">
          <div className="vw-spinner" />
        </div>
      </div>
    );
  }

  const isRejected = appStatus?.status === 'rejected';

  return (
    <div className="vw-auth-page">
      <div className="vw-auth-card" style={{ maxWidth: '480px' }}>
        <div
          className="vw-auth-logo"
          style={{ marginBottom: '1.25rem' }}
        >
          <span className="vw-auth-logo-icon">
            {isRejected ? <IconX size={28} /> : <IconClock size={28} />}
          </span>
        </div>

        <h2 className="vw-auth-title">
          {isRejected ? 'Application Rejected' : 'Application Under Review'}
        </h2>

        {isRejected ? (
          <>
            <p className="vw-auth-subtitle">
              Unfortunately, your application was not approved.
            </p>
            {appStatus.rejection_reason && (
              <div
                style={{
                  background: '#fef3cd',
                  color: '#856404',
                  padding: '0.6rem 0.75rem',
                  borderRadius: 6,
                  fontSize: '0.85rem',
                  marginBottom: '1rem',
                }}
              >
                <strong style={{ fontSize: '0.8rem' }}>Reason:</strong>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem' }}>{appStatus.rejection_reason}</p>
              </div>
            )}
            <p className="vw-auth-subtitle" style={{ marginBottom: '1.5rem' }}>
              Please update your business details and resubmit.
            </p>
            <Link
              to="/owner/onboarding"
              className="vw-btn vw-btn-primary"
              style={{ width: '100%', marginBottom: '0.75rem', textAlign: 'center' }}
            >
              Resubmit Application
            </Link>
            <button
              className="vw-btn"
              onClick={logout}
              style={{ width: '100%' }}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <p className="vw-auth-subtitle" style={{ marginBottom: '1.5rem' }}>
              Your application is being reviewed by our team. This usually takes less than 24 hours.
              You'll receive full access once approved.
            </p>
            <button
              className="vw-btn"
              onClick={logout}
              style={{ width: '100%' }}
            >
              Sign out
            </button>
          </>
        )}
      </div>
    </div>
  );
}
