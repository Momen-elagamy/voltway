const CHARGERS = [
  { id: '01', type: 'CCS', power: '150 kW', status: 'available', pct: null },
  { id: '02', type: 'CCS', power: '150 kW', status: 'charging', pct: 72 },
  { id: '03', type: 'Type 2', power: '22 kW', status: 'charging', pct: 41 },
  { id: '04', type: 'CCS', power: '150 kW', status: 'offline', pct: null },
  { id: '05', type: 'CCS', power: '150 kW', status: 'available', pct: null },
];

export default function LiveOperations() {
  return (
    <section className="landing-section" id="live-ops">
      <div className="landing-container">
        <div className="section-header-center">
          <div className="section-eyebrow">Live Operations</div>
          <h2 className="section-title">Know what's happening at your stations. Right now.</h2>
        </div>

        <div className="live-ops-grid">
          {CHARGERS.map((c) => (
            <div key={c.id} className="live-ops-card">
              <div className="charger-id">Charger {c.id}</div>
              <div className="charger-type">{c.type}</div>
              <div className="charger-power">{c.power}</div>
              <span className={`live-ops-status ${c.status}`}>
                <span className="status-dot" />
                {c.status === 'charging' ? `Charging ${c.pct}%` : c.status.toUpperCase()}
              </span>
              {c.pct !== null && (
                <div className="live-ops-progress">
                  <div className="live-ops-progress-fill" style={{ width: `${c.pct}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
