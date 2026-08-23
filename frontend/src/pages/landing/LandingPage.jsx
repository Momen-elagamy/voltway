import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getHomePathForRole } from '../../navigation/roleNavigation';
import './LandingPage.css';

const HERO_IMAGE =
  'https://images.pexels.com/photos/9800029/pexels-photo-9800029.jpeg?auto=compress&cs=tinysrgb&w=2400';

const STATS = [
  { value: '24/7', label: 'live availability' },
  { value: '4 min', label: 'average booking flow' },
  { value: '150 kW', label: 'fast hub ready' },
  { value: '360°', label: 'owner operations' },
];

const AUDIENCES = [
  {
    id: 'drivers',
    eyebrow: 'For drivers',
    title: 'Reserve first. Charge with confidence.',
    text: 'Drivers see nearby stations, connector status, pricing, directions, bookings, and payments in one simple journey.',
    image: 'https://images.pexels.com/photos/110844/pexels-photo-110844.jpeg?auto=compress&cs=tinysrgb&w=1800',
    cta: { label: 'Start as Driver', to: '/register/driver' },
  },
  {
    id: 'owners',
    eyebrow: 'For station owners',
    title: 'Control every charger from one clean workspace.',
    text: 'Owners manage stations, chargers, schedules, sessions, staff, maintenance, payouts, reviews, and revenue reports.',
    image: 'https://images.pexels.com/photos/8721318/pexels-photo-8721318.jpeg?auto=compress&cs=tinysrgb&w=1800',
    cta: { label: 'Join as Owner', to: '/register/owner' },
  },
];

const FEATURES = [
  { title: 'Live Map', text: 'Search charging stations and view availability before arrival.' },
  { title: 'Smart Booking', text: 'Reserve slots, prevent queues, and keep sessions predictable.' },
  { title: 'Pricing Control', text: 'Set kWh rates, charger-level pricing, and station schedules.' },
  { title: 'Revenue View', text: 'Track sessions, payouts, reviews, and operational performance.' },
  { title: 'Maintenance Flow', text: 'Open, assign, and resolve charger issues before downtime spreads.' },
  { title: 'Admin Review', text: 'Approve owners, audit platform activity, and monitor station quality.' },
];

const OPERATIONS = [
  'Connector health',
  'Queue pressure',
  'Daily sessions',
  'Revenue trend',
  'Maintenance alerts',
];

const CONFIG_OPTIONS = [
  {
    key: 'dc',
    name: 'DC Fast Hub',
    metric: '150 kW',
    detail: 'High-traffic routes and commercial destinations.',
    image: 'https://images.pexels.com/photos/3729464/pexels-photo-3729464.jpeg?auto=compress&cs=tinysrgb&w=2200',
  },
  {
    key: 'city',
    name: 'Urban Station',
    metric: '24/7',
    detail: 'Neighborhood charging with simple reservations.',
    image: 'https://images.pexels.com/photos/7516545/pexels-photo-7516545.jpeg?auto=compress&cs=tinysrgb&w=2200',
  },
  {
    key: 'fleet',
    name: 'Fleet Depot',
    metric: 'Multi bay',
    detail: 'Operational charging for teams and repeat usage.',
    image: 'https://images.pexels.com/photos/3862627/pexels-photo-3862627.jpeg?auto=compress&cs=tinysrgb&w=2200',
  },
];

