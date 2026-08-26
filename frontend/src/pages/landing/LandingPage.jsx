import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { getHomePathForRole } from '../../navigation/roleNavigation';
import { EASE } from '../../lib/motionPresets';
import { usePageTitle } from '../../hooks/usePageTitle';
import {
  IconBooking,
  IconMaintenance,
  IconMap,
  IconPricing,
  IconRevenue,
  IconShield,
  IconStation,
  IconZap,
} from '../../components/icons';
import './LandingPage.css';

/* Curated EV-charging photography only (ChutterSnap EV series + Tesla charging). */
const HERO_IMAGE =
  'https://images.pexels.com/photos/9800029/pexels-photo-9800029.jpeg?auto=compress&cs=tinysrgb&w=1920';

const STATS = [
  { value: '24/7', label: 'Live availability' },
  { value: '4 min', label: 'Average booking flow' },
  { value: '150 kW', label: 'Fast-hub ready' },
  { value: '360°', label: 'Owner operations' },
];

const AUDIENCES = [
  {
    id: 'drivers',
    eyebrow: 'For drivers',
    title: 'Reserve first. Charge with confidence.',
    text: 'See nearby stations, live connector status and pricing before you arrive - then book, charge and pay in one simple journey.',
    points: ['Live map & availability', 'Guaranteed time slots', 'Sessions history & receipts'],
    image:
      'https://images.pexels.com/photos/110844/pexels-photo-110844.jpeg?auto=compress&cs=tinysrgb&w=1400',
    cta: { label: 'Start as Driver', to: '/register/driver' },
  },
  {
    id: 'owners',
    eyebrow: 'For station owners',
    title: 'Control every charger from one workspace.',
    text: 'Manage stations, chargers, schedules, staff, maintenance, payouts and revenue reports - without spreadsheets.',
    points: ['Central station management', 'Dynamic kWh pricing', 'Revenue & payout reports'],
    image:
      'https://images.pexels.com/photos/9800009/pexels-photo-9800009.jpeg?auto=compress&cs=tinysrgb&w=1400',
    cta: { label: 'Join as Owner', to: '/register/owner' },
  },
];

const FEATURES = [
  { icon: IconMap, title: 'Live Map', text: 'Search stations and view availability before arrival.' },
  { icon: IconBooking, title: 'Smart Booking', text: 'Reserve slots and keep every session predictable.' },
  { icon: IconPricing, title: 'Pricing Control', text: 'Set kWh rates, charger pricing and schedules.' },
  { icon: IconRevenue, title: 'Revenue View', text: 'Track sessions, payouts and performance live.' },
  { icon: IconMaintenance, title: 'Maintenance Flow', text: 'Resolve charger issues before downtime spreads.' },
  { icon: IconShield, title: 'Admin Review', text: 'Approve owners and audit network-wide activity.' },
];

const OPERATIONS = [
  'Connector health',
  'Queue pressure',
  'Daily sessions',
  'Revenue trend',
  'Maintenance alerts',
];

const STATION_TYPES = [
  {
    key: 'dc',
    name: 'DC Fast Hub',
    metric: '150 kW',
    text: 'High-power corridors and commercial destinations.',
  },
  {
    key: 'city',
    name: 'Urban Station',
    metric: '24/7',
    text: 'Neighborhood charging with simple reservations.',
  },
  {
    key: 'fleet',
    name: 'Fleet Depot',
    metric: 'Multi-bay',
    text: 'Operational charging for teams and repeat usage.',
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0 },
};

