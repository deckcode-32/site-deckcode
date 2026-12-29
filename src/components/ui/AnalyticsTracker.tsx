import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export const GTM_CONTAINER_ID = 'GTM-P4CZFGTR';
export const GA_MEASUREMENT_ID = 'G-4ENS2G9C0S';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | unknown[]>;
  }
}

/**
 * Pushes virtual page_view events to Google Tag Manager (dataLayer) on SPA route changes.
 * Initial page load is tracked automatically by GTM's "Initialization - All Pages" trigger.
 */
export function AnalyticsTracker() {
  const { pathname, search, hash } = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (typeof window === 'undefined') return;
    window.dataLayer = window.dataLayer || [];

    const pagePath = `${pathname}${search}${hash}`;
    const timer = window.setTimeout(() => {
      window.dataLayer?.push({
        event: 'page_view',
        page_path: pagePath,
        page_location: window.location.href,
        page_title: document.title,
      });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [pathname, search, hash]);

  return null;
}
