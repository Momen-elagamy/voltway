const FEATURES = [
  {
    number: '01',
    title: 'Find Chargers',
    description: 'Discover nearby charging stations and compare availability.',
  },
  {
    number: '02',
    title: 'Reserve',
    description: 'Book the charger you need before you arrive.',
  },
  {
    number: '03',
    title: 'Charge',
    description: 'Monitor your charging session in real time.',
  },
  {
    number: '04',
    title: 'Manage',
    description: 'Station owners get complete operational visibility.',
  },
];

export default function FeatureGrid() {
  return (
    <section className="landing-section" id="features">
      <div className="landing-container">
        <div className="section-header-center">
          <div className="section-eyebrow">Platform</div>
          <h2 className="section-title">Everything you need to charge and operate smarter.</h2>
        </div>

        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div key={f.number} className="feature-card">
              <div className="feature-number">{f.number}</div>
              <h3>{f.title}</h3>
              <p>{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
