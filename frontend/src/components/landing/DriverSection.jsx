const STEPS = ['Find', 'Compare', 'Reserve', 'Charge', 'Go'];

export default function DriverSection() {
  return (
    <section className="landing-section" id="drivers">
      <div className="landing-container">
        <div className="split-section-inner">
          <div>
            <div className="section-eyebrow">For Drivers</div>
            <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>
              Built for drivers.
            </h2>
            <p className="section-subtitle" style={{ marginBottom: '2rem' }}>
              Your next charge is closer than you think.
            </p>

            <div className="split-steps">
              {STEPS.map((step, i) => (
                <div key={step} className="split-step">
                  <span className="step-num">{i + 1}</span>
                  {step}
                </div>
              ))}
            </div>

            <a href="#role-select" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Explore Charging
            </a>
          </div>

          <div className="split-product-card">
            <div className="split-product-header">
              <h4>Green Charge</h4>
            </div>
            <div className="split-product-body">
              <div className="split-product-row">
                <span className="label">Station</span>
                <span className="value">Green Charge</span>
              </div>
              <div className="split-product-row">
                <span className="label">Distance</span>
                <span className="value">1.2 km</span>
              </div>
              <div className="split-product-row">
                <span className="label">Availability</span>
                <span className="value">
                  <span className="badge-available">
                    <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--vw-primary)', display: 'inline-block' }} />
                    6 / 8
                  </span>
                </span>
              </div>
              <div className="split-product-row">
                <span className="label">Fastest charger</span>
                <span className="value">150 kW</span>
              </div>
              <div className="split-product-row">
                <span className="label">Price</span>
                <span className="value">$0.20 / kWh</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
