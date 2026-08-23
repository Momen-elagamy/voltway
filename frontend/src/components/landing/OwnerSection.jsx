const CHART_HEIGHTS = [40, 55, 45, 70, 60, 85, 75, 90, 65, 80, 70, 95];

export default function OwnerSection() {
  return (
    <section className="landing-section landing-section-alt" id="owners">
      <div className="landing-container">
        <div className="split-section-inner reverse">
          <div>
            <div className="section-eyebrow">For Station Owners</div>
            <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>
              Built for charging businesses.
            </h2>
            <p className="section-subtitle" style={{ marginBottom: '1rem' }}>
              Turn your charging stations into a smarter business.
            </p>
            <p className="section-subtitle" style={{ marginBottom: '2rem', fontSize: '0.95rem' }}>
              Monitor chargers, manage bookings, understand utilization, track revenue,
              and operate your entire charging network from one platform.
            </p>
            <a href="#role-select" className="btn btn-primary">
              Explore Owner Platform
            </a>
          </div>

          <div className="split-product-card">
            <div className="split-product-header">
              <h4>Owner Dashboard</h4>
            </div>
            <div className="split-product-body">
              <div className="owner-preview-grid">
                <div className="owner-preview-metric">
                  <div className="metric-label">Revenue</div>
                  <div className="metric-value">$42,820</div>
                </div>
                <div className="owner-preview-metric">
                  <div className="metric-label">Platform Fees</div>
                  <div className="metric-value">$4,282</div>
                </div>
                <div className="owner-preview-metric">
                  <div className="metric-label">Net Revenue</div>
                  <div className="metric-value text-primary">$38,538</div>
                </div>
                <div className="owner-preview-metric">
                  <div className="metric-label">Active Chargers</div>
                  <div className="metric-value">18 / 24</div>
                </div>
                <div className="owner-preview-metric">
                  <div className="metric-label">Occupancy</div>
                  <div className="metric-value">74%</div>
                </div>
                <div className="owner-preview-metric">
                  <div className="metric-label">Avg. Rating</div>
                  <div className="metric-value">4.7</div>
                </div>
              </div>
              <div className="owner-chart-mini">
                {CHART_HEIGHTS.map((h, i) => (
                  <div
                    key={i}
                    className="owner-chart-bar"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
