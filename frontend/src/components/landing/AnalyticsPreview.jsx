const BAR_DATA = [35, 42, 38, 55, 48, 62, 58, 72, 65, 78, 70, 85, 80, 90, 82, 95, 88, 92, 85, 98];
const DAYS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];

const METRICS = [
  { label: 'Revenue', value: '$12,840', change: '+12.4%' },
  { label: 'Sessions', value: '1,284', change: '+8.2%' },
  { label: 'Occupancy', value: '74%', change: '+3.1%' },
  { label: 'Energy Delivered', value: '48.2 MWh', change: '+15.6%' },
];

export default function AnalyticsPreview() {
  return (
    <section className="landing-section" id="analytics">
      <div className="landing-container">
        <div className="section-header-center">
          <div className="section-eyebrow">Analytics</div>
          <h2 className="section-title">From charging data to better decisions.</h2>
          <p className="section-subtitle">
            Real-time insights across your entire charging network.
          </p>
        </div>

        <div className="analytics-visual">
          <div className="analytics-header">
            <span className="analytics-metric-tab active">Revenue</span>
            <span className="analytics-metric-tab">Sessions</span>
            <span className="analytics-metric-tab">Occupancy</span>
            <span className="analytics-metric-tab">Energy</span>
          </div>
          <div className="analytics-body">
            <div className="analytics-chart">
              <div className="analytics-chart-title">Daily Revenue</div>
              <div className="analytics-chart-bars">
                {BAR_DATA.map((h, i) => (
                  <div
                    key={i}
                    className="analytics-chart-bar"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
              <div className="analytics-chart-labels">
                {DAYS.map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </div>
            </div>
            <div className="analytics-sidebar">
              {METRICS.map((m) => (
                <div key={m.label} className="analytics-sidebar-metric">
                  <div className="label">{m.label}</div>
                  <div className="value">{m.value}</div>
                  <div className="change">{m.change}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
