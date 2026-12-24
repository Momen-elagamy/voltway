import { Link } from 'react-router-dom';
import { IconZap } from '../icons';
import { useUi } from '../../lib/ui/UiContext';

const VISUAL_PHOTO =
  'https://images.pexels.com/photos/9800029/pexels-photo-9800029.jpeg?auto=compress&cs=tinysrgb&w=1200';

const PERKS = [
  'Live charger availability across the network',
  'Guaranteed booking slots - no waiting in queues',
  'Secure payments and a full session history',
];

/**
 * Shared two-panel auth shell: branded photo panel on wide screens,
 * focused form area on the right. The photo panel collapses on mobile.
 */
export default function AuthLayout({ children }) {
  const { t, dir } = useUi();
  return (
    <div className="vw-auth-shell" dir={dir}>
      <aside className="vw-auth-aside">
        <img
          className="vw-auth-aside-img"
          src={VISUAL_PHOTO}
          alt=""
          loading="eager"
          decoding="async"
        />
        <div className="vw-auth-aside-shade" />
        <div className="vw-auth-aside-body">
          <Link to="/" className="vw-auth-brand">
            <span className="vw-auth-brand-mark"><IconZap size={13} /></span>
            VoltWay
          </Link>

          <p className="vw-auth-tagline">
            {t('Charge smarter.')}
            <br />
            {t('Everywhere you go.')}
          </p>

          <ul className="vw-auth-perks">
            {PERKS.map((perk) => (
              <li key={perk}>{t(perk)}</li>
            ))}
          </ul>

          <p className="vw-auth-quote">
            {t('The easiest way to keep every journey powered - for drivers and station owners alike.')}
          </p>
        </div>
      </aside>

      <main className="vw-auth-main">{children}</main>
    </div>
  );
}
