import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LoadingState } from '../ui';
import { ForbiddenPage } from '../ErrorPages';

export default function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingState />;
  }

  if (!user) return <Navigate to="/login" replace />;

  // Admins keep their home redirect (e.g. after login); everyone else gets an
  // explicit 403 screen instead of a confusing silent bounce.
  if (user.role === 'admin') return children;
  return <ForbiddenPage message="This area is restricted to VoltWay administrators." />;
}
