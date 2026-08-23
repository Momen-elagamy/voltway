import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getHomePathForRole } from '../../navigation/roleNavigation';

export default function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="vw-loading-state" style={{ minHeight: '60vh' }}>
        <div className="vw-spinner" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to={getHomePathForRole(user.role)} replace />;

  return children;
}
