import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import { useQuery } from '@tanstack/react-query';
import { getStations } from '../../api/stations';
import { LoadingState, EmptyState } from '../../components/ui';
import { IconCheck, IconClose } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const CAIRO_CENTER = [30.05, 31.23];
const STATUS_COLORS = { active: 'var(--vw-success)', maintenance: 'var(--vw-warning)', pending_review: 'var(--vw-warning)', inactive: 'var(--vw-muted)' };
const MIN_REROUTE_METERS = 40;
const ARRIVAL_RADIUS_METERS = 90;

const BOLT_SVG = `<svg viewBox="0 0 24 24" width="16" height="16"><path d="M13 2 4.5 13.5h5L10 22l8.5-11.5h-5L13 2z" fill="#fff"/></svg>`;
const USER_SVG = `<span class="vw-user-dot"></span>`;

function haversineKm([lat1, lon1], [lat2, lon2]) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = (
    Math.sin(dLat / 2) ** 2
    + (Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180)
      * Math.sin(dLon / 2) ** 2)
  );
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function fetchRoute(from, to) {
  const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) throw new Error('no-route');
  const r = data.routes[0];
  return {
    coords: r.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    km: r.distance / 1000,
    mins: r.duration / 60,
  };
}

const evPinIcon = (color, selected) => L.divIcon({
  className: '',
  html: `<div class="vw-ev-pin${selected ? ' is-selected' : ''}" style="--pin:${color}">${BOLT_SVG}</div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
});

const userPinIcon = () => L.divIcon({
  className: '',
  html: USER_SVG,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function MapController({ bounds, flyTarget }) {
  const map = useMap();
  useEffect(() => {
    if (bounds && bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds.map((p) => L.latLng(p))), { padding: [42, 42], maxZoom: 13 });
    }
  }, [bounds, map]);
  useEffect(() => {
    if (flyTarget) map.flyTo(flyTarget, Math.max(map.getZoom(), 13), { duration: 0.8 });
  }, [flyTarget, map]);
  return null;
}

function formatDuration(mins, t) {
  const total = Math.round(mins);
  const min = t ? t('map.min') : 'min';
  if (total < 60) return `${total} ${min}`;
  const hr = t ? t('map.hr') : 'hr';
  return `${Math.floor(total / 60)} ${hr} ${total % 60} ${min}`;
}

function playChime() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  [660, 880, 1180].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + i * 0.16;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.start(t);
    osc.stop(t + 0.45);
  });
}

export default function StationMapPage() {
  const {t, dir, tl} = useUi();
  const [userPos, setUserPos] = useState(null);
  const [locating, setLocating] = useState(false);
  const [live, setLive] = useState(false);
  const [geoError, setGeoError] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [flyTarget, setFlyTarget] = useState(null);
  const [search, setSearch] = useState('');
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [navigating, setNavigating] = useState(false);
  const [arrived, setArrived] = useState(false);

  const watchRef = useRef(null);
  const lastReroutePosRef = useRef(null);
  const rerouteTimerRef = useRef(null);
  const selectedRef = useRef(null);
  const userPosRef = useRef(null);
  const positionedRef = useRef([]);
  const navigatingRef = useRef(false);

  const { data, isLoading } = useQuery({
    queryKey: ['stations', { page_size: 200 }],
    queryFn: () => getStations({ page_size: 200 }).then((r) => r.data),
  });

  const positioned = useMemo(() => (
    (data?.results || [])
      .filter((s) => s.latitude && s.longitude)
      .map((s) => ({ ...s, lat: parseFloat(s.latitude), lng: parseFloat(s.longitude) }))
  ), [data]);

  useEffect(() => { selectedRef.current = selectedId; }, [selectedId]);
  useEffect(() => { userPosRef.current = userPos; }, [userPos]);
  useEffect(() => { positionedRef.current = positioned; }, [positioned]);
  useEffect(() => { navigatingRef.current = navigating; }, [navigating]);

  const withDistance = useMemo(() => (
    positioned.map((s) => ({
      ...s,
      distanceKm: userPos ? haversineKm(userPos, [s.lat, s.lng]) : null,
    }))
  ), [positioned, userPos]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = needle
      ? withDistance.filter((s) => `${s.name} ${s.city}`.toLowerCase().includes(needle))
      : withDistance;
    return [...list].sort((a, b) => {
      if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
      return a.name.localeCompare(b.name);
    });
  }, [withDistance, search]);

  const requestRoute = async (origin, destId) => {
    const dest = positionedRef.current.find((s) => s.id === destId);
    if (!dest) return;
    setRouteLoading(true);
    setRouteError('');
    try {
      const result = await fetchRoute(origin, [dest.lat, dest.lng]);
      setRoute(result);
    } catch {
      setRoute(null);
      setRouteError(t('map.errRoute'));
    } finally {
      setRouteLoading(false);
    }
  };

  const arrive = () => {
    stopWatch();
    lastReroutePosRef.current = null;
    clearTimeout(rerouteTimerRef.current);
    setNavigating(false);
    setArrived(true);
    playChime();
  };

  const handlePosition = (pos) => {
    const next = [pos.coords.latitude, pos.coords.longitude];
    setUserPos(next);
    setLocationError('');

    const destId = selectedRef.current;
    if (destId != null && navigatingRef.current) {
      const dest = positionedRef.current.find((s) => s.id === destId);
      if (dest && haversineKm(next, [dest.lat, dest.lng]) * 1000 <= ARRIVAL_RADIUS_METERS) {
        arrive();
        return;
      }
    }

    if (!destId) return;
    const prev = lastReroutePosRef.current;
    if (prev && haversineKm(prev, next) * 1000 < MIN_REROUTE_METERS) return;
    lastReroutePosRef.current = next;
    clearTimeout(rerouteTimerRef.current);
    rerouteTimerRef.current = setTimeout(() => requestRoute(next, destId), 600);
  };

  const startWatch = () => {
    if (!navigator.geolocation || watchRef.current != null) return;
    watchRef.current = navigator.geolocation.watchPosition(
      handlePosition,
      () => setGeoError(true),
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 15000,
      },
    );
    setLive(true);
  };

  const stopWatch = () => {
    if (watchRef.current != null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    setLive(false);
  };

  const beginNavigation = () => {
    setNavigating(true);
    setArrived(false);
    startWatch();
    const origin = userPosRef.current;
    const destId = selectedRef.current;
    if (origin && destId != null) requestRoute(origin, destId);
  };

  const locateMe = () => {
    if (!navigator.geolocation) {
      setLocationError(t('map.errUnsupported'));
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        lastReroutePosRef.current = null;
        handlePosition(pos);
        setFlyTarget([pos.coords.latitude, pos.coords.longitude]);
      },
      () => {
        setLocating(false);
        setLocationError(t('map.errDenied'));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const toggleLive = () => {
    if (live) stopWatch();
    else startWatch();
  };

  useEffect(() => () => {
    if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current);
    clearTimeout(rerouteTimerRef.current);
  }, []);

  const selectStation = (station) => {
    if (station.id !== selectedId) {
      setNavigating(false);
      setArrived(false);
      setRoute(null);
    }
    setSelectedId(station.id);
    setFlyTarget([station.lat, station.lng]);
    if (userPosRef.current) requestRoute(userPosRef.current, station.id);
    else setLocationError(t('map.errEnableFirst'));
  };

  const clearRoute = () => {
    if (navigatingRef.current) stopWatch();
    setNavigating(false);
    setArrived(false);
    setRoute(null);
    setRouteError('');
    setSelectedId(null);
  };

  const bounds = useMemo(
    () => (positioned.length ? positioned.map((s) => [s.lat, s.lng]) : null),
    [positioned],
  );

  const selectedStation = withDistance.find((s) => s.id === selectedId);

  return (
    <div className="vw-page-container vw-map-page" dir={dir}>
      <div className="vw-map-header">
        <h1>{t('map.title')}</h1>
        <p>
          <span className="vw-map-count">{positioned.length} {positioned.length === 1 ? t('map.stationOne') : t('map.stations')}</span>
          {t('map.hint')}
        </p>
      </div>

      <div className="vw-map-layout">
        <div className="vw-map-shell">
          {isLoading ? (
            <LoadingState />
          ) : positioned.length === 0 ? (
            <EmptyState title={t('map.empty')} />
          ) : (
            <>
              <MapContainer center={CAIRO_CENTER} zoom={6} style={{ height: '100%', width: '100%' }}>
                {/* CARTO's basemap now answers "API KEY REQUIRED" without a key,
                    so the map uses OpenStreetMap's own tiles. */}
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                  maxZoom={19}
                />
                <MapController bounds={bounds} flyTarget={flyTarget} />
                {filtered.map((s) => (
                  <Marker
                    key={`${s.id}-${s.id === selectedId ? 'sel' : 'std'}`}
                    position={[s.lat, s.lng]}
                    icon={evPinIcon(STATUS_COLORS[s.status] || 'var(--vw-success)', s.id === selectedId)}
                    eventHandlers={{ click: () => selectStation(s) }}
                  />
                ))}
                {userPos && (
                  <Marker position={userPos} icon={userPinIcon()} />
                )}
                {route && (
                  <>
                    <Polyline positions={route.coords} pathOptions={{ color: '#ffffff', weight: 9, opacity: 0.85 }} />
                    <Polyline positions={route.coords} pathOptions={{ color: '#0f9d63', weight: 5, opacity: 0.95 }} />
                  </>
                )}
              </MapContainer>

              <div className="vw-map-fabs">
                <button type="button" className={`vw-btn vw-btn-ghost vw-map-fab${userPos ? ' is-on' : ''}`} onClick={locateMe} disabled={locating}>
                  {locating ? t('map.locating') : t('map.locateMe')}
                </button>
                <button
                  type="button"
                  className={`vw-btn vw-btn-ghost vw-map-fab${live ? ' is-live' : ''}`}
                  onClick={toggleLive}
                  disabled={!userPos && !live}
                  title={live ? t('map.stopLive') : t('map.trackLive')}
                >
                  <span className="vw-live-dot" />
                  {live ? t('map.live') : t('map.goLive')}
                </button>
              </div>

              {(route || routeLoading || routeError || arrived) && (
                <div className={`vw-route-bar${navigating ? ' is-nav' : ''}${arrived ? ' is-arrived' : ''}`}>
                  {arrived && (
                    <>
                      <span className="vw-nav-trophy" aria-hidden="true"><IconCheck size={15} /></span>
                      <span className="vw-nav-success">
                        {t('map.arrived')}
                        <small>{t('map.arrivedHint')}</small>
                      </span>
                      <button type="button" className="vw-btn vw-nav-action" onClick={clearRoute}>{t('map.done')}</button>
                    </>
                  )}

                  {!arrived && navigating && route && (
                    <>
                      <span className="vw-route-title">{selectedStation?.name}</span>
                      <span className="vw-route-meta">
                        {t('map.remaining')} {route.km.toFixed(1)} {t('map.km')} • {formatDuration(route.mins, t)}
                      </span>
                      <span className="vw-route-live">{t('map.nav')}</span>
                      <button type="button" className="vw-route-close" onClick={clearRoute} aria-label={t('map.exitNav')}><IconClose size={14} /></button>
                    </>
                  )}

                  {!arrived && !navigating && routeLoading && (
                    <span className="vw-route-loading">{t('map.buildingRoute')}</span>
                  )}

                  {!arrived && !navigating && !routeLoading && route && (
                    <>
                      <span className="vw-route-title">{selectedStation?.name}</span>
                      <span className="vw-route-meta">
                        {route.km.toFixed(1)} {t('map.km')} • {formatDuration(route.mins, t)}
                      </span>
                      <button type="button" className="vw-btn vw-nav-action" onClick={beginNavigation}>
                        {t('map.startNav')}
                      </button>
                      <button type="button" className="vw-route-close" onClick={clearRoute} aria-label={t('map.clearRoute')}><IconClose size={14} /></button>
                    </>
                  )}

                  {!arrived && !navigating && !routeLoading && !route && routeError && (
                    <>
                      <span className="vw-route-error">{routeError}</span>
                      <button type="button" className="vw-route-close" onClick={() => setRouteError('')} aria-label={t('map.dismiss')}><IconClose size={14} /></button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <aside className="vw-map-panel">
          <input
            className="vw-input vw-panel-search"
            placeholder={t('map.searchPlaceholder')}
            aria-label={t('map.searchAria')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="vw-panel-heading">
            <strong>{userPos ? t('map.nearest') : t('map.allStations')}</strong>
            <span>{filtered.length}</span>
          </div>
          <div className="vw-near-list">
            {filtered.slice(0, 50).map((s) => (
              <button
                key={s.id}
                type="button"
                className={`vw-near-card${s.id === selectedId ? ' is-active' : ''}`}
                onClick={() => selectStation(s)}
              >
                <span className="vw-near-status" style={{ background: STATUS_COLORS[s.status] || 'var(--vw-success)' }} />
                <span className="vw-near-body">
                  <span className="vw-near-name">{tl(s.name)}</span>
                  <span className="vw-near-sub">
                    {tl(s.city)}
                    {s.avg_rating ? ` • ★ ${Number(s.avg_rating).toFixed(1)} (${s.review_count})` : ''}
                  </span>
                </span>
                {s.distanceKm != null && (
                  <span className="vw-near-distance">
                    {s.distanceKm < 1 ? `${Math.round(s.distanceKm * 1000)} m` : `${s.distanceKm.toFixed(1)} km`}
                  </span>
                )}
              </button>
            ))}
            {filtered.length === 0 && <div className="vw-select-empty">{t('map.noMatch')}</div>}
          </div>
          {locationError && <div className="vw-form-hint vw-map-hint">{locationError}</div>}
          {geoError && !locationError && <div className="vw-form-hint vw-map-hint">{t('map.errTracking')}</div>}
          {selectedStation && (
            <Link className="vw-btn vw-btn-primary vw-panel-details" to={`/stations/${selectedStation.id}`}>
              {t('map.details')}
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
