const MAP_STATIONS = [
  { x: '15%', y: '20%', status: 'available', name: 'Green Charge' },
  { x: '30%', y: '45%', status: 'charging', name: 'City Center' },
  { x: '50%', y: '15%', status: 'available', name: 'Tech Park' },
  { x: '65%', y: '55%', status: 'available', name: 'Downtown Hub' },
  { x: '80%', y: '30%', status: 'offline', name: 'Mall Station' },
  { x: '20%', y: '65%', status: 'charging', name: 'Airport' },
  { x: '55%', y: '70%', status: 'charging', name: 'University' },
  { x: '75%', y: '72%', status: 'available', name: 'Harbor' },
];

const PANEL_STATIONS = [
  { name: 'Green Charge', chargers: 8, available: true, detail: 'Available now' },
  { name: 'City Center', chargers: 12, available: false, detail: '6 available' },
  { name: 'Downtown Hub', chargers: 10, available: false, detail: '3 available' },
];

export default function NetworkMap() {
  return (
    <section className="landing-section landing-section-alt" id="network">
      <div className="landing-container">
        <div className="section-header-center">
          <div className="section-eyebrow">Real-time network</div>
          <h2 className="section-title">Charging infrastructure, connected in real time.</h2>
          <p className="section-subtitle">
            Every charger, every session, every station — visible and managed from a single view.
          </p>
        </div>

        <div className="network-visual">
          <div className="network-map">
            <div className="network-map-grid" />
            {MAP_STATIONS.map((s, i) => (
              <div
                key={i}
                className="network-station-marker"
                style={{ left: s.x, top: s.y }}
              >
                <div className={`network-station-dot ${s.status}`} />
                <span className="network-station-label">{s.name}</span>
              </div>
            ))}
          </div>

          <div className="network-panel">
            <div className="network-panel-title">Nearby Stations</div>
            {PANEL_STATIONS.map((s, i) => (
              <div key={i} className="network-station-item">
                <div className="network-station-info">
                  <h4>{s.name}</h4>
                  <p>{s.chargers} chargers</p>
                </div>
                <span className={`network-station-badge ${s.available ? 'available' : 'partial'}`}>
                  <span
                    className="network-live-dot"
                    style={{ background: s.available ? 'var(--vw-primary)' : 'var(--vw-warning)' }}
                  />
                  {s.detail}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
