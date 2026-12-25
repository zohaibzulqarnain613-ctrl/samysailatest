/**
 * Visitor's cookie choice. The site itself sets no cookies and has no
 * analytics; the only optional part is the chat widget, which stores data in
 * the browser and logs the visit. It starts by itself only after "accepted".
 * If analytics or ad tags are ever added, gate them on getConsent() too.
 */
export type Consent = 'accepted' | 'rejected';

const KEY = 'samysai-cookie-consent';
const MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000; // ask again after ~6 months
const CHANGE_EVENT = 'samysai:consent';
const OPEN_EVENT = 'samysai:cookie-settings';

// Used when localStorage is blocked, so the choice still holds for this visit.
let memory: Consent | null = null;

export function getConsent(): Consent | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (
      (saved?.choice === 'accepted' || saved?.choice === 'rejected') &&
      Date.now() - saved.at < MAX_AGE_MS
    ) {
      return saved.choice;
    }
  } catch {
    // storage blocked or unreadable
  }
  return memory;
}

export function setConsent(choice: Consent) {
  memory = choice;
  try {
    localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() }));
  } catch {
    // storage blocked: keep it in memory
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function onConsentChange(cb: () => void) {
  window.addEventListener(CHANGE_EVENT, cb);
  return () => window.removeEventListener(CHANGE_EVENT, cb);
}

/** Shows the popup again, e.g. from the Cookie Policy page. */
export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onOpenCookieSettings(cb: () => void) {
  window.addEventListener(OPEN_EVENT, cb);
  return () => window.removeEventListener(OPEN_EVENT, cb);
}
