import { Link, useNavigate } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle';

function BoltArt() {
  return (
    <svg viewBox="0 0 64 64" width="72" height="72" fill="none" aria-hidden="true">
      <rect x="6" y="6" width="52" height="52" rx="14" className="vw-err-art-bg" />
      <path
        d="M35 12 20 34h9l-2 18 17-24h-10l1-16z"
        className="vw-err-art-bolt"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Shared shell for full-page error screens (404 / 403 / 500).
 * Branded illustration + clear message + obvious way out.
 */
export function ErrorPage({ code, title, message, actions }) {
  return (
    <div className="vw-error-page">
      <div className="vw-error-card">
        <BoltArt />
        {code && <p className="vw-error-code">{code}</p>}
        <h1 className="vw-error-title">{title}</h1>
        <p className="vw-error-message">{message}</p>
        <div className="vw-error-actions">{actions}</div>
      </div>
    </div>
  );
}

export function GoBackButton() {
  const navigate = useNavigate();
  return (
    <button type="button" className="vw-btn vw-btn-ghost" onClick={() => navigate(-1)}>
      Go back
    </button>
  );
}

export function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <ErrorPage
      code="404"
      title="Page not found"
      message="The page you are looking for doesn't exist or has moved. Check the URL or head back to safety."
      actions={
        <>
          <GoBackButton />
          <Link to="/" className="vw-btn vw-btn-primary">Back to home</Link>
        </>
      }
    />
  );
}

export function ForbiddenPage({ message }) {
  usePageTitle('Access denied');
  return (
    <ErrorPage
      code="403"
      title="Access denied"
      message={message || "You don't have permission to view this area with your current account."}
      actions={
        <>
          <GoBackButton />
          <Link to="/" className="vw-btn vw-btn-primary">Back to home</Link>
        </>
      }
    />
  );
}

export function ServerErrorPage({ onRetry }) {
  usePageTitle('Something went wrong');
  return (
    <ErrorPage
      code="500"
      title="Something went wrong"
      message="An unexpected error occurred on our side. It has been noted - please try again."
      actions={
        <>
          {onRetry ? (
            <button type="button" className="vw-btn vw-btn-primary" onClick={onRetry}>Try again</button>
          ) : (
            <button type="button" className="vw-btn vw-btn-primary" onClick={() => window.location.reload()}>
              Reload the page
            </button>
          )}
          <Link to="/" className="vw-btn vw-btn-ghost">Back to home</Link>
        </>
      }
    />
  );
}
