import { useState } from 'react';

const TABS = {
  driver: {
    label: 'For Drivers',
    steps: [
      { title: 'Find', desc: 'Locate nearby charging stations on the map.' },
      { title: 'Reserve', desc: 'Book a charger before you arrive.' },
      { title: 'Charge', desc: 'Start your session and monitor progress.' },
      { title: 'Pay', desc: 'Automatic secure payment on completion.' },
    ],
  },
  owner: {
    label: 'For Station Owners',
    steps: [
      { title: 'Connect', desc: 'Register and list your charging stations.' },
      { title: 'Manage', desc: 'Configure pricing, schedules, and access.' },
      { title: 'Monitor', desc: 'Track live charger status and sessions.' },
      { title: 'Grow', desc: 'Analyze data and optimize your network.' },
    ],
  },
};

export default function HowItWorks() {
  const [activeTab, setActiveTab] = useState('driver');
  const tab = TABS[activeTab];

  return (
    <section className="landing-section landing-section-alt" id="how-it-works">
      <div className="landing-container">
        <div className="section-header-center">
          <div className="section-eyebrow">How It Works</div>
          <h2 className="section-title">Simple from start to finish.</h2>
        </div>

        <div className="hiw-tabs" role="tablist">
          {Object.entries(TABS).map(([key, t]) => (
            <button
              key={key}
              className={`hiw-tab ${activeTab === key ? 'active' : ''}`}
              onClick={() => setActiveTab(key)}
              role="tab"
              aria-selected={activeTab === key}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="hiw-steps" role="tabpanel">
          {tab.steps.map((s, i) => (
            <div key={`${activeTab}-${i}`} className="hiw-step">
              <div className="hiw-step-num">{i + 1}</div>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
