import { Link } from 'react-router-dom';

const STATIONS = [
  { x: '18%', y: '30%', status: 'available', label: 'Green Charge' },
  { x: '35%', y: '55%', status: 'charging', label: 'City Center' },
  { x: '55%', y: '25%', status: 'available', label: 'Tech Park' },
  { x: '70%', y: '60%', status: 'charging', label: 'Downtown Hub' },
  { x: '82%', y: '35%', status: 'offline', label: 'Mall Station' },
  { x: '25%', y: '70%', status: 'available', label: 'Airport' },
  { x: '60%', y: '75%', status: 'charging', label: 'University' },
];

export default function Hero() {
  return (
    <section className="hero-section">
      <div className="landing-container">
        <div className="hero-inner">
          <div>
            <div className="hero-eyebrow">
              <span className="dot" />
              Live charging network
            </div>
            <h1 className="hero-title">
              Charge smarter.<br />
              <span className="accent">Drive further.</span>
            </h1>
            <p className="hero-subtitle">
              Find, reserve, and manage EV charging stations through one intelligent charging platform.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-primary">Find a Charging Station</Link>
              <Link to="/owner/register" className="btn btn-outline-primary">Manage Your Station</Link>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-dashboard">
              <div className="hero-dashboard-header">
                <span className="title">VoltWay Network</span>
                <div className="status-dots">
                  <span style={{ background: 'var(--vw-primary)' }} />
                  <span style={{ background: 'var(--vw-warning)' }} />
                  <span style={{ background: '#999' }} />
                </div>
              </div>
              <div className="hero-dashboard-body">
                <div className="hero-stats-grid">
                  <div className="hero-stat-card">
                    <div className="stat-label">Available</div>
                    <div className="stat-value" style={{ color: 'var(--vw-primary)' }}>12</div>
                    <div className="stat-sub">chargers</div>
                  </div>
                  <div className="hero-stat-card">
                    <div className="stat-label">Charging</div>
                    <div className="stat-value" style={{ color: 'var(--vw-warning)' }}>8</div>
                    <div className="stat-sub">in session</div>
                  </div>
                  <div className="hero-stat-card">
                    <div className="stat-label">Offline</div>
                    <div className="stat-value" style={{ color: '#999' }}>2</div>
                    <div className="stat-sub">chargers</div>
                  </div>
                </div>
                <div className="hero-map-preview">
                  <div className="hero-map-grid" />
                  {STATIONS.map((s, i) => (
                    <div
                      key={i}
                      className={`hero-map-dot ${s.status}`}
                      style={{ left: s.x, top: s.y }}
                      title={s.label}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
