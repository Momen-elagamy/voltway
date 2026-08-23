import { Link } from 'react-router-dom';
import { IconVehicle, IconZap } from '../icons';

export default function RoleSelector() {
  return (
    <section className="landing-section" id="role-select">
      <div className="landing-container">
        <div className="section-header-center">
          <div className="section-eyebrow">Get Started</div>
          <h2 className="section-title">How will you use VoltWay?</h2>
        </div>

        <div className="role-grid">
          <div className="role-card">
            <div className="role-icon"><IconVehicle size={32} /></div>
            <h3>I'm a Driver</h3>
            <p>Find and reserve EV charging stations near you.</p>
            <Link to="/register/driver" className="btn btn-primary">Get Started</Link>
          </div>

          <div className="role-card">
            <div className="role-icon"><IconZap size={32} /></div>
            <h3>I'm a Station Owner</h3>
            <p>Manage chargers, bookings, revenue, and operations.</p>
            <Link to="/register/owner" className="btn btn-primary">Manage My Stations</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
