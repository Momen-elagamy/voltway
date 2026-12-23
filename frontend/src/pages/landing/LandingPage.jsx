import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { getHomePathForRole } from '../../navigation/roleNavigation';
import { usePageTitle } from '../../hooks/usePageTitle';
import { IconZap } from '../../components/icons';
import './LandingPage.css';

/* Curated EV-charging photography (same source the app already used). */
const HERO_IMAGE =
  'https://images.pexels.com/photos/9800029/pexels-photo-9800029.jpeg?auto=compress&cs=tinysrgb&w=1600';

const COPY = {
  en: {
    signIn: 'Sign in',
    kicker: 'EV charging network',
    titleA: 'Charge smarter.',
    titleB: 'Everywhere you go.',
    lede: 'Reserve a charger before you arrive, then pay inside the app. No queues, no guessing.',
    primary: 'Find a charger',
    primaryAuthed: 'Open dashboard',
    secondary: 'Manage a station',
    steps: [
      { n: '01', t: 'Reserve a slot' },
      { n: '02', t: 'Charge on arrival' },
      { n: '03', t: 'Pay in the app' },
    ],
    trust: ['No queues', 'Pay in app', '24/7 network'],
    ownerTitle: 'Run a charging station?',
    ownerText: 'See the owner workspace',
    chip: 'Live availability',
    switchTo: 'العربية',
    themeLabel: 'Switch theme',
  },
  ar: {
    signIn: 'دخول',
    kicker: 'شبكة شحن السيارات الكهربائية',
    titleA: 'اشحن بذكاء.',
    titleB: 'في كل مكان تذهب إليه.',
    lede: 'احجز الشاحن قبل وصولك، وادفع من التطبيق. بلا انتظار وبلا تخمين.',
    primary: 'ابحث عن شاحن',
    primaryAuthed: 'لوحة التحكم',
    secondary: 'إدارة محطة',
    steps: [
      { n: '٠١', t: 'احجز موعدك' },
      { n: '٠٢', t: 'اشحن عند الوصول' },
      { n: '٠٣', t: 'ادفع من التطبيق' },
    ],
    trust: ['بلا انتظار', 'الدفع من التطبيق', 'شبكة على مدار الساعة'],
    ownerTitle: 'تدير محطة شحن؟',
    ownerText: 'اطّلع على مساحة المالك',
    chip: 'المحطات المتاحة الآن',
    switchTo: 'English',
    themeLabel: 'تبديل المظهر',
  },
};

function readPref(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0 },
};

export default function LandingPage() {
  const { user } = useAuth();
  const [theme, setTheme] = useState(() => readPref('vwlp.theme', 'light'));
  const [lang, setLang] = useState(() => readPref('vwlp.lang', 'en'));
  const t = COPY[lang] || COPY.en;

  usePageTitle(lang === 'ar' ? 'ابحث واحجز شحن سيارتك' : 'Find & reserve EV charging');

  const dashboardPath = useMemo(() => {
    if (!user) return '/register/driver';
    return getHomePathForRole(user.role);
  }, [user]);

  useEffect(() => {
    try { localStorage.setItem('vwlp.theme', theme); } catch { /* ignore */ }
  }, [theme]);
  useEffect(() => {
    try { localStorage.setItem('vwlp.lang', lang); } catch { /* ignore */ }
  }, [lang]);

  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  return (
    <div className="vwlp" data-theme={theme} dir={dir} lang={lang}>
      <div className="vwlp-inner">
        <header className="vwlp-top">
          <Link to="/" className="vwlp-brand">
            <span className="vwlp-brand-mark"><IconZap size={13} /></span>
            VoltWay
          </Link>
          <div className="vwlp-top-actions">
            <button
              type="button"
              className="vwlp-lang"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            >
              {t.switchTo}
            </button>
            <button
              type="button"
              className="vwlp-icon-btn"
              aria-label={t.themeLabel}
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5 8.7 8.7 0 1 0 20.5 14.2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                </svg>
              )}
            </button>
            {!user && (
              <Link to="/login" className="vwlp-signin">{t.signIn}</Link>
            )}
          </div>
        </header>

        <motion.section
          className="vwlp-hero"
          initial="hidden"
          animate="show"
          variants={fadeUp}
          transition={{ duration: 0.35, ease: [0.2, 0.7, 0.3, 1] }}
        >
          <div className="vwlp-hero-media">
            <img src={HERO_IMAGE} alt="" loading="eager" />
            <span className="vwlp-chip"><span className="vwlp-dot pulse" />{t.chip}</span>
          </div>
          <div className="vwlp-steps">
            {t.steps.map((s) => (
              <div className="vwlp-step" key={s.n}>
                <div className="vwlp-step-n">{s.n}</div>
                <div className="vwlp-step-t">{s.t}</div>
              </div>
            ))}
          </div>
        </motion.section>

        <motion.div
          className="vwlp-copy"
          initial="hidden"
          animate="show"
          variants={fadeUp}
          transition={{ duration: 0.35, delay: 0.05, ease: [0.2, 0.7, 0.3, 1] }}
        >
          <p className="vwlp-kicker">{t.kicker}</p>
          <h1 className="vwlp-title">
            {t.titleA}
            <em>{t.titleB}</em>
          </h1>
          <p className="vwlp-lede">{t.lede}</p>
        </motion.div>

        <div className="vwlp-actions">
          <Link className="vwlp-primary" to={dashboardPath}>
            {user ? t.primaryAuthed : t.primary}
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h13m0 0-5.5-5.5M18 12l-5.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <Link className="vwlp-secondary" to="/register/owner">
            {t.secondary}
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M7 17 17 7m0 0h-7m7 0v7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>

        <div className="vwlp-trust">
          {t.trust.map((item) => (
            <span key={item}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 12.5 9 17.5 20 6.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {item}
            </span>
          ))}
        </div>

        <Link className="vwlp-owner" to="/register/owner">
          <p>
            <strong>{t.ownerTitle}</strong>
            {t.ownerText}
          </p>
          <span className="vwlp-owner-arrow">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M5 12h13m0 0-5.5-5.5M18 12l-5.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </Link>
      </div>
    </div>
  );
}
