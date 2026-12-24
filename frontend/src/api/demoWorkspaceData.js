/* Demo data for the owner and admin workspaces, built from the same seeded
   stations so the numbers agree with what a driver sees. Invented for the
   demo, never presented as live network data. */
import { DEMO_ADMIN, DEMO_BOOKINGS, DEMO_OWNER, DEMO_STATIONS, DEMO_USER, DEMO_VEHICLES } from './demoData';

const iso = (daysFromNow, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const price = (n) => Number(n.toFixed(2));

export const OWNER_STATIONS = DEMO_STATIONS.map((s) => ({
  ...s,
  owner: DEMO_OWNER.id,
  owner_name: DEMO_OWNER.business_name,
  connectors_count: s.chargers.length,
  charger_count: s.chargers.length,
  connector_count: s.chargers.length,
  total_chargers: s.chargers.length,
  available_connectors: s.status === 'active' ? s.chargers.length : 0,
  revenue_month: price(420 + s.id * 137.5),
  sessions_month: 18 + s.id * 7,
}));

export const OWNER_CHARGERS = DEMO_STATIONS.flatMap((s) => s.chargers.map((c) => ({
  ...c,
  station: s.id,
  station_name: s.name,
  status: s.status === 'active' ? 'available' : 'offline',
  last_seen: iso(-1, 18),
})));

export const OWNER_BOOKINGS = [
  ...DEMO_BOOKINGS.map((b) => ({
    ...b,
    driver_email: DEMO_USER.email,
    driver_name: `${DEMO_USER.first_name} ${DEMO_USER.last_name}`,
    station_name: b.station.name,
    connector_type: b.charger.connector_type,
  })),
  {
    id: 2,
    station: { id: 3, name: 'Nile Tower Garage' },
    station_name: 'Nile Tower Garage',
    charger: { id: 31, label: 'Charger A', connector_type: 'CCS2', power_kw: 60 },
    connector_type: 'CCS2',
    driver_email: 'hassan.tarek@example.com',
    driver_name: 'Hassan Tarek',
    vehicle: { id: 9, make: 'BYD', model: 'Atto 3', plate_number: 'CAI-8842' },
    start_time: iso(1, 14),
    end_time: iso(1, 15),
    status: 'confirmed',
    total_price: 24.8,
    created_at: iso(-1, 9),
  },
  {
    id: 3,
    station: { id: 6, name: 'New Cairo Business Bay' },
    station_name: 'New Cairo Business Bay',
    charger: { id: 61, label: 'Charger A', connector_type: 'CCS2', power_kw: 180 },
    connector_type: 'CCS2',
    driver_email: 'salma.nabil@example.com',
    driver_name: 'Salma Nabil',
    vehicle: { id: 11, make: 'Tesla', model: 'Model Y', plate_number: 'CAI-1207' },
    start_time: iso(2, 9),
    end_time: iso(2, 10),
    status: 'pending',
    total_price: 31.4,
    created_at: iso(0, 8),
  },
];

export const OWNER_SESSIONS = [
  { id: 101, station: 1, station_name: 'VoltWay Korba Point', connector_type: 'CCS2', driver_email: 'hassan.tarek@example.com', start_time: iso(-1, 11), end_time: iso(-1, 12), energy_delivered_kwh: 42.6, duration_minutes: 58, total_cost: 276.9, status: 'completed' },
  { id: 102, station: 3, station_name: 'Nile Tower Garage', connector_type: 'CCS2', driver_email: 'salma.nabil@example.com', start_time: iso(0, 8), end_time: null, energy_delivered_kwh: 12.4, duration_minutes: 21, total_cost: 73.2, status: 'in_progress' },
  { id: 103, station: 6, station_name: 'New Cairo Business Bay', connector_type: 'Type 2', driver_email: DEMO_USER.email, start_time: iso(-3, 16), end_time: iso(-3, 17), energy_delivered_kwh: 33.1, duration_minutes: 55, total_cost: 198.6, status: 'completed' },
];

export const OWNER_PAYOUTS = [
  { id: 1, amount: 4820.5, status: 'paid', requested_at: iso(-21, 12), paid_at: iso(-18, 12), method: 'bank_transfer', reference: 'PL-2026-0918' },
  { id: 2, amount: 3110.0, status: 'processing', requested_at: iso(-4, 10), paid_at: null, method: 'bank_transfer', reference: 'PL-2026-1102' },
  { id: 3, amount: 1740.75, status: 'requested', requested_at: iso(-1, 15), paid_at: null, method: 'bank_transfer', reference: 'PL-2026-1121' },
];

export const OWNER_PRICING = DEMO_STATIONS.slice(0, 4).map((s, i) => ({
  id: i + 1,
  station: s.id,
  station_name: s.name,
  connector_type: 'CCS2',
  price_per_kwh: s.chargers[0].price_per_kwh,
  session_fee: 5,
  idle_fee: 1.5,
  updated_at: iso(-9, 12),
}));

export const OWNER_SCHEDULE = DEMO_STATIONS.slice(0, 4).map((s, i) => ({
  id: i + 1,
  station: s.id,
  station_name: s.name,
  day_of_week: 'monday',
  opening_time: s.opening_time,
  closing_time: s.closing_time,
  is_closed: false,
}));

export const OWNER_MAINTENANCE = [
  { id: 1, station: 5, station_name: 'Smouha Park & Charge', charger: 51, connector_type: 'CCS2', issue: 'Connector lock not releasing', priority: 'high', status: 'open', created_at: iso(-2, 9) },
  { id: 2, station: 2, station_name: 'VoltWay Maadi Hub', charger: 22, connector_type: 'Type 2', issue: 'Screen unresponsive', priority: 'medium', status: 'resolved', created_at: iso(-12, 14), resolved_at: iso(-10, 11) },
];

export const OWNER_STAFF = [
  { id: 1, name: 'Omar Adel', email: 'omar.adel@example.com', role: 'manager', stations: [1, 2], status: 'active', added_at: iso(-120, 10) },
  { id: 2, name: 'Hala Fouad', email: 'hala.fouad@example.com', role: 'technician', stations: [3, 5], status: 'active', added_at: iso(-64, 10) },
];

export const OWNER_REVIEWS = [
  { id: 1, station: 1, station_name: 'VoltWay Korba Point', driver_email: 'hassan.tarek@example.com', rating: 5, title: 'Fast and clean', comment: 'Plugged in, charged in 25 minutes, and the app showed the cost live.', created_at: iso(-3, 19), owner_response: '' },
  { id: 2, station: 2, station_name: 'VoltWay Maadi Hub', driver_email: 'salma.nabil@example.com', rating: 4, title: 'Easy to find', comment: 'Clear signage and the connector was free when I arrived.', created_at: iso(-6, 12), owner_response: 'Thanks Salma, glad it was easy to find.' },
  { id: 3, station: 5, station_name: 'Smouha Park & Charge', driver_email: 'karim.samy@example.com', rating: 3, title: 'One charger down', comment: 'One of the two connectors was out of service.', created_at: iso(-9, 8), owner_response: '' },
];

export const OWNER_REVENUE_CHART = Array.from({ length: 14 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (13 - i));
  const revenue = price(380 + Math.round(Math.sin(i / 2.1) * 90) + i * 12);
  return { date: d.toISOString().slice(0, 10), label: d.toISOString().slice(5, 10), revenue, sessions: 9 + (i % 6) };
});

