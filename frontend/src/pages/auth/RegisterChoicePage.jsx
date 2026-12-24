import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE } from '../../lib/motionPresets';
import { IconVehicle, IconZap } from '../../components/icons';
import { usePageTitle } from '../../hooks/usePageTitle';
import AuthLayout from '../../components/auth/AuthLayout';
import { useUi } from '../../lib/ui/UiContext';

const CHOICES = [
  {
    type: 'driver',
    to: '/register/driver',
    icon: <IconVehicle size={26} />,
    title: 'I\u2019m a Driver',
    description: 'Find charging stations, book a slot and charge your EV.',
    points: ['Live station map', 'Instant booking', 'Charging history'],
  },
  {
    type: 'owner',
    to: '/register/owner',
    icon: <IconZap size={26} />,
    title: 'I\u2019m a Station Owner',
    description: 'List your stations, manage chargers and track revenue.',
    points: ['Station management', 'Pricing control', 'Revenue reports'],
  },
];

export default function RegisterChoicePage() {
  const { t, tf, dir, lang } = useUi();
  usePageTitle(t('Create your account'));
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  return (
    <AuthLayout>
      <motion.div
        className="vw-auth-card vw-auth-card-wide"
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
      >
        <div className="vw-auth-logo">
          <span className="vw-auth-logo-icon"><IconZap size={26} /></span>
        </div>
        <h2 className="vw-auth-title">{t('Join VoltWay')}</h2>
        <p className="vw-auth-subtitle">{t('Choose the account type that fits you.')}</p>

        <div className="vw-auth-choice-grid" role="radiogroup" aria-label={t('Account type')}>
          {CHOICES.map((choice, index) => (
            <motion.button
              key={choice.type}
              type="button"
              className="vw-choice-card"
              onClick={() => navigate(choice.to)}
              role="radio"
              aria-checked={false}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE, delay: reduceMotion ? 0 : 0.08 * (index + 1) }}
            >
              <span className="vw-choice-icon">{choice.icon}</span>
              <span className="vw-choice-title">{t(choice.title)}</span>
              <span className="vw-choice-description">{t(choice.description)}</span>
              <span className="vw-choice-points">
                {choice.points.map((point) => (
                  <span key={point} className="vw-choice-point">{t(point)}</span>
                ))}
              </span>
              <span className="vw-choice-cta">{t('Continue')}</span>
            </motion.button>
          ))}
        </div>

        <p className="vw-auth-footer">
          {t('Already have an account?')} <Link to="/login">{t('Sign in')}</Link>
        </p>
      </motion.div>
    </AuthLayout>
  );
}
