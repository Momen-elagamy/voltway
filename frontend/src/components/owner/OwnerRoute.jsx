import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getHomePathForRole } from '../../navigation/roleNavigation';

export default function OwnerRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/owner/login" replace />;
  }

  if (user.role !== 'station_owner') {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  if (user.onboarding_status === 'pending') {
    return <Navigate to="/owner/pending" replace />;
  }
  if (user.onboarding_status === 'rejected') {
    return <Navigate to="/owner/pending" replace />;
  }
  if (!user.onboarding_status) {
    return <Navigate to="/owner/onboarding" replace />;
  }

  return children;
}
