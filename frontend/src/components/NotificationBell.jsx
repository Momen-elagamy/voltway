import { Link } from 'react-router-dom';
import useUnreadNotifications from '../hooks/useUnreadNotifications';
import { useAuth } from '../contexts/AuthContext';

const NOTIFICATIONS_PATH = {
  customer: '/notifications',
  station_owner: '/owner/notifications',
  admin: '/admin/notifications',
};

export default function NotificationBell() {
  const { user } = useAuth();
  const enabled = Boolean(user);
  const unread = useUnreadNotifications(enabled);
  const path = NOTIFICATIONS_PATH[user?.role] || '/notifications';

  return (
    <Link
      to={path}
      className="vw-bell"
      aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ''}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {unread > 0 && (
        <span className="vw-bell-badge" aria-hidden="true">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </Link>
  );
}
