import { Link } from 'react-router-dom';

export default function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="landing-container">
        <div className="landing-footer-inner">
          <div>
            <div className="landing-footer-brand">VoltWay</div>
            <p className="landing-footer-brand-desc">
              The intelligent EV charging platform for drivers and station operators.
            </p>
          </div>

          <div className="landing-footer-col">
            <h5>Platform</h5>
            <Link to="/register">For Drivers</Link>
            <Link to="/owner/register">For Station Owners</Link>
            <a href="#how-it-works">How It Works</a>
          </div>

          <div className="landing-footer-col">
            <h5>Company</h5>
            <a href="#trust">About</a>
            <a href="mailto:contact@voltway.io">Contact</a>
          </div>

          <div className="landing-footer-col">
            <h5>Legal</h5>
            <a href="#privacy">Privacy</a>
            <a href="#terms">Terms</a>
          </div>
        </div>

        <div className="landing-footer-bottom">
          &copy; {new Date().getFullYear()} VoltWay. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