const GALLERY = [
  {
    title: 'Book',
    text: 'Pick a charger before you arrive.',
    image: 'https://images.pexels.com/photos/9800009/pexels-photo-9800009.jpeg?auto=compress&cs=tinysrgb&w=1600',
  },
  {
    title: 'Charge',
    text: 'Start sessions with real-time state.',
    image: 'https://images.pexels.com/photos/4483610/pexels-photo-4483610.jpeg?auto=compress&cs=tinysrgb&w=1600',
  },
  {
    title: 'Operate',
    text: 'Run sites from owner dashboards.',
    image: 'https://images.pexels.com/photos/6153354/pexels-photo-6153354.jpeg?auto=compress&cs=tinysrgb&w=1600',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [activeConfig, setActiveConfig] = useState(CONFIG_OPTIONS[0]);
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

  useEffect(() => {
    const elements = document.querySelectorAll('.vwlp-reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('is-visible');
        });
      },
      { threshold: 0.16 },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="vwlp-page">
      <header className={`vwlp-nav-wrap ${scrolled ? 'is-scrolled' : ''}`}>
        <nav className="vwlp-nav" aria-label="Landing navigation">
          <a href="#top" className="vwlp-brand">VoltWay</a>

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
        <section
          id="top"
          className="vwlp-hero"
          style={{ backgroundImage: `url(${HERO_IMAGE})` }}
        >
          <div className="vwlp-hero-shade" />
          <div className="vwlp-hero-content vwlp-reveal">
            <p className="vwlp-kicker">EV charging network</p>
            <h1>VoltWay</h1>
            <p>Find chargers, reserve slots, start sessions, pay securely, and run station operations from one premium platform.</p>
            <div className="vwlp-hero-actions">
              <Link to="/register/driver" className="vwlp-button vwlp-button-dark">Find a Charger</Link>
              <Link to="/register/owner" className="vwlp-button vwlp-button-light">Manage a Station</Link>
            </div>
          </div>
        </section>

        <section className="vwlp-stats" aria-label="VoltWay highlights">
          {STATS.map((stat) => (
            <div key={stat.label} className="vwlp-stat vwlp-reveal">
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </section>

        <section className="vwlp-section vwlp-intro">
          <div className="vwlp-section-head vwlp-reveal">
            <p className="vwlp-kicker">One product, three workspaces</p>
            <h2>Designed around the real charging workflow.</h2>
            <p>VoltWay separates the experience for drivers, station owners, and admins while keeping the network data connected.</p>
          </div>
        </section>

        <section className="vwlp-audience-grid">
          {AUDIENCES.map((item, index) => (
            <article
              key={item.id}
              id={item.id}
              className={`vwlp-audience ${index % 2 ? 'is-reversed' : ''}`}
            >
              <div className="vwlp-audience-media vwlp-reveal">
                <img src={item.image} alt={item.title} loading="lazy" referrerPolicy="no-referrer" />
              </div>
              <div className="vwlp-audience-copy vwlp-reveal">
                <p className="vwlp-kicker">{item.eyebrow}</p>
                <h2>{item.title}</h2>
                <p>{item.text}</p>
                <Link to={item.cta.to} className="vwlp-inline-link">{item.cta.label}</Link>
              </div>
            </article>
          ))}
        </section>

        <section id="platform" className="vwlp-section vwlp-platform">
          <div className="vwlp-section-head vwlp-reveal">
            <p className="vwlp-kicker">Platform modules</p>
            <h2>Everything the network needs, arranged in focused tools.</h2>
          </div>

          <div className="vwlp-feature-grid">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="vwlp-feature-card vwlp-reveal">
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="vwlp-ops">
          <div className="vwlp-ops-copy vwlp-reveal">
            <p className="vwlp-kicker">Live operations</p>
            <h2>See what matters before it becomes a queue.</h2>
            <p>Owners and admins get a fast read on charger state, demand, revenue, and maintenance pressure.</p>
          </div>
          <div className="vwlp-ops-panel vwlp-reveal">
            <div className="vwlp-ops-header">
              <span>Network Command</span>
              <strong>Live</strong>
            </div>
            <div className="vwlp-ops-chart" aria-hidden="true">
              <span style={{ height: '42%' }} />
              <span style={{ height: '68%' }} />
              <span style={{ height: '54%' }} />
              <span style={{ height: '82%' }} />
              <span style={{ height: '73%' }} />
              <span style={{ height: '91%' }} />
              <span style={{ height: '63%' }} />
            </div>
            <div className="vwlp-ops-list">
              {OPERATIONS.map((item, index) => (
                <div key={item}>
                  <span>{item}</span>
                  <strong>{index === 1 ? 'Moderate' : index === 4 ? '2 open' : 'Healthy'}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="stations" className="vwlp-config-section">
          <div className="vwlp-section-head vwlp-reveal">
            <p className="vwlp-kicker">Station profiles</p>
            <h2>Shape the experience around the station type.</h2>
          </div>

          <div className="vwlp-config vwlp-reveal">
            <div className="vwlp-config-media">
              <img src={activeConfig.image} alt={activeConfig.name} loading="lazy" referrerPolicy="no-referrer" />
              <div className="vwlp-config-caption">
                <strong>{activeConfig.name}</strong>
                <span>{activeConfig.metric}</span>
              </div>
            </div>

            <div className="vwlp-config-options" role="group" aria-label="Charging setup">
              {CONFIG_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  className={activeConfig.key === option.key ? 'is-active' : ''}
                  onClick={() => setActiveConfig(option)}
                >
                  <span>
                    <strong>{option.name}</strong>
                    {option.detail}
                  </span>
                  <em>{option.metric}</em>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="gallery" className="vwlp-gallery-section">
          <div className="vwlp-section-head vwlp-reveal">
            <p className="vwlp-kicker">Experience flow</p>
            <h2>From booking to operation.</h2>
          </div>
          <div className="vwlp-gallery">
            {GALLERY.map((item) => (
              <article key={item.title} className="vwlp-gallery-item vwlp-reveal">
                <img src={item.image} alt={`${item.title} electric charging experience`} loading="lazy" referrerPolicy="no-referrer" />
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="vwlp-final">
          <div className="vwlp-final-copy vwlp-reveal">
            <p className="vwlp-kicker">Start now</p>
            <h2>Power the next stop.</h2>
            <p>VoltWay gives drivers a faster way to charge and owners a sharper way to run stations.</p>
            <Link to={dashboardPath} className="vwlp-button vwlp-button-dark">
              {user ? 'Open Dashboard' : 'Start with VoltWay'}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
