import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useUi } from '../lib/ui/UiContext';
import { DEMO_MODE } from '../api/demoBackend';

/* The switch is shown where every screen in the role's navigation is written in
   both languages. Driver screens are done; the owner and admin workspaces are
   still English, so those roles keep the switch hidden until their copy lands. */
const LANG_SWITCH_ROLES = new Set(['customer', 'station_owner', 'admin']);
import { getNavItemsForRole, getNavSectionsForRole, getRoleLabel } from '../navigation/roleNavigation';
import { IconUser, IconLogout, IconMenu, IconClose, IconZap } from './icons';
import { useEffect, useRef, useState } from 'react';

export default function Header() {
  const { user, logout } = useAuth();
  const { theme, lang, toggleTheme, toggleLang, t, tl } = useUi();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuPanelRef = useRef(null);
  const triggerRef = useRef(null);
  const navItems = user ? getNavItemsForRole(user.role) : [];
  const navSections = user ? getNavSectionsForRole(user.role) : [];
  const roleLabel = user ? getRoleLabel(user.role) : '';

  // Lock body scroll while the drawer is open; Escape closes and restores focus.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    menuPanelRef.current?.querySelector('a, button')?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const allPaths = [...new Set([
    ...navItems.map((item) => item.to),
    ...navSections.flatMap((section) => section.items.map((item) => item.to)),
  ])];

  // Longest matching prefix wins so /stations/map doesn't light up /stations too.
  const activePath = allPaths
    .filter((p) => location.pathname === p || location.pathname.startsWith(p + '/'))
    .sort((a, b) => b.length - a.length)[0] || null;

  const isActive = (path) => activePath === path;

  return (
    <>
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
                  {tl(item.label)}
                </Link>
              ))}
            </nav>
          )}

          <div className="vw-customer-actions">
            {DEMO_MODE && <span className="vw-demo-badge">Demo</span>}
            <button
              type="button"
              className="vw-btn-icon"
              onClick={toggleTheme}
              aria-label={t('common.theme')}
              title={t('common.theme')}
            >
              {theme === 'dark' ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.7"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5 8.7 8.7 0 1 0 20.5 14.2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg>
              )}
            </button>
            {user && LANG_SWITCH_ROLES.has(user.role) && <button
              type="button"
              className="vw-btn-icon"
              onClick={toggleLang}
              aria-label={t('common.language')}
              title={t('common.language')}
            >
              {lang === 'ar' ? 'EN' : 'ع'}
            </button>}
            {user ? (
              <>
                <button
                  ref={triggerRef}
                  className="vw-btn-icon vw-mobile-trigger"
                  onClick={() => setMobileOpen((open) => !open)}
                  aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
                  aria-expanded={mobileOpen}
                  aria-controls="vw-mobile-menu"
                >
                  {mobileOpen ? <IconClose size={18} /> : <IconMenu size={18} />}
                </button>
                <Link to="/profile" className="vw-customer-nav-link vw-profile-link" onClick={() => setMobileOpen(false)}>
                  <div className="vw-customer-avatar">
                    {(tl(user.first_name)?.[0] || user.email?.[0] || 'U').toUpperCase()}
                  </div>
                  <span className="vw-profile-name">{tl(user.first_name) || user.email}</span>
                </Link>
                <button className="vw-btn-icon" onClick={logout} title="Sign out" aria-label="Sign out">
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
      </div>

      {user && mobileOpen && <button className="vw-mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}

      {user && (
        <div
          id="vw-mobile-menu"
          ref={menuPanelRef}
          className={`vw-mobile-menu ${mobileOpen ? 'open' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div className="vw-mobile-menu-head">
            <div className="vw-mobile-menu-user">
              <div className="vw-customer-avatar">
                {(tl(user.first_name)?.[0] || user.email?.[0] || 'U').toUpperCase()}
              </div>
              <div>
                <strong>{tl(user.first_name) || user.email}</strong>
                <span>{tl(roleLabel)}</span>
              </div>
            </div>
            <button className="vw-btn-icon" aria-label="Close navigation" onClick={() => setMobileOpen(false)}>
              <IconClose size={18} />
            </button>
          </div>
          <div className="vw-mobile-menu-scroll">
            {navSections.map((section) => (
              <div key={section.label} className="vw-mobile-menu-section">
                <div className="vw-mobile-menu-section-label">{tl(section.label)}</div>
                {section.items.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`vw-customer-nav-link ${isActive(item.to) ? 'active' : ''}`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.icon && <item.icon size={16} />}
                    {tl(item.label)}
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
    </>
  );
}
