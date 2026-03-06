import * as Sentry from '@sentry/react';

const dsn = import.meta.env.VITE_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    tracesSampleRate: import.meta.env.PROD ? 0.2 : 1.0,
    // Only send errors in production
    enabled: import.meta.env.PROD || !!dsn,
    beforeSend(event) {
      // Scrub sensitive data from breadcrumbs
      if (event.breadcrumbs) {
        event.breadcrumbs = event.breadcrumbs.map(b => {
          if (b.category === 'xhr' || b.category === 'fetch') {
            // Don't leak auth endpoints in breadcrumbs
            if (b.data?.url?.includes('/auth/')) {
              b.data.url = '[auth endpoint]';
            }
          }
          return b;
        });
      }
      return event;
    },
  });
}

export default Sentry;
