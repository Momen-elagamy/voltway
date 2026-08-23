import { useState } from 'react';

export default function AdminSettingsPage() {
  const [platformName, setPlatformName] = useState('VoltWay');
  const [supportEmail, setSupportEmail] = useState('support@voltway.com');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">System Settings</h1>
      </div>

      <div className="vw-card" style={{ maxWidth: 600 }}>
        <div className="vw-card-header">
          <h3 className="vw-card-title">General</h3>
        </div>
        <div className="vw-card-body">
          <div className="vw-form-group">
            <label className="vw-label">Platform Name</label>
            <input
              className="vw-input"
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
            />
          </div>
          <div className="vw-form-group">
            <label className="vw-label">Support Email</label>
            <input
              className="vw-input"
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
            />
          </div>
          <div className="vw-form-group">
            <label className="vw-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
              />
              Enable Maintenance Mode
            </label>
            <small className="vw-text-muted">When enabled, only admins can access the platform.</small>
          </div>
          <div className="vw-flex" style={{ gap: 12, marginTop: 16 }}>
            <button className="vw-btn vw-btn-primary" onClick={handleSave}>
              {saved ? 'Saved!' : 'Save Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
