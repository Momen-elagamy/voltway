/* Demo backend: answers the same requests the real API answers, in memory and
   in localStorage, so every screen works end to end without a server.
   The real axios client and every api/*.js module stay exactly as they are —
   this is only the adapter, so dropping a real VITE_API_URL back in restores
   the live backend with no screen changes. */
import { DEMO_BOOKINGS, DEMO_CITIES, DEMO_OWNER, DEMO_STATIONS, DEMO_USER, DEMO_VEHICLES } from './demoData';
import { DEMO_ADMIN } from './demoData';
import {
  ADMIN_APPLICATIONS, ADMIN_AUDIT_LOGS, ADMIN_DISPUTES, ADMIN_MAINTENANCE, ADMIN_NOTIFICATIONS,
  ADMIN_OWNERS, ADMIN_PAYMENTS, ADMIN_PAYOUTS, ADMIN_REVIEWS, ADMIN_SETTINGS, ADMIN_TEMPLATES,
  ADMIN_USERS, OWNER_BOOKINGS, OWNER_CHARGERS, OWNER_MAINTENANCE, OWNER_PAYOUTS, OWNER_PRICING,
  OWNER_REVENUE_CHART, OWNER_REVIEWS, OWNER_SCHEDULE, OWNER_SESSIONS, OWNER_STAFF, OWNER_STATIONS,
} from './demoWorkspaceData';

const KEY = {
  session: 'demo.session',
  bookings: 'demo.bookings',
  vehicles: 'demo.vehicles',
  favorites: 'demo.favorites',
};

export const DEMO_MODE = !import.meta.env.VITE_API_URL;
export const DEMO_LOGIN = { email: 'driver@voltway.demo', password: 'demo1234' };
export const DEMO_OWNER_LOGIN = { email: 'owner@voltway.demo', password: 'demo1234' };
export const DEMO_ADMIN_LOGIN = { email: 'admin@voltway.demo', password: 'demo1234' };

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
};

const users = { 'driver@voltway.demo': DEMO_USER, 'owner@voltway.demo': DEMO_OWNER, 'admin@voltway.demo': DEMO_ADMIN };
const page = (results) => ({ count: results.length, next: null, previous: null, results });

function currentUser() {
  const email = read(KEY.session, null);
  return email ? users[email] || DEMO_USER : null;
}

function bookings() { return read(KEY.bookings, DEMO_BOOKINGS); }
function vehicles() { return read(KEY.vehicles, DEMO_VEHICLES); }
function favorites() { return read(KEY.favorites, []); }

function filterStations(params = {}) {
  let list = [...DEMO_STATIONS];
  const search = (params.search || '').toLowerCase();
  if (search) list = list.filter((s) => s.name.toLowerCase().includes(search) || s.address.toLowerCase().includes(search));
  if (params.city) list = list.filter((s) => s.city === params.city);
  if (params.status) list = list.filter((s) => s.status === params.status);
  return list;
}

