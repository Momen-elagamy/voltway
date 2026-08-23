import { IconZap, IconLock, IconReport, IconRevenue, IconShield } from '../icons';

const ITEMS = [
  { icon: <IconZap size={28} />, title: 'Real-time Infrastructure', desc: 'Live charger status and session monitoring across your network.' },
  { icon: <IconLock size={28} />, title: 'Secure Payments', desc: 'Encrypted transactions with automated payout processing.' },
  { icon: <IconReport size={28} />, title: 'Operational Visibility', desc: 'Complete dashboards for revenue, utilization, and maintenance.' },
  { icon: <IconRevenue size={28} />, title: 'Scalable Platform', desc: 'From a single charger to a national network, built to grow.' },
  { icon: <IconShield size={28} />, title: 'Role-based Access', desc: 'Separate experiences for drivers, owners, and administrators.' },
];

export default function TrustSection() {
  return (
    <section className="landing-section landing-section-alt" id="trust">
      <div className="landing-container">
        <div className="section-header-center">
          <div className="section-eyebrow">Platform</div>
          <h2 className="section-title">Built for the infrastructure that powers tomorrow.</h2>
        </div>

        <div className="trust-grid">
          {ITEMS.map((item) => (
            <div key={item.title} className="trust-item">
              <div className="trust-icon">{item.icon}</div>
              <h4>{item.title}</h4>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
