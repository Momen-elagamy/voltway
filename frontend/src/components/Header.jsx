import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getNavItemsForRole, getNavSectionsForRole, getRoleLabel } from '../navigation/roleNavigation';
import { IconUser, IconLogout, IconMenu, IconClose, IconZap } from './icons';
import { useState } from 'react';

export default function Header() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = user ? getNavItemsForRole(user.role) : [];
  const navSections = user ? getNavSectionsForRole(user.role) : [];
  const roleLabel = user ? getRoleLabel(user.role) : '';

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <div className="vw-customer-header">
      <div className="vw-customer-header-inner">
        <Link to="/" className="vw-customer-brand" onClick={() => setMobileOpen(false)}>
          <span className="vw-auth-logo-icon"><IconZap size={14} /></span>
          VoltWay
        </Link>

        {user && (
          <nav className="vw-customer-nav">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`vw-customer-nav-link ${isActive(item.to) ? 'active' : ''}`}
              >
                {item.icon && <item.icon size={16} />}
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="vw-customer-actions">
          {user ? (
            <>
              <button
                className="vw-btn-icon vw-mobile-trigger"
                onClick={() => setMobileOpen((open) => !open)}
                aria-label="Toggle navigation"
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <IconClose size={18} /> : <IconMenu size={18} />}
              </button>
              <Link to="/profile" className="vw-customer-nav-link vw-profile-link" onClick={() => setMobileOpen(false)}>
                <div className="vw-customer-avatar">
                  {(user.first_name?.[0] || user.email?.[0] || 'U').toUpperCase()}
                </div>
                <span className="vw-profile-name">{user.first_name || user.email}</span>
              </Link>
              <button className="vw-btn-icon" onClick={logout} title="Sign out">
                <IconLogout size={18} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="vw-btn vw-btn-ghost vw-btn-sm">Sign in</Link>
              <Link to="/register" className="vw-btn vw-btn-primary vw-btn-sm">Get Started</Link>
            </>
          )}
        </div>
      </div>

      {user && mobileOpen && <button className="vw-mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}

      {user && (
        <div className={`vw-mobile-menu ${mobileOpen ? 'open' : ''}`}>
          <div className="vw-mobile-menu-head">
            <div className="vw-mobile-menu-user">
              <div className="vw-customer-avatar">
                {(user.first_name?.[0] || user.email?.[0] || 'U').toUpperCase()}
              </div>
              <div>
                <strong>{user.first_name || user.email}</strong>
                <span>{roleLabel}</span>
              </div>
            </div>
            <button className="vw-btn-icon" aria-label="Close navigation" onClick={() => setMobileOpen(false)}>
              <IconClose size={18} />
            </button>
          </div>
          <div className="vw-mobile-menu-scroll">
            {navSections.map((section) => (
              <div key={section.label} className="vw-mobile-menu-section">
                <div className="vw-mobile-menu-section-label">{section.label}</div>
                {section.items.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`vw-customer-nav-link ${isActive(item.to) ? 'active' : ''}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.icon && <item.icon size={16} />}
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <div className="vw-mobile-menu-actions">
            <Link to="/profile" className="vw-customer-nav-link" onClick={() => setMobileOpen(false)}>
              <IconUser size={16} /> Profile
            </Link>
            <button className="vw-customer-nav-link vw-mobile-logout" onClick={() => { logout(); setMobileOpen(false); }}>
              <IconLogout size={16} /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
