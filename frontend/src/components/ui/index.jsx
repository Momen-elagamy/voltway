export function StatusDot({ status, size = 8 }) {
  const colors = {
    available: 'var(--vw-primary)',
    active: 'var(--vw-primary)',
    approved: 'var(--vw-primary)',
    completed: 'var(--vw-primary)',
    charging: 'var(--vw-warning)',
    pending: 'var(--vw-warning)',
    processing: 'var(--vw-warning)',
    partial: 'var(--vw-warning)',
    offline: '#999',
    inactive: '#999',
    cancelled: '#999',
    suspended: 'var(--vw-danger)',
    rejected: 'var(--vw-danger)',
    failed: 'var(--vw-danger)',
    critical: 'var(--vw-danger)',
    maintenance: 'var(--vw-danger)',
    open: 'var(--vw-warning)',
    assigned: '#5b8def',
    in_progress: '#5b8def',
    resolved: 'var(--vw-primary)',
    occupied: 'var(--vw-warning)',
  };
  return (
    <span
      className="vw-status-dot"
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: colors[status] || '#999',
        flexShrink: 0,
      }}
    />
  );
}

export function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    default: { background: '#f0f1ef', color: 'var(--vw-text)' },
    primary: { background: 'var(--vw-primary-light)', color: 'var(--vw-primary)' },
    success: { background: '#e8f5ee', color: '#176B4D' },
    warning: { background: '#fff8e1', color: '#b8860b' },
    danger: { background: '#fde8e8', color: '#c0392b' },
    info: { background: '#e8f0fe', color: '#1a5fb4' },
    muted: { background: 'var(--vw-bg)', color: 'var(--vw-text-muted)' },
  };
  const style = variants[variant] || variants.default;
  return (
    <span
      className={`vw-badge ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '2px 10px',
        borderRadius: 4,
        fontSize: '0.75rem',
        fontWeight: 600,
        lineHeight: '1.5',
        ...style,
      }}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const labels = {
    available: 'Available', active: 'Active', approved: 'Approved',
    completed: 'Completed', charging: 'Charging', pending: 'Pending',
    pending_review: 'Pending Review', processing: 'Processing',
    offline: 'Offline', inactive: 'Inactive',
    cancelled: 'Cancelled', suspended: 'Suspended', rejected: 'Rejected',
    failed: 'Failed', maintenance: 'Maintenance', occupied: 'Occupied',
    open: 'Open', assigned: 'Assigned', in_progress: 'In Progress',
    resolved: 'Resolved', critical: 'Critical', draft: 'Draft',
    confirmed: 'Confirmed', no_show: 'No-show', partial: 'Partial',
    low: 'Low', medium: 'Medium', high: 'High',
  };
  const variant = {
    available: 'success', active: 'success', approved: 'success',
    completed: 'success', confirmed: 'success', resolved: 'success',
    charging: 'warning', pending: 'warning', pending_review: 'warning',
    processing: 'warning', partial: 'warning', occupied: 'warning',
    open: 'warning', assigned: 'info', in_progress: 'info',
    offline: 'muted', inactive: 'muted', cancelled: 'muted',
    draft: 'muted', no_show: 'muted',
    suspended: 'danger', rejected: 'danger', failed: 'danger',
    critical: 'danger', maintenance: 'danger',
  };
  return (
    <Badge variant={variant[status] || 'default'}>
      <StatusDot status={status} />
      {labels[status] || status}
    </Badge>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="vw-empty-state">
      {icon && <div className="vw-empty-state-icon">{icon}</div>}
      {title && <h3 className="vw-empty-state-title">{title}</h3>}
      {description && <p className="vw-empty-state-desc">{description}</p>}
      {action && <div className="vw-empty-state-action">{action}</div>}
    </div>
  );
}

export function LoadingState({ text = 'Loading...' }) {
  return (
    <div className="vw-loading-state">
      <div className="vw-spinner" />
      {text && <span className="vw-loading-text">{text}</span>}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong', onRetry }) {
  return (
    <div className="vw-error-state">
      <div className="vw-empty-state-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      </div>
      <h3 className="vw-empty-state-title">{message}</h3>
      {onRetry && (
        <button className="vw-btn vw-btn-primary" onClick={onRetry} style={{ marginTop: 12 }}>
          Try again
        </button>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, breadcrumbs }) {
  return (
    <div className="vw-page-header">
      {breadcrumbs && (
        <div className="vw-breadcrumbs">{breadcrumbs}</div>
      )}
      <div className="vw-page-header-row">
        <div>
          <h1 className="vw-page-title">{title}</h1>
          {subtitle && <p className="vw-page-subtitle">{subtitle}</p>}
        </div>
        {actions && <div className="vw-page-actions">{actions}</div>}
      </div>
    </div>
  );
}

export function StatCard({ label, value, change, icon, subtitle }) {
  return (
    <div className="vw-stat-card">
      <div className="vw-stat-card-header">
        <span className="vw-stat-label">{label}</span>
        {icon && <div className="vw-stat-icon">{icon}</div>}
      </div>
      <div className="vw-stat-value">{value}</div>
      {subtitle && <div className="vw-stat-subtitle">{subtitle}</div>}
      {change && (
        <div className={`vw-stat-change ${change.startsWith('+') ? 'positive' : change.startsWith('-') ? 'negative' : ''}`}>
          {change}
        </div>
      )}
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, variant = 'danger' }) {
  if (!open) return null;
  return (
    <div className="vw-modal-overlay" onClick={onCancel}>
      <div className="vw-modal" onClick={(e) => e.stopPropagation()}>
        <h3 className="vw-modal-title">{title}</h3>
        <p className="vw-modal-message">{message}</p>
        <div className="vw-modal-actions">
          <button className="vw-btn vw-btn-ghost" onClick={onCancel}>Cancel</button>
          <button className={`vw-btn vw-btn-${variant}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="vw-tabs">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          className={`vw-tab ${active === tab.key ? 'active' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
          {tab.count !== undefined && <span className="vw-tab-count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function DataTable({ columns, data, onRowClick, emptyText = 'No data' }) {
  if (!data?.length) {
    return <EmptyState title={emptyText} />;
  }
  return (
    <div className="vw-table-wrap">
      <table className="vw-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr
              key={row.id || i}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              style={onRowClick ? { cursor: 'pointer' } : undefined}
            >
              {columns.map((col) => (
                <td key={col.key}>{col.render ? col.render(row[col.key], row) : row[col.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
