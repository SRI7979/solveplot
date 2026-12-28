'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { analyticsClient, identifyAnalytics } from '@/lib/posthog-client';
import { analyticsPath } from '@/lib/analytics-privacy';
import { acquisitionSource } from '@/lib/product-analytics';
import { guestNavigation } from '@/lib/guest-navigation';

let lastPath: string | null = null;
export default function PostHogAnalytics() {
  const pathname = usePathname();
  const initialDocument = useRef(true);
  useEffect(() => {
    let cancelled = false;
    const guest = initialDocument.current && guestNavigation();
    initialDocument.current = false;
    async function refresh(authChanged = false) {
      const ph = await analyticsClient();
      if (!ph || cancelled) return;
      try {
        const response = !authChanged && guest ? null :
          await fetch('/api/analytics/identity', { cache: 'no-store' });
        if (!response) await identifyAnalytics(null);
        else if (response.ok) {
          const data = await response.json();
          if (cancelled) return;
          await identifyAnalytics(typeof data.userId === 'string' ? data.userId : null);
        }
      } catch { /* Identity lookup failure never changes authentication. */ }
      if (cancelled) return;
      const path = analyticsPath(pathname);
      if (lastPath === pathname) return;
      lastPath = pathname;
      if (!path) return;
      ph.capture('$pageview', { $current_url: `${location.origin}${path}`, $referrer: document.referrer, source: acquisitionSource(document.referrer, location.origin) });
      if (path === '/solve') ph.capture('solver_opened');
    }
    void refresh().catch(() => {});
    const onAuth = () => { void refresh(true).catch(() => {}); };
    window.addEventListener('solveplot:auth-changed', onAuth);
    return () => { cancelled = true; window.removeEventListener('solveplot:auth-changed', onAuth); };
  }, [pathname]);
  return null;
}