export const ADMIN_USERS = [
  DEMO_USER, DEMO_OWNER, DEMO_ADMIN,
  { id: 4, email: 'hassan.tarek@example.com', first_name: 'Hassan', last_name: 'Tarek', role: 'customer', is_active: true, date_joined: iso(-210, 10) },
  { id: 5, email: 'salma.nabil@example.com', first_name: 'Salma', last_name: 'Nabil', role: 'customer', is_active: true, date_joined: iso(-140, 10) },
  { id: 6, email: 'karim.samy@example.com', first_name: 'Karim', last_name: 'Samy', role: 'customer', is_active: false, date_joined: iso(-90, 10) },
].map((u) => ({ ...u, is_active: u.is_active !== false, date_joined: u.date_joined || iso(-60, 10) }));

export const ADMIN_OWNERS = [
  { ...DEMO_OWNER, n_status: 'approved', stations_count: 4, joined_at: iso(-200, 10) },
  { id: 7, email: 'owner.delta@example.com', first_name: 'Tarek', last_name: 'Mansour', role: 'station_owner', n_status: 'pending', business_name: 'Delta Charge Co', business_type: 'sole', stations_count: 0, joined_at: iso(-6, 10) },
];

export const ADMIN_APPLICATIONS = [
  { id: 1, owner: 7, applicant_name: 'Tarek Mansour', business_name: 'Delta Charge Co', business_type: 'sole', email: 'owner.delta@example.com', status: 'pending', submitted_at: iso(-6, 10), documents: 2 },
  { id: 2, owner: 2, applicant_name: 'Nour El-Sayed', business_name: 'Nile Charge Partners', business_type: 'llc', email: 'owner@voltway.demo', status: 'approved', submitted_at: iso(-200, 10), documents: 3 },
];