function route(method, path, params, body) {
  // auth
  if (path === '/auth/login/' && method === 'post') {
    const email = (body?.email || '').toLowerCase();
    if (!users[email]) return [401, { detail: 'No demo account with that email. Use the demo login shown below.' }];
    if (body?.password !== DEMO_LOGIN.password) return [401, { detail: 'The demo password is demo1234.' }];
    write(KEY.session, email);
    return [200, { access: 'demo-access', refresh: 'demo-refresh', user: users[email] }];
  }
  if (path === '/auth/register/' && method === 'post') {
    const email = (body?.email || '').toLowerCase();
    const user = { ...DEMO_USER, id: Date.now(), email, first_name: body?.first_name || 'Demo', last_name: body?.last_name || 'Driver' };
    users[email] = user;
    write(KEY.session, email);
    return [201, { access: 'demo-access', refresh: 'demo-refresh', user }];
  }
  if (path === '/auth/me/' && method === 'get') {
    const user = currentUser();
    return user ? [200, user] : [401, { detail: 'Not signed in' }];
  }
  if (path === '/auth/token/refresh/') return [200, { access: 'demo-access' }];
  if (path === '/auth/logout/') { write(KEY.session, null); return [200, {}]; }

  // stations
  if (path === '/stations/' && method === 'get') return [200, page(filterStations(params))];
  if (path === '/stations/cities/') return [200, DEMO_CITIES];
  if (path === '/stations/favorites/' && method === 'get') {
    const ids = favorites();
    return [200, page(DEMO_STATIONS.filter((s) => ids.includes(s.id)))];
  }
  const stationMatch = path.match(/^\/stations\/(\d+)\/$/);
  if (stationMatch && method === 'get') {
    const station = DEMO_STATIONS.find((s) => s.id === Number(stationMatch[1]));
    return station ? [200, { ...station, is_favorite: favorites().includes(station.id) }] : [404, { detail: 'Station not found' }];
  }
  const favMatch = path.match(/^\/stations\/(\d+)\/favorite\/$/);
  if (favMatch) {
    const id = Number(favMatch[1]);
    const ids = favorites();
    const next = method === 'delete' ? ids.filter((x) => x !== id) : [...new Set([...ids, id])];
    write(KEY.favorites, next);
    return [200, { is_favorite: next.includes(id) }];
  }

  // bookings
  if (path === '/bookings/' && method === 'get') return [200, page(bookings())];
  if (path === '/bookings/' && method === 'post') {
    const station = DEMO_STATIONS.find((s) => s.id === Number(body?.station)) || DEMO_STATIONS[0];
    /* one rule for every booking: a one-hour slot that sits inside the
       station's opening hours; a request outside them is refused, not silently
       moved, so the form can say why. */
    const requested = body?.start_time ? new Date(body.start_time) : new Date(Date.now() + 3600000);
    const [openH, openM] = (station.opening_time || '00:00').split(':').map(Number);
    const [closeH, closeM] = (station.closing_time || '23:59').split(':').map(Number);
    const open = new Date(requested); open.setHours(openH, openM, 0, 0);
    const close = new Date(requested); close.setHours(closeH, closeM, 0, 0);
    const end = new Date(requested.getTime() + 3600000);
    if (Number.isNaN(requested.getTime())) return [400, { detail: 'Pick a valid start time.' }];
    if (requested < open || end > close) {
      return [400, { detail: `That slot is outside the station's hours (${station.opening_time} - ${station.closing_time}). Book a one-hour slot inside them.` }];
    }
    const booking = {
      id: Date.now(),
      station: { id: station.id, name: station.name, city: station.city, address: station.address, image: station.image },
      charger: station.chargers[0],
      vehicle: vehicles()[0],
      start_time: requested.toISOString(),
      end_time: end.toISOString(),
      status: 'confirmed',
      total_price: body?.total_price ?? 12.5,
      created_at: new Date().toISOString(),
    };
    write(KEY.bookings, [booking, ...bookings()]);
    return [201, booking];
  }
  const cancelMatch = path.match(/^\/bookings\/(\d+)\/cancel\/$/);
  if (cancelMatch) {
    const id = Number(cancelMatch[1]);
    const next = bookings().map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b));
    write(KEY.bookings, next);
    return [200, next.find((b) => b.id === id)];
  }

  // vehicles
  if (path === '/vehicles/' && method === 'get') return [200, page(vehicles())];
  if (path === '/vehicles/' && method === 'post') {
    const list = vehicles();
    const vehicle = { id: Date.now(), ...body, is_default: list.length === 0 };
    write(KEY.vehicles, [...list, vehicle]);
    return [201, vehicle];
  }

  // station reviews are read as a plain array by the station page
  if (method === 'get' && /^\/stations\/\d+\/reviews\/$/.test(path)) return [200, []];

  /* ---------- owner workspace ---------- */
  if (path === '/owner/dashboard/' && method === 'get') {
    const totalRevenue = OWNER_SESSIONS.reduce((sum, x) => sum + Number(x.total_cost || 0), 0);
    return [200, {
      total_revenue: Number(totalRevenue.toFixed(2)),
      total_sessions: OWNER_SESSIONS.length,
      total_connectors: OWNER_CHARGERS.length,
      active_connectors: OWNER_CHARGERS.filter((c) => c.status === 'available').length,
      occupancy: 0.62,
      average_rating: 4.2,
      revenue_change: 8.4,
      sessions_change: 3.1,
    }];
  }
  if (path === '/owner/revenue/chart/') return [200, OWNER_REVENUE_CHART];
  if (path === '/owner/revenue/summary/') {
    const gross = OWNER_REVENUE_CHART.reduce((sum, d) => sum + d.revenue, 0);
    const fees = gross * 0.12;
    return [200, { total_revenue: Number(gross.toFixed(2)), platform_fees: Number(fees.toFixed(2)), net_revenue: Number((gross - fees).toFixed(2)), change: 6.2 }];
  }
  if (path === '/owner/revenue/detail/') return [200, OWNER_REVENUE_CHART];
  if (path === '/owner/revenue/by-station/') {
    return [200, OWNER_STATIONS.map((s) => ({ station: s.id, station_name: s.name, revenue: s.revenue_month, sessions: s.sessions_month }))];
  }
  if (path === '/owner/chargers/status-summary/') {
    const counts = { available: 0, charging: 0, offline: 0, maintenance: 0 };
    OWNER_CHARGERS.forEach((c) => { counts[c.status] = (counts[c.status] || 0) + 1; });
    return [200, { ...counts, total: OWNER_CHARGERS.length }];
  }
  if (path === '/owner/payouts/balance/') {
    const paid = OWNER_PAYOUTS.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
    const pending = OWNER_PAYOUTS.filter((p) => p.status !== 'paid').reduce((sum, p) => sum + p.amount, 0);
    return [200, { available: 1740.75, pending: Number(pending.toFixed(2)), paid_total: Number(paid.toFixed(2)), currency: 'EGP' }];
  }
  if (path === '/owner/payouts/' && method === 'get') return [200, page(OWNER_PAYOUTS)];
  if (path === '/owner/payouts/request/' && method === 'post') {
    const payout = { id: Date.now(), amount: Number(body?.amount || 0), status: 'requested', requested_at: new Date().toISOString(), paid_at: null, method: 'bank_transfer', reference: 'PL-DEMO' };
    OWNER_PAYOUTS.unshift(payout);
    return [201, payout];
  }
  const payoutCancel = path.match(/^\/owner\/payouts\/(\d+)\/cancel\/$/);
  if (payoutCancel) {
    const id = Number(payoutCancel[1]);
    const row = OWNER_PAYOUTS.find((p) => p.id === id);
    if (row) row.status = 'cancelled';
    return [200, row || {}];
  }
  if (path === '/owner/reports/') {
    return [200, { type: (params && params.type) || 'summary', generated_at: new Date().toISOString(), rows: OWNER_STATIONS.map((s) => ({ station: s.name, revenue: s.revenue_month, sessions: s.sessions_month })) }];
  }
  if (path === '/owner/stations/' && method === 'get') return [200, page(OWNER_STATIONS)];
  if (path === '/owner/stations/' && method === 'post') {
    const station = { id: Date.now(), ...body, owner: DEMO_OWNER.id, status: 'pending_review', chargers: [], connectors_count: 0 };
    OWNER_STATIONS.push(station);
    return [201, station];
  }
  const ownerStation = path.match(/^\/owner\/stations\/(\d+)\/$/);
  if (ownerStation) {
    const id = Number(ownerStation[1]);
    const station = OWNER_STATIONS.find((s) => s.id === id);
    if (!station) return [404, { detail: 'Station not found' }];
    if (method === 'patch') Object.assign(station, body);
    if (method === 'delete') { const i = OWNER_STATIONS.indexOf(station); OWNER_STATIONS.splice(i, 1); return [204, {}]; }
    return [200, station];
  }
  const stationChargers = path.match(/^\/owner\/stations\/(\d+)\/chargers\/$/);
  if (stationChargers) {
    const id = Number(stationChargers[1]);
    const list = OWNER_CHARGERS.filter((c) => c.station === id);
    if (method === 'post') {
      const charger = { id: Date.now(), station: id, ...body, status: 'available' };
      OWNER_CHARGERS.push(charger);
      return [201, charger];
    }
    return [200, list];
  }
  if (path === '/owner/chargers/' && method === 'get') return [200, page(OWNER_CHARGERS)];
  const ownerCharger = path.match(/^\/owner\/chargers\/(\d+)\/$/);
  if (ownerCharger) {
    const id = Number(ownerCharger[1]);
    const charger = OWNER_CHARGERS.find((c) => c.id === id);
    if (!charger) return [404, { detail: 'Charger not found' }];
    if (method === 'patch') Object.assign(charger, body);
    if (method === 'delete') { const i = OWNER_CHARGERS.indexOf(charger); OWNER_CHARGERS.splice(i, 1); return [204, {}]; }
    return [200, charger];
  }
  if (path === '/owner/bookings/' && method === 'get') return [200, page(OWNER_BOOKINGS)];
  const ownerBookingAction = path.match(/^\/owner\/bookings\/(\d+)\/(confirm|cancel|mark_no_show)\/$/);
  if (ownerBookingAction) {
    const id = Number(ownerBookingAction[1]);
    const action = ownerBookingAction[2];
    const row = OWNER_BOOKINGS.find((b) => b.id === id);
    if (!row) return [404, { detail: 'Booking not found' }];
    row.status = action === 'confirm' ? 'confirmed' : action === 'cancel' ? 'cancelled' : 'no_show';
    return [200, row];
  }
  if (path === '/owner/sessions/' && method === 'get') return [200, page(OWNER_SESSIONS)];
  if (path === '/owner/pricing/' && method === 'get') return [200, page(OWNER_PRICING)];
  if (path === '/owner/pricing/' && method === 'post') {
    const row = { id: Date.now(), ...body, updated_at: new Date().toISOString() };
    OWNER_PRICING.push(row);
    return [201, row];
  }
  const ownerPricing = path.match(/^\/owner\/pricing\/(\d+)\/$/);
  if (ownerPricing) {
    const id = Number(ownerPricing[1]);
    const row = OWNER_PRICING.find((p) => p.id === id);
    if (!row) return [404, { detail: 'Price not found' }];
    if (method === 'patch') Object.assign(row, body);
    if (method === 'delete') { const i = OWNER_PRICING.indexOf(row); OWNER_PRICING.splice(i, 1); return [204, {}]; }
    return [200, row];
  }
  if (path === '/owner/schedule/' && method === 'get') return [200, page(OWNER_SCHEDULE)];
  if (path === '/owner/schedule/bulk/' && method === 'post') return [200, page(OWNER_SCHEDULE)];
  if (path === '/owner/maintenance/' && method === 'get') return [200, page(OWNER_MAINTENANCE)];
  if (path === '/owner/maintenance/' && method === 'post') {
    const ticket = { id: Date.now(), status: 'open', created_at: new Date().toISOString(), priority: 'medium', ...body };
    OWNER_MAINTENANCE.unshift(ticket);
    return [201, ticket];
  }
  const resolveTicket = path.match(/^\/owner\/maintenance\/(\d+)\/resolve\/$/);
  if (resolveTicket) {
    const id = Number(resolveTicket[1]);
    const ticket = OWNER_MAINTENANCE.find((m) => m.id === id);
    if (ticket) { ticket.status = 'resolved'; ticket.resolved_at = new Date().toISOString(); }
    return [200, ticket || {}];
  }
  if (path === '/owner/staff/' && method === 'get') return [200, page(OWNER_STAFF)];
  if (path === '/owner/staff/' && method === 'post') {
    const member = { id: Date.now(), status: 'invited', added_at: new Date().toISOString(), stations: [], ...body };
    OWNER_STAFF.push(member);
    return [201, member];
  }
  const ownerStaff = path.match(/^\/owner\/staff\/(\d+)\/$/);
  if (ownerStaff) {
    const id = Number(ownerStaff[1]);
    const i = OWNER_STAFF.findIndex((m) => m.id === id);
    if (i >= 0) OWNER_STAFF.splice(i, 1);
    return [204, {}];
  }
  if (path === '/owner/reviews/' && method === 'get') return [200, page(OWNER_REVIEWS)];
  if (path === '/owner/reviews/stats/') {
    const avg = OWNER_REVIEWS.reduce((sum, r) => sum + r.rating, 0) / (OWNER_REVIEWS.length || 1);
    const distribution = {};
    [1, 2, 3, 4, 5].forEach((star) => { distribution[String(star)] = OWNER_REVIEWS.filter((r) => r.rating === star).length; });
    return [200, {
      average_rating: Number(avg.toFixed(2)),
      total: OWNER_REVIEWS.length,
      total_reviews: OWNER_REVIEWS.length,
      responded: OWNER_REVIEWS.filter((r) => r.owner_response).length,
      distribution,
    }];
  }
  const ownerReviewRespond = path.match(/^\/owner\/reviews\/(\d+)\/respond\/$/);
  if (ownerReviewRespond) {
    const id = Number(ownerReviewRespond[1]);
    const row = OWNER_REVIEWS.find((r) => r.id === id);
    if (row) row.owner_response = body?.response || body?.owner_response || '';
    return [200, row || {}];
  }

  /* ---------- admin workspace ---------- */
  if (path === '/auth/admin/users/' && method === 'get') return [200, page(ADMIN_USERS)];
  const adminUser = path.match(/^\/auth\/admin\/users\/(\d+)\/$/);
  if (adminUser) {
    const row = ADMIN_USERS.find((u) => u.id === Number(adminUser[1]));
    if (!row) return [404, { detail: 'User not found' }];
    if (method === 'patch') Object.assign(row, body);
    return [200, row];
  }
  if (path === '/auth/admin/owner-applications/' && method === 'get') return [200, page(ADMIN_APPLICATIONS)];
  const application = path.match(/^\/auth\/admin\/owner-applications\/(\d+)\/(approve|reject)\/$/);
  if (application) {
    const id = Number(application[1]);
    const row = ADMIN_APPLICATIONS.find((a) => a.id === id);
    if (row) row.status = application[2] === 'approve' ? 'approved' : 'rejected';
    return [200, row || {}];
  }
  if (path === '/auth/admin/audit-logs/' && method === 'get') return [200, ADMIN_AUDIT_LOGS];
  if (path === '/stations/admin/' && method === 'get') return [200, page(OWNER_STATIONS)];
  if (path === '/stations/admin/connectors/' && method === 'get') return [200, page(OWNER_CHARGERS)];
  if (path === '/bookings/admin/' && method === 'get') return [200, page(OWNER_BOOKINGS)];
  if (path === '/charging/admin/' && method === 'get') return [200, page(OWNER_SESSIONS)];
  if (path === '/payments/admin/' && method === 'get') return [200, page(ADMIN_PAYMENTS)];
  if (path === '/payouts/admin/' && method === 'get') return [200, page(ADMIN_PAYOUTS)];
  if (path === '/disputes/admin/' && method === 'get') return [200, page(ADMIN_DISPUTES)];
  const adminDispute = path.match(/^\/disputes\/admin\/(\d+)\/$/);
  if (adminDispute) return [200, ADMIN_DISPUTES.find((d) => d.id === Number(adminDispute[1])) || {}];
  if (path === '/maintenance/admin/' && method === 'get') return [200, page(ADMIN_MAINTENANCE)];
  if (path === '/reviews/admin/' && method === 'get') return [200, page(ADMIN_REVIEWS)];
  if (path === '/notifications/admin/' && method === 'get') return [200, page(ADMIN_NOTIFICATIONS)];
  if (path === '/notifications/admin/templates/' && method === 'get') return [200, page(ADMIN_TEMPLATES)];
  if (path === '/admin/operations/overview/') {
    const openTickets = ADMIN_MAINTENANCE.filter((m) => m.status === 'open');
    return [200, {
      generated_at: new Date().toISOString(),
      network_health: 96,
      total_stations: OWNER_STATIONS.length,
      total_connectors: OWNER_CHARGERS.length,
      active_sessions: OWNER_SESSIONS.filter((s) => s.status === 'in_progress').length,
      bookings_today: OWNER_BOOKINGS.filter((b) => new Date(b.start_time).toDateString() === new Date().toDateString()).length,
      open_disputes: ADMIN_DISPUTES.filter((d) => d.status === 'open').length,
      pending_approvals: ADMIN_APPLICATIONS.filter((a) => a.status === 'pending').length,
      payments_24h: ADMIN_PAYMENTS.length,
      stations: {
        active: OWNER_STATIONS.filter((s) => s.status === 'active').length,
        maintenance: OWNER_STATIONS.filter((s) => s.status === 'maintenance').length,
        inactive: OWNER_STATIONS.filter((s) => s.status === 'inactive').length,
        pending_review: OWNER_STATIONS.filter((s) => s.status === 'pending_review').length,
      },
      sessions: {
        active: OWNER_SESSIONS.filter((s) => s.status === 'in_progress').length,
        completed_24h: OWNER_SESSIONS.filter((s) => s.status === 'completed').length,
        failed_24h: 1,
      },
      maintenance: {
        open_total: openTickets.length,
        by_priority: {
          critical: openTickets.filter((t) => t.priority === 'critical').length,
          high: openTickets.filter((t) => t.priority === 'high').length,
        },
      },
      payments: { failures_24h: 2, failure_volume_24h: 118.4 },
      disputes: { open: ADMIN_DISPUTES.filter((d) => d.status === 'open').length },
      approvals: { owner_applications_pending: ADMIN_APPLICATIONS.filter((a) => a.status === 'pending').length },
      bookings: { conflicting_connectors: 0 },
      chargers: { available: OWNER_CHARGERS.filter((c) => c.status === 'available').length, offline: OWNER_CHARGERS.filter((c) => c.status !== 'available').length },
      alerts: [],
    }];
  }
  if (path === '/admin/operations/analytics/') {
    return [200, { revenue_series: OWNER_REVENUE_CHART, sessions_series: OWNER_REVENUE_CHART.map((d) => ({ date: d.date, sessions: d.sessions })) }];
  }
  if (path === '/admin/operations/network/') {
    return [200, { stations: OWNER_STATIONS.map((s) => ({ id: s.id, name: s.name, city: s.city, latitude: s.latitude, longitude: s.longitude, status: s.status, connectors: s.connectors_count })) }];
  }
  if (path === '/admin/operations/reconciliation/') {
    return [200, { matched: 24, unmatched: 2, difference: 118.4, last_run: new Date().toISOString() }];
  }
  if (path === '/admin/settings/') return [200, ADMIN_SETTINGS];
  if (path === '/auth/customer/dashboard/') {
    return [200, { stations_visited: 3, total_energy_kwh: 87.4, total_spent: 548.7, vehicle_count: DEMO_VEHICLES.length }];
  }

  // everything else the shell asks for (notifications, sessions, payments)
  if (method === 'get') return [200, page([])];
  return [200, {}];
}

export default function demoAdapter(config) {
  const method = (config.method || 'get').toLowerCase();
  let path = (config.url || '').replace(/^\/api\/v1/, '');
  if (!path.startsWith('/')) path = `/${path}`;
  let body = config.data;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const [status, data] = route(method, path, config.params || {}, body);
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const response = { data, status, statusText: String(status), headers: {}, config, request: {} };
      if (status >= 400) {
        const error = new Error(data?.detail || 'Request failed');
        error.config = config;
        error.response = response;
        reject(error);
      } else {
        resolve(response);
      }
    }, 120);
  });
}
