import { useEffect } from 'react';

const BASE_TITLE = 'VoltWay - EV Charging Marketplace';

/** Sets the browser tab title per page, restoring the default on unmount. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | VoltWay` : BASE_TITLE;
    return () => {
      document.title = BASE_TITLE;
    };
  }, [title]);
}
