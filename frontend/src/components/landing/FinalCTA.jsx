import { Link } from 'react-router-dom';

export default function FinalCTA() {
  return (
    <section className="final-cta">
      <div className="landing-container">
        <h2 className="section-title">Ready to power the future?</h2>
        <p className="section-subtitle">
          Whether you're looking for your next charge or running a charging network,
          VoltWay gives you the tools to move smarter.
        </p>
        <div className="final-cta-actions">
          <Link to="/register" className="btn btn-primary">Start Charging</Link>
          <Link to="/owner/register" className="btn btn-outline-primary" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}>
            Start Managing
          </Link>
        </div>
      </div>
    </section>
  );
}
