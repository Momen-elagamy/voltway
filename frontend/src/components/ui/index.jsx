import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CountUp } from '../../lib/motion';
import { IconZap } from '../icons';
import { useUi } from '../../lib/ui/UiContext';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ open, onClose, title, children, footer, size = 'sm', labelledBy }) {
  const panelRef = useRef(null);
  const previouslyFocused = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocused.current = document.activeElement;

    const panel = panelRef.current;
    if (panel) {
      const focusable = panel.querySelectorAll(FOCUSABLE_SELECTOR);
      (focusable[0] || panel).focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
        return;
      }
      if (e.key === 'Tab' && panel) {
        const focusable = Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previouslyFocused.current instanceof HTMLElement) {
        previouslyFocused.current.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="vw-modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div
        ref={panelRef}
        className={`vw-modal vw-modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy || undefined}
        tabIndex={-1}
      >
        {title && (
          <h3 id={labelledBy} className="vw-modal-title">{title}</h3>
        )}
        {children}
        {footer && <div className="vw-modal-actions">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel, variant = 'danger' }) {
  const { t, tf } = useUi();
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="vw-modal-message">{message}</p>
      <div className="vw-modal-actions">
        <button type="button" className="vw-btn vw-btn-ghost" onClick={onCancel}>{t('Cancel')}</button>
        <button type="button" autoFocus className={`vw-btn vw-btn-${variant}`} onClick={onConfirm}>{t(confirmLabel)}</button>
      </div>
    </Modal>
  );
}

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
    assigned: 'var(--vw-info)',
    in_progress: 'var(--vw-info)',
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
    default: { background: 'var(--vw-neutral-surface)', color: 'var(--vw-text)' },
    primary: { background: 'var(--vw-primary-light)', color: 'var(--vw-primary)' },
    success: { background: 'var(--vw-success-surface)', color: 'var(--vw-success)' },
    warning: { background: 'var(--vw-warning-surface)', color: 'var(--vw-warning)' },
    danger: { background: 'var(--vw-danger-surface)', color: 'var(--vw-danger)' },
    info: { background: 'var(--vw-info-surface)', color: 'var(--vw-info)' },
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
  const { t, tf } = useUi();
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
      {labels[status] ? t(`status.${status}`) : status}
    </Badge>
  );
}

function DefaultEmptyArt() {
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="5" y="5" width="38" height="38" rx="10" className="vw-empty-art-bg" />
      <path
        d="M26 11 15 27h7.5L21 37l12-16h-8l1-10z"
        className="vw-empty-art-bolt"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="vw-empty-state">
      <div className="vw-empty-state-icon">{icon || <DefaultEmptyArt />}</div>
      {title && <h3 className="vw-empty-state-title">{title}</h3>}
      {description && <p className="vw-empty-state-desc">{description}</p>}
      {action && <div className="vw-empty-state-action">{action}</div>}
    </div>
  );
}

export function LoadingState({ text = 'Loading...' }) {
  const { t, tf } = useUi();
  return (
    <div className="vw-loading-state">
      <div className="vw-spinner" />
      {text && <span className="vw-loading-text">{text}</span>}
    </div>
  );
}

/** Shimmering placeholder blocks for initial page loads (no spinners). */
export function SkeletonList({ rows = 3, card = false }) {
  const { t, tf } = useUi();
  return (
    <div className="vw-skeleton-list" role="status" aria-label={t('Loading content')} aria-live="polite">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`vw-skeleton ${card ? 'is-card' : 'is-row'}`} style={{ animationDelay: `${i * 0.12}s` }} />
      ))}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong', onRetry }) {
  const { t, tf } = useUi();
  return (
    <div className="vw-error-state">
      <div className="vw-empty-state-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      </div>
      <h3 className="vw-empty-state-title">{t(message)}</h3>
      {onRetry && (
        <button className="vw-btn vw-btn-primary" onClick={onRetry} style={{ marginTop: 12 }}>
          {t('Try again')}
        </button>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, breadcrumbs, hero = true }) {
  if (!hero) {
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

  return (
    <div className="vw-page-hero">
      {breadcrumbs && (
        <div className="vw-breadcrumbs vw-page-hero-breadcrumbs">{breadcrumbs}</div>
      )}
      <div className="vw-page-hero-row">
        <div className="vw-page-hero-copy">
          <div className="vw-page-hero-head">
            <span className="vw-page-hero-icon"><IconZap size={17} /></span>
            <div className="vw-page-hero-text">
              <h1 className="vw-page-title">{title}</h1>
              {subtitle && <p className="vw-page-subtitle">{subtitle}</p>}
            </div>
          </div>
        </div>
        {actions && <div className="vw-page-actions">{actions}</div>}
      </div>
    </div>
  );
}

export function StatCard({ label, value, change, icon, subtitle, countUp = false }) {
  let valueNode = value;
  if (countUp) {
    const match = String(value).match(/^([^\d]*)([\d.,]+)(.*)$/);
    if (match) {
      const decimals = match[2].includes('.') ? 2 : 0;
      valueNode = (
        <CountUp
          prefix={match[1]}
          suffix={match[3]}
          decimals={decimals}
          value={parseFloat(match[2].replace(/,/g, ''))}
        />
      );
    }
  }
  return (
    <div className="vw-stat-card">
      <div className="vw-stat-card-header">
        <span className="vw-stat-label">{label}</span>
        {icon && <div className="vw-stat-icon">{icon}</div>}
      </div>
      <div className="vw-stat-value">{valueNode}</div>
      {subtitle && <div className="vw-stat-subtitle">{subtitle}</div>}
      {change && (
        <div className={`vw-stat-change ${change.startsWith('+') ? 'positive' : change.startsWith('-') ? 'negative' : ''}`}>
          {change}
        </div>
      )}
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  const { t } = useUi();
  return (
    <div className="vw-tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={active === tab.key}
          className={`vw-tab ${active === tab.key ? 'active' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {t(tab.label)}
          {tab.count !== undefined && <span className="vw-tab-count">{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}
