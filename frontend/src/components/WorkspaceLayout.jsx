import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getNavSectionsForRole, getRoleLabel } from '../navigation/roleNavigation';
import NotificationBell from './NotificationBell';
import { IconChevronLeft, IconChevronRight, IconClose, IconLogout, IconMenu } from './icons';
import { useUi } from '../lib/ui/UiContext';

export default function WorkspaceLayout({ role }) {
  const { user, logout } = useAuth();
  const { t, tl, dir } = useUi();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();
  const navSections = useMemo(() => getNavSectionsForRole(role), [role]);
  const roleLabel = getRoleLabel(role);
  const profilePath = role === 'admin' ? '/admin/profile' : role === 'station_owner' ? '/owner/profile' : '/profile';

  // Lock scroll and support Escape while the mobile drawer is open.
  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileNavOpen]);

  const currentLabel = useMemo(() => {
    const matchingItems = navSections
      .flatMap((section) => section.items)
      .filter((item) => (
        item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
      ))
      .sort((a, b) => b.to.length - a.to.length);

    return tl(matchingItems[0]?.label || roleLabel);
  }, [location.pathname, navSections, roleLabel, tl]);

  const layoutClass = role === 'admin' ? 'vw-admin-layout' : 'vw-admin-layout vw-owner-layout';

  return (
    <div className={layoutClass} dir={dir}>
      {mobileNavOpen && <button className="vw-mobile-backdrop vw-workspace-backdrop" aria-label={t('Close navigation')} onClick={() => setMobileNavOpen(false)} />}

      <aside
        className={`vw-sidebar ${collapsed ? 'collapsed' : ''} ${mobileNavOpen ? 'mobile-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={t('Workspace navigation')}
      >
        <div className="vw-sidebar-header">
          <span className="vw-sidebar-brand">VoltWay</span>
          <button className="vw-sidebar-mobile-close" onClick={() => setMobileNavOpen(false)} aria-label={t('Close navigation')}>
            <IconClose size={18} />
          </button>
          <button className="vw-sidebar-toggle" onClick={() => setCollapsed(!collapsed)} aria-label={t('Toggle sidebar')}>
            {collapsed ? <IconChevronRight size={16} /> : <IconChevronLeft size={16} />}
          </button>
        </div>

        <div className="vw-sidebar-nav">
          {navSections.map((section) => (
            <div key={section.label} className="vw-sidebar-section">
              <div className="vw-sidebar-section-label">{tl(section.label)}</div>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `vw-sidebar-link ${isActive ? 'active' : ''}`}
                  title={collapsed ? tl(item.label) : undefined}
                  onClick={() => setMobileNavOpen(false)}
                >
                  <item.icon size={18} />
                  <span>{tl(item.label)}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </div>

        <div className="vw-sidebar-footer">
          <Link to={profilePath} className="vw-sidebar-user" title={t('Open profile')}>
            <div className="vw-sidebar-user-avatar">
              {(user?.first_name?.[0] || user?.email?.[0] || roleLabel[0] || 'U').toUpperCase()}
            </div>
            <div className="vw-sidebar-user-info">
              <div className="vw-sidebar-user-name">{tl(user?.first_name) || roleLabel}</div>
              <div className="vw-sidebar-user-email">{user?.email}</div>
            </div>
          </Link>
          <button className="vw-sidebar-link" onClick={() => { setMobileNavOpen(false); logout(); }} title={t('Sign out')}>
            <IconLogout size={18} />
            <span>{t('Sign out')}</span>
          </button>
        </div>
      </aside>

      <div className="vw-admin-main">
        <header className="vw-topbar">
          <div className="vw-topbar-left">
            <button className="vw-btn-icon vw-workspace-menu" onClick={() => setMobileNavOpen(true)} aria-label={t('Open navigation')}>
              <IconMenu size={18} />
            </button>
            <h2 className="vw-topbar-title">{currentLabel}</h2>
          </div>
          <div className="vw-topbar-right">
            <NotificationBell />
            <span className="vw-topbar-role">{tl(roleLabel)}</span>
          </div>
        </header>
        <main className="vw-admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
