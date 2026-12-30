type EventData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: { track: (name: string, data?: EventData) => unknown };
  }
}

const RETRY_MS = 500;
const MAX_TRIES = 20;

/**
 * Send a custom event to Umami. The script loads after the page, so an early event waits up to
 * 10 seconds for it. If Umami is blocked or missing, the event is dropped without an error.
 */
export function trackEvent(name: string, data?: EventData, tries = 0): void {
  if (typeof window === "undefined") return;
  if (window.umami) {
    try {
      // track() returns a promise; a blocked request must not show up as an error.
      Promise.resolve(window.umami.track(name, data)).catch(() => {});
    } catch {
      // Analytics must never break the page.
    }
    return;
  }
  if (tries < MAX_TRIES) window.setTimeout(() => trackEvent(name, data, tries + 1), RETRY_MS);
}
