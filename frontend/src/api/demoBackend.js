/* Demo backend: answers the same requests the real API answers, in memory and
   in localStorage, so every screen works end to end without a server.
   The real axios client and every api/*.js module stay exactly as they are —
   this is only the adapter, so dropping a real VITE_API_URL back in restores
   the live backend with no screen changes. */
import { DEMO_BOOKINGS, DEMO_CITIES, DEMO_OWNER, DEMO_STATIONS, DEMO_USER, DEMO_VEHICLES } from './demoData';

const KEY = {
  session: 'demo.session',
  bookings: 'demo.bookings',
  vehicles: 'demo.vehicles',
  favorites: 'demo.favorites',
};

export const DEMO_MODE = !import.meta.env.VITE_API_URL;
export const DEMO_LOGIN = { email: 'driver@voltway.demo', password: 'demo1234' };
export const DEMO_OWNER_LOGIN = { email: 'owner@voltway.demo', password: 'demo1234' };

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

const users = { 'driver@voltway.demo': DEMO_USER, 'owner@voltway.demo': DEMO_OWNER };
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

  // reviews are read as a plain array by the station page
  if (method === 'get' && /\/reviews\//.test(path)) return [200, []];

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
