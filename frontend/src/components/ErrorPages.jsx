import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { usePageTitle } from '../hooks/usePageTitle';

/**
 * Error screens in VoltWay's own grammar: the page's type on its own canvas,
 * a three-letter mark as the only graphic, one accent button, one quiet link,
 * and a strip of machine facts. No illustration, no card.
 */
function Facts({ pairs }) {
  return (
    <div className="vw-err-facts">
      {pairs.map(([k, v]) => (
        <span className="vw-err-fact" key={k}>
          <span className="vw-err-fact-k">{k}</span>
          <span className="vw-err-fact-v">{v}</span>
        </span>
      ))}
    </div>
  );
}

function clock() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function ErrorPage({ mark, title, message, actions, facts }) {
  return (
    <div className="vw-err">
      <p className="vw-err-mark">{mark}</p>
      <h1 className="vw-err-title">{title}</h1>
      <p className="vw-err-message">{message}</p>
      <div className="vw-err-actions">{actions}</div>
      {facts && <Facts pairs={facts} />}
    </div>
  );
}

export function GoBackButton() {
  const navigate = useNavigate();
  return (
    <button type="button" className="vw-err-quiet" onClick={() => navigate(-1)}>
      Go back
    </button>
  );
}

export function NotFoundPage() {
  usePageTitle('Page not found');
  const { pathname } = useLocation();
  return (
    <ErrorPage
      mark="404"
      title="This page isn't here"
      message="The link may be old, or the address was typed wrong. The home page still shows the network and the prices."
      actions={
        <>
          <Link to="/" className="vw-btn vw-btn-primary vw-err-primary">Back to home</Link>
          <Link to="/stations" className="vw-err-quiet">Find a charger</Link>
        </>
      }
      facts={[['PATH', pathname || '/'], ['TIME', clock()]]}
    />
  );
}

export function ForbiddenPage({ message }) {
  usePageTitle('Access denied');
  return (
    <ErrorPage
      mark="403"
      title="This area is not yours"
      message={message || 'Your account does not have access to this page. Sign in with the right account, or go back to the network.'}
      actions={
        <>
          <Link to="/" className="vw-btn vw-btn-primary vw-err-primary">Back to home</Link>
          <GoBackButton />
        </>
      }
      facts={[['STATUS', '403'], ['TIME', clock()]]}
    />
  );
}

export function ServerErrorPage({ onRetry }) {
  usePageTitle('Something went wrong');
  const [ref] = useState(() => 'E-' + Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0'));
  return (
    <ErrorPage
      mark="ERR"
      title="This page stopped working"
      message="Something failed while the page was loading. Nothing was charged. Reload the page; if it happens again, send me the code below."
      actions={
        <>
          <button
            type="button"
            className="vw-btn vw-btn-primary vw-err-primary"
            onClick={() => (onRetry ? onRetry() : window.location.reload())}
          >
            Reload the page
          </button>
          <Link to="/" className="vw-err-quiet">Back to home</Link>
        </>
      }
      facts={[['REF', ref], ['TIME', clock()]]}
    />
  );
}

/** Full-page offline state. Keeps the providers mounted; the routes come back on reconnect. */
export function OfflinePage() {
  usePageTitle('Offline');
  const { pathname } = useLocation();
  return (
    <ErrorPage
      mark="OFF"
      title="You are offline"
      message="The page cannot reach the network right now. Your booking is safe, and the page reloads itself when the connection comes back."
      actions={
        <>
          <button type="button" className="vw-btn vw-btn-primary vw-err-primary" onClick={() => window.location.reload()}>
            Try again
          </button>
          <Link to="/" className="vw-err-quiet">Back to home</Link>
        </>
      }
      facts={[['NET', 'offline'], ['PATH', pathname || '/'], ['TIME', clock()]]}
    />
  );
}

export function OfflineGate({ children }) {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);
  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);
  if (offline) return <OfflinePage />;
  return children;
}