export const ADMIN_PAYMENTS = OWNER_SESSIONS.map((s, i) => ({
  id: 500 + i,
  amount: s.total_cost,
  platform_fee: price(s.total_cost * 0.12),
  method: ['credit_card', 'wallet', 'credit_card'][i],
  status: 'completed',
  transaction_id: `TX-2026-${1200 + i}`,
  created_at: s.start_time,
  station_name: s.station_name,
}));

export const ADMIN_PAYOUTS = OWNER_PAYOUTS.map((p) => ({ ...p, owner_name: DEMO_OWNER.business_name, owner_email: DEMO_OWNER.email }));

export const ADMIN_DISPUTES = [
  { id: 1, subject: 'Charged twice for one session', dispute_type: 'payment', status: 'open', driver_email: 'hassan.tarek@example.com', station_name: 'VoltWay Korba Point', message_count: 3, created_at: iso(-2, 11) },
  { id: 2, subject: 'Connector was out of service', dispute_type: 'station', status: 'under_review', driver_email: 'salma.nabil@example.com', station_name: 'Smouha Park & Charge', message_count: 5, created_at: iso(-5, 16) },
  { id: 3, subject: 'Booking cancelled without notice', dispute_type: 'booking', status: 'resolved', driver_email: 'karim.samy@example.com', station_name: 'Nile Tower Garage', message_count: 2, created_at: iso(-11, 9) },
];

export const ADMIN_AUDIT_LOGS = [
  { id: 1, actor: 'admin@voltway.demo', action: 'owner.approved', target: 'Nile Charge Partners', created_at: iso(-1, 12) },
  { id: 2, actor: 'owner@voltway.demo', action: 'station.updated', target: 'VoltWay Korba Point', created_at: iso(-2, 15) },
  { id: 3, actor: 'admin@voltway.demo', action: 'payout.processed', target: 'PL-2026-1102', created_at: iso(-3, 10) },
];

export const ADMIN_NOTIFICATIONS = [
  { id: 1, title: 'Owner application waiting', message: 'Delta Charge Co submitted an application.', audience: 'admins', created_at: iso(-6, 10), read: false },
  { id: 2, title: 'Payout requested', message: 'Nile Charge Partners requested EGP 1,740.75.', audience: 'admins', created_at: iso(-1, 15), read: false },
  { id: 3, title: 'Weekly report ready', message: 'Network report for last week is available.', audience: 'admins', created_at: iso(-4, 8), read: true },
];

export const ADMIN_TEMPLATES = [
  { id: 1, key: 'booking.confirmed', title: 'Booking confirmed', message: 'Your charger at {{station}} is booked for {{start_time}}.', channel: 'email', is_active: true, updated_at: iso(-30, 10) },
  { id: 2, key: 'session.completed', title: 'Session receipt', message: 'You charged {{energy}} kWh at {{station}}. Total {{total}}.', channel: 'email', is_active: true, updated_at: iso(-30, 10) },
  { id: 3, key: 'payout.paid', title: 'Payout sent', message: 'Your payout of {{amount}} has been sent to your bank account.', channel: 'email', is_active: false, updated_at: iso(-14, 10) },
];

export const ADMIN_MAINTENANCE = OWNER_MAINTENANCE.map((m) => ({ ...m, owner_name: DEMO_OWNER.business_name }));

export const ADMIN_REVIEWS = OWNER_REVIEWS.map((r) => ({ ...r, driver_name: r.driver_email.split('@')[0] }));

export const ADMIN_VEHICLES = DEMO_VEHICLES;

export const ADMIN_SETTINGS = {
  platform_fee_percent: 12,
  payout_schedule: 'weekly',
  currency: 'EGP',
  support_email: 'support@voltway.demo',
  maintenance_mode: false,
};
