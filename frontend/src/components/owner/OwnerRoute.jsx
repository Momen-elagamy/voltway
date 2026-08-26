import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getHomePathForRole } from '../../navigation/roleNavigation';
import { LoadingState } from '../ui';

export default function OwnerRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState />;
  }

  if (!user) {
    // Same canonical /login entry point as every other role; the intended
    // destination is preserved so /login can return the owner here.
    return <Navigate to="/login" state={{ from: location }} replace />;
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
