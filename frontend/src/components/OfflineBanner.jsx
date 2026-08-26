import { useEffect, useState } from 'react';
import { IconWifi } from './icons';

/** Fixed banner shown while the browser reports no internet connection. */
export default function OfflineBanner() {
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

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

  if (!offline) return null;

  return (
    <div className="vw-offline-banner" role="alert">
      <IconWifi size={15} />
      You're offline. Reconnect to keep your session in sync.
    </div>
  );
}