export default function LandingPage() {
  usePageTitle('Find & reserve EV charging');
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  const dashboardPath = useMemo(() => {
    if (!user) return '/login';
    return getHomePathForRole(user.role);
  }, [user]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="vwlp-page">
      <header className={`vwlp-nav-wrap ${scrolled ? 'is-scrolled' : ''}`}>
        <nav className="vwlp-nav" aria-label="Landing navigation">
          <a href="#top" className="vwlp-brand">
            <span className="vwlp-brand-mark"><IconZap size={13} /></span>
            VoltWay
          </a>

          <div className="vwlp-menu">
            <a href="#drivers">Drivers</a>
            <a href="#owners">Owners</a>
            <a href="#platform">Platform</a>
            <a href="#stations">Stations</a>
          </div>

          <div className="vwlp-nav-actions">
            <Link to={dashboardPath} className="vwlp-nav-link">Account</Link>
            {!user && <Link to="/register" className="vwlp-nav-pill">Get Started</Link>}
          </div>
        </nav>
      </header>

      <main>
        {/* ================= HERO ================= */}
        <section id="top" className="vwlp-hero">
          <img
            className="vwlp-hero-img"
            src={HERO_IMAGE}
            alt="An electric vehicle plugged into a fast charging station"
            fetchPriority="high"
            decoding="async"
          />
          <div className="vwlp-hero-shade" />
          <motion.div
            className="vwlp-hero-content"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EASE }}
          >
            <p className="vwlp-kicker">EV charging network</p>
            <h1>
              Charge smarter.{' '}
              <span className="vwlp-accent">Everywhere you go.</span>
            </h1>
            <p className="vwlp-hero-lede">
              One network connecting drivers to reliable chargers - and giving owners complete
              control of every charger, price and payout.
            </p>
            <div className="vwlp-hero-actions">
              <Link to="/register/driver" className="vwlp-button vwlp-button-primary vwlp-glow">
                Find a Charger
              </Link>
              <Link to="/register/owner" className="vwlp-button vwlp-button-frost">
                Manage a Station
              </Link>
            </div>
            <ul className="vwlp-hero-meta">
              <li>No queue surprises</li>
              <li>Pay inside the app</li>
              <li>Live connector status</li>
            </ul>
          </motion.div>
        </section>

        {/* ================= STATS ================= */}
        <section className="vwlp-stats-wrap">
          <div className="vwlp-stats" aria-label="VoltWay highlights">
            {STATS.map((stat, index) => (
              <motion.div
                key={stat.label}
                className="vwlp-stat"
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.5, ease: EASE, delay: index * 0.08 }}
              >
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ================= AUDIENCES ================= */}
        <section className="vwlp-audience-grid">
          {AUDIENCES.map((item, index) => (
            <article
              key={item.id}
              id={item.id}
              className={`vwlp-audience ${index % 2 ? 'is-reversed' : ''}`}
            >
              <motion.div
                className="vwlp-audience-media"
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, ease: EASE }}
              >
                <img src={item.image} alt={item.title} loading="lazy" referrerPolicy="no-referrer" />
              </motion.div>

              <motion.div
                className="vwlp-audience-copy"
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, ease: EASE, delay: 0.08 }}
              >
                <p className="vwlp-kicker">{item.eyebrow}</p>
                <h2>{item.title}</h2>
                <p>{item.text}</p>
                <ul className="vwlp-check-list">
                  {item.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
                <Link to={item.cta.to} className="vwlp-inline-link">{item.cta.label}</Link>
              </motion.div>
            </article>
          ))}
        </section>

        {/* ================= PLATFORM ================= */}
        <section id="platform" className="vwlp-section vwlp-platform">
          <div className="vwlp-section-head">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <p className="vwlp-kicker">Platform modules</p>
              <h2>Everything the network needs, arranged in focused tools.</h2>
            </motion.div>
          </div>

          <div className="vwlp-feature-grid">
            {FEATURES.map((feature, index) => (
              <motion.article
                key={feature.title}
                className="vwlp-feature-card"
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, ease: EASE, delay: (index % 3) * 0.07 }}
              >
                <span className="vwlp-feature-icon">{<feature.icon size={19} />}</span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </motion.article>
            ))}
          </div>
        </section>

        {/* ================= MID CTA ================= */}
        <section className="vwlp-mid-cta">
          <motion.div
            className="vwlp-mid-cta-inner"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <div>
              <h2>Ready to plug in?</h2>
              <p>Create a free account in under two minutes.</p>
            </div>
            <Link to="/register/driver" className="vwlp-button vwlp-button-light">
              Create your account
            </Link>
          </motion.div>
        </section>

        {/* ================= LIVE OPS ================= */}
        <section className="vwlp-ops">
          <motion.div
            className="vwlp-ops-copy"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <p className="vwlp-kicker">Live operations</p>
            <h2>See what matters before it becomes a queue.</h2>
            <p>Owners and admins get a fast read on charger state, demand, revenue and maintenance pressure.</p>
          </motion.div>

          <motion.div
            className="vwlp-ops-panel"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, ease: EASE, delay: 0.1 }}
          >
            <div className="vwlp-ops-header">
              <span>Network Command</span>
              <strong><span className="vwlp-live-dot" /> Live</strong>
            </div>
            <div className="vwlp-ops-chart" aria-hidden="true">
              {[42, 68, 54, 82, 73, 91, 63].map((height, i) => (
                <motion.span
                  key={i}
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.55, ease: EASE, delay: i * 0.06 }}
                  style={{ height: `${height}%`, transformOrigin: 'bottom' }}
                />
              ))}
            </div>
            <div className="vwlp-ops-list">
              {OPERATIONS.map((item, index) => (
                <div key={item}>
                  <span>{item}</span>
                  <strong>{index === 1 ? 'Moderate' : index === 4 ? '2 open' : 'Healthy'}</strong>
                </div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* ================= STATION TYPES ================= */}
        <section id="stations" className="vwlp-section vwlp-stations-section">
          <div className="vwlp-section-head">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <p className="vwlp-kicker">Station profiles</p>
              <h2>Built for every kind of charge point.</h2>
            </motion.div>
          </div>

          <div className="vwlp-type-grid">
            {STATION_TYPES.map((type, index) => (
              <motion.article
                key={type.key}
                className="vwlp-type-card"
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, ease: EASE, delay: index * 0.09 }}
              >
                <div className="vwlp-type-top">
                  <span className="vwlp-type-icon"><IconStation size={22} /></span>
                  <em className="vwlp-type-metric">{type.metric}</em>
                </div>
                <h3>{type.name}</h3>
                <p>{type.text}</p>
              </motion.article>
            ))}
          </div>
        </section>

        {/* ================= FINAL CTA ================= */}
        <section className="vwlp-final">
          <motion.div
            className="vwlp-final-copy"
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <p className="vwlp-kicker">Start now</p>
            <h2>Power the next stop.</h2>
            <p>VoltWay gives drivers a faster way to charge and owners a sharper way to run stations.</p>
            <Link to={dashboardPath} className="vwlp-button vwlp-button-primary vwlp-glow vwlp-button-lg">
              {user ? 'Open Dashboard' : 'Start with VoltWay'}
            </Link>
          </motion.div>
        </section>
      </main>

      <footer className="vwlp-footer">
        <div className="vwlp-footer-inner">
          <div className="vwlp-footer-brand">
            <span className="vwlp-footer-mark"><IconZap size={12} /></span>
            VoltWay
          </div>
          <nav className="vwlp-footer-links" aria-label="Footer">
            <a href="#drivers">Drivers</a>
            <a href="#owners">Owners</a>
            <a href="#platform">Platform</a>
            <Link to="/login">Sign in</Link>
          </nav>
          <p className="vwlp-footer-note">© {new Date().getFullYear()} VoltWay. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
