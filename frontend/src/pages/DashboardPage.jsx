import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getCustomerDashboard } from '../api/admin';
import { getStations } from '../api/stations';
import { getVehicles } from '../api/vehicles';
import { getPayments } from '../api/payments';
import { getSessions } from '../api/sessions';
import { getBookings } from '../api/bookings';
import { getNotifications } from '../api/notifications';
import { useAuth } from '../contexts/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import StationCard from '../components/StationCard';
import { EmptyState, ErrorState, LoadingState, StatCard, StatusBadge } from '../components/ui';
import { Reveal } from '../lib/motion';
import { useUi } from '../lib/ui/UiContext';
import { formatDateTime } from '../lib/format';
import { IconBooking, IconMapPin, IconPayment, IconReview, IconShield, IconVehicle, IconZap } from '../components/icons';

// Average grid CO2 intensity offset per kWh in kg (industry estimate).
const CO2_KG_PER_KWH = 0.45;

const formatNumber = (value, fallback = '-') => {
  if (value === null || value === undefined || value === '') return fallback;
  return value;
};

export default function DashboardPage() {
  const {t, dir, lang, tl} = useUi();
  usePageTitle(t('dash.title'));
  const { user } = useAuth();

  const {
    data: dashboardData,
    isLoading: dashboardLoading,
    isError: dashboardError,
    refetch: refetchDashboard,
  } = useQuery({
    queryKey: ['customer', 'dashboard'],
    queryFn: () => getCustomerDashboard().then((r) => r.data),
  });

  const { data: stationsData, isLoading: stationsLoading } = useQuery({
    queryKey: ['stations', { page_size: 4 }],
    queryFn: () => getStations({ page_size: 4 }).then((r) => r.data),
  });

  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => getVehicles().then((r) => r.data),
  });

  const { data: paymentsData } = useQuery({
    queryKey: ['payments', 'dashboard'],
    queryFn: () => getPayments({ page_size: 3 }).then((r) => r.data),
  });

  const { data: notificationsData } = useQuery({
    queryKey: ['notifications', 'dashboard'],
    queryFn: () => getNotifications({ page_size: 4 }).then((r) => r.data),
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions', 'dashboard'],
    queryFn: () => getSessions({ page_size: 10 }).then((r) => r.data),
  });

  const { data: bookingsData } = useQuery({
    queryKey: ['bookings', 'dashboard'],
    queryFn: () => getBookings().then((r) => r.data),
  });

  const [nowTs, setNowTs] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowTs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const stations = stationsData?.results || [];
  const payments = paymentsData?.results || [];
  const notifications = notificationsData?.results || [];
  const unreadNotifications = notifications.filter((item) => !item.is_read).length;
  const firstName = user?.first_name || user?.email?.split('@')[0] || 'Driver';
  const energy = dashboardData?.total_energy_kwh;
  const spent = dashboardData?.total_spent;

  const allSessions = sessionsData?.results || [];
  const liveSession = allSessions.find((s) => s.status === 'in_progress');
  const upcomingBooking = (bookingsData?.results || [])
    .filter((b) => ['pending', 'confirmed'].includes(b.status) && new Date(b.start_time) > new Date(nowTs))
    .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))[0];
  const co2Saved = energy ? Math.round(parseFloat(energy) * CO2_KG_PER_KWH) : null;
  const liveMinutes = liveSession?.start_time
    ? Math.max(1, Math.round((nowTs - new Date(liveSession.start_time).getTime()) / 60000))
    : null;
  const formatWhen = (iso) => formatDateTime(iso, lang);

  const spendChart = allSessions
    .filter((s) => s.status === 'completed' && s.total_cost)
    .slice(0, 8)
    .map((s) => ({
      name: s.start_time
        ? new Date(s.start_time).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        : `#${s.id}`,
      cost: Number(s.total_cost),
    }))
    .reverse();

  return (
    <div className="vw-page-container vw-dashboard-page" dir={dir}>
      {dashboardError ? (
        <ErrorState
          message={t('dash.loadFailed')}
          onRetry={() => refetchDashboard()}
        />
      ) : (
      <>
      <Reveal>
        <section className="vw-dashboard-hero">
          <div className="vw-dashboard-hero-copy">
            <p className="vw-dashboard-eyebrow">{t('dash.eyebrow')}</p>
            <h1>{t('dash.welcome')}{lang === 'ar' ? '،' : ','} {tl(firstName)}</h1>
            <p>{t('dash.subtitle')}</p>
            {co2Saved != null && (
              <div className="vw-hero-impact">
                <span>{co2Saved} {t('dash.co2')}</span>
                {energy && <span><IconZap size={14} /> {parseFloat(energy).toFixed(0)} {t('dash.charged')}</span>}
              </div>
            )}
          </div>

          <div className="vw-dashboard-actions">
            <Link to="/stations/map" className="vw-btn vw-btn-primary">{t('dash.openMap')}</Link>
            <Link to="/vehicles" className="vw-btn vw-btn-ghost">{t('dash.myVehicles')}</Link>
            <Link to="/support" className="vw-btn vw-btn-ghost">{t('dash.getSupport')}</Link>
          </div>
        </section>
      </Reveal>

      {(liveSession || upcomingBooking) && (
        <div className="vw-dash-live-row">
          {liveSession && (
            <Link to="/sessions" className="vw-live-card">
              <span className="vw-live-pulse" aria-hidden="true" />
              <div className="vw-live-copy">
                <strong>{t('dash.chargingNow')}</strong>
                <p>{tl(liveSession.station_name)}</p>
              </div>
              <div className="vw-live-metrics">
                {liveSession.energy_delivered_kwh && (
                  <span>{parseFloat(liveSession.energy_delivered_kwh).toFixed(1)} kWh</span>
                )}
                {liveSession.total_cost && (
                  <span>${Number(liveSession.total_cost).toFixed(2)}</span>
                )}
                {liveMinutes != null && <span>{liveMinutes} {t('dash.minutes')}</span>}
              </div>
            </Link>
          )}
          {upcomingBooking && (
            <Link to="/bookings" className="vw-upcoming-card">
              <span className="vw-upcoming-when">{formatWhen(upcomingBooking.start_time)}</span>
              <div className="vw-live-copy">
                <strong>{t('dash.upcoming')}</strong>
                <p>{tl(upcomingBooking.station_name)}</p>
              </div>
              <span className="vw-station-card-arrow">→</span>
            </Link>
          )}
        </div>
      )}

      <section className="vw-dashboard-stats" aria-label={t('dash.summaryAria')}>
        <StatCard
          label={t('dash.stationsVisited')}
          countUp
          value={dashboardLoading ? '-' : formatNumber(dashboardData?.stations_visited)}
          icon={<IconMapPin size={18} />}
          subtitle={t('dash.stationsVisitedSub')}
        />
        <StatCard
          label={t('dash.energyUsed')}
          countUp
          value={dashboardLoading || !energy ? '-' : `${parseFloat(energy).toFixed(1)} kWh`}
          icon={<IconZap size={18} />}
          subtitle={t('dash.energyUsedSub')}
        />
        <StatCard
          label={t('dash.totalSpent')}
          countUp
          value={dashboardLoading || !spent ? '-' : `$${parseFloat(spent).toFixed(2)}`}
          icon={<IconPayment size={18} />}
          subtitle={t('dash.totalSpentSub')}
        />
        <StatCard
          label={t('dash.myVehicles')}
          countUp
          value={dashboardLoading ? '-' : formatNumber(dashboardData?.vehicle_count ?? vehiclesData?.count)}
          icon={<IconVehicle size={18} />}
          subtitle={t('dash.vehiclesSub')}
        />
      </section>

      <Reveal>
        <section className="vw-quick-actions" aria-label={t('dash.quickAria')}>
          <Link to="/stations" className="vw-action-tile">
            <IconMapPin size={20} />
            <span>{t('dash.findStation')}</span>
          </Link>
          <Link to="/bookings" className="vw-action-tile">
            <IconBooking size={20} />
            <span>{t('dash.manageBookings')}</span>
          </Link>
          <Link to="/payments" className="vw-action-tile">
            <IconPayment size={20} />
            <span>{t('dash.viewPayments')}</span>
          </Link>
          <Link to="/reviews" className="vw-action-tile">
            <IconReview size={20} />
            <span>{t('dash.writeReview')}</span>
          </Link>
          <Link to="/support" className="vw-action-tile">
            <IconShield size={20} />
            <span>{t('dash.openSupport')}</span>
          </Link>
        </section>
      </Reveal>

      {spendChart.length > 1 && (
        <Reveal>
          <div className="vw-card" style={{ marginBottom: 24 }}>
            <div className="vw-card-header">
              <h3 className="vw-card-title">{t('dash.recentSpend')}</h3>
            </div>
            <div className="vw-card-body">
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={spendChart} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                  <defs>
                    <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--vw-primary)" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="var(--vw-primary)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--vw-border)" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--vw-muted)' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--vw-muted)' }} />
                  <Tooltip
                    formatter={(value) => [`$${Number(value).toFixed(2)}`, t('dash.cost')]}
                    contentStyle={{ borderRadius: 10, border: '1px solid var(--vw-border)', boxShadow: 'var(--vw-shadow-sm)' }}
                  />
                  <Area type="monotone" dataKey="cost" stroke="var(--vw-primary)" strokeWidth={2} fill="url(#spendGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Reveal>
      )}

      <section className="vw-dashboard-grid">
        <Reveal className="vw-dashboard-panel vw-dashboard-main-panel">
          <div className="vw-dashboard-section-head">
            <div>
              <p className="vw-dashboard-eyebrow">{t('dash.nearby')}</p>
              <h2>{t('dash.recentStations')}</h2>
            </div>
            <Link to="/stations" className="vw-btn vw-btn-ghost vw-btn-sm">{t('dash.viewAll')}</Link>
          </div>

          {stationsLoading ? (
            <LoadingState />
          ) : stations.length === 0 ? (
            <EmptyState
              title={t('dash.noStations')}
              description={t('dash.noStationsHint')}
              action={<Link to="/stations" className="vw-btn vw-btn-primary">{t('dash.browseStations')}</Link>}
            />
          ) : (
            <div className="vw-dashboard-station-grid">
              {stations.map((station) => (
                <StationCard key={station.id} station={station} />
              ))}
            </div>
          )}
        </Reveal>

        <Reveal className="vw-dashboard-panel vw-dashboard-side-panel" delay={0.08}>
          <div className="vw-dashboard-section-head">
            <div>
              <p className="vw-dashboard-eyebrow">{t('dash.accountPulse')}</p>
              <h2>{t('dash.recentUpdates')}</h2>
            </div>
            {unreadNotifications > 0 && <span className="vw-count-pill">{unreadNotifications} {t('dash.new')}</span>}
          </div>

          <div className="vw-dashboard-mini-list">
            {notifications.length === 0 ? (
              <>
                <span>{t('dash.tipCheck')}</span>
                <span>{t('dash.tipSave')}</span>
                <span>{t('dash.tipReview')}</span>
              </>
            ) : notifications.map((item) => (
              <Link key={item.id} to="/notifications" className={item.is_read ? '' : 'is-unread'}>
                <strong>{tl(item.title)}</strong>
                <small>{tl(item.message)}</small>
              </Link>
            ))}
          </div>

          <div className="vw-dashboard-payment-strip">
            <div className="vw-dashboard-section-head">
              <div>
                <p className="vw-dashboard-eyebrow">{t('dash.latestPayments')}</p>
                <h2>{t('dash.billing')}</h2>
              </div>
              <Link to="/payments" className="vw-link-muted">{t('dash.all')}</Link>
            </div>
            {payments.length === 0 ? (
              <p>{t('dash.noPayments')}</p>
            ) : payments.map((payment) => (
              <div key={payment.id} className="vw-payment-row">
                <span>${Number(payment.amount).toFixed(2)}</span>
                <StatusBadge status={payment.status} />
              </div>
            ))}
          </div>
        </Reveal>
      </section>
      </>
      )}
    </div>
  );
}
