import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    VG_CONFIG?: Record<string, unknown>;
  }
}

// SamysAI Convocore chatbot (new agent). Replaces the previous widget
// (pCKLFgnMUr7ITbTKd7gF).
const CHATBOT_ID = 'vBkk1LVYc7IvqJPhUM1W';
const BUNDLE_URL = 'https://cdn.convocore.ai/vg_live_build/vg_bundle.js';
const STYLES_URL = 'https://cdn.convocore.ai/vg_live_build/styles.css';
// Hosts the widget talks to as soon as it starts (its API, fonts).
const WIDGET_ORIGINS = [
  'https://cdn.convocore.ai',
  'https://na-gcp-api.vg-stuff.com',
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
];

function addLink(rel: string, href: string, extra: Record<string, string> = {}) {
  if (document.querySelector(`link[rel="${rel}"][href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = rel;
  link.href = href;
  for (const [k, v] of Object.entries(extra)) link.setAttribute(k, v);
  document.head.appendChild(link);
}

/**
 * Step 1 (as soon as the app starts): open connections to the widget's hosts
 * and download its files at LOW priority, so they never compete with the page's
 * own images/scripts but are already in the cache when the widget starts.
 */
export function warmUpChatWidget() {
  for (const origin of WIDGET_ORIGINS) {
    addLink('preconnect', origin, origin.includes('gstatic') ? { crossorigin: '' } : {});
  }
  addLink('preload', BUNDLE_URL, { as: 'script', fetchpriority: 'low' });
  addLink('preload', STYLES_URL, { as: 'style', fetchpriority: 'low' });
}

export function isChatWidgetLoaded() {
  return document.getElementById('vg_bundle_script') !== null;
}

/** Removes what the widget has saved in this browser (used on "Reject"). */
export function clearChatStorage() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key === 'never_show_proactive' || key === 'theme_value' || key.includes(CHATBOT_ID)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // storage blocked: nothing was saved
  }
}

/**
 * Step 2: start the widget. Runs after page load once cookies are accepted, or
 * when the visitor taps the chat button themselves.
 */
export function loadChatWidget() {
  if (isChatWidgetLoaded()) return;

  // Overlay container the Convocore widget renders into.
  if (!document.getElementById('VG_OVERLAY_CONTAINER')) {
    const overlay = document.createElement('div');
    overlay.id = 'VG_OVERLAY_CONTAINER';
    overlay.style.width = '0';
    overlay.style.height = '0';
    document.body.appendChild(overlay);
  }

  window.VG_CONFIG = {
    ID: CHATBOT_ID,
    region: 'na',
    render: 'bottom-right',
    stylesheets: [STYLES_URL],
  };

  const script = document.createElement('script');
  script.id = 'vg_bundle_script';
  script.src = BUNDLE_URL;
  script.async = true;
  document.body.appendChild(script);
}

/**
 * Instant chat button.
 *
 * The Convocore widget needs 2–4 s after page load before its launcher shows
 * (it downloads a 365 KB file, then checks in with its servers). This is a
 * pixel-identical copy of that launcher, rendered with the page itself, so
 * the chat button is visible from the very first paint. The moment the real
 * launcher has finished its entrance it sits exactly on top of this one and
 * the copy removes itself, so visitors never see a swap. A tap before the
 * widget is ready is remembered and opens the chat as soon as it is.
 */
export function ChatLauncherPlaceholder() {
  const [state, setState] = useState<'idle' | 'waiting' | 'gone'>('idle');
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let started = 0;
    const timer = window.setInterval(() => {
      // Until the widget is started (cookies accepted or button tapped) this
      // button simply stays in place.
      if (!isChatWidgetLoaded()) return;
      started ||= Date.now();
      const container = document.querySelector<HTMLElement>('.vg-widget-controls-container');
      const real = container?.querySelector<HTMLButtonElement>('button');
      const ready = !!real && container!.style.opacity === '1';
      if (ready) {
        window.clearInterval(timer);
        if (stateRef.current === 'waiting') real!.click();
        setState('gone');
      } else if (Date.now() - started > 20000) {
        // Widget never appeared (blocked / offline): don't leave a dead button.
        window.clearInterval(timer);
        setState('gone');
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  if (state === 'gone') return null;

  return (
    <>
    {/* The real launcher slides up from below; keep it hidden until it has
        landed on this one, otherwise two buttons show for ~0.6s. */}
    <style>{'.vg-widget-controls-container{visibility:hidden!important}'}</style>
    <button
      type="button"
      aria-label="Open chat"
      className="chat-launcher-placeholder"
      onClick={() => {
        loadChatWidget();
        setState('waiting');
      }}
      style={{
        position: 'fixed',
        right: 45,
        bottom: 52,
        zIndex: 899,
        width: 64,
        height: 64,
        padding: 0,
        border: 0,
        borderRadius: 12,
        overflow: 'hidden',
        background: 'rgb(11, 16, 32)',
        boxShadow: 'rgba(30, 107, 255, 0.45) 0px 4px 14px 0px',
        cursor: 'pointer',
        transform: state === 'waiting' ? 'scale(0.97)' : undefined,
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <img
        src="/favicon.png"
        alt=""
        width={64}
        height={64}
        style={{ display: 'block', width: 64, height: 64, objectFit: 'cover', borderRadius: 9999 }}
      />
      {state === 'waiting' && (
        <span
          aria-hidden="true"
          className="animate-spin"
          style={{
            position: 'absolute',
            inset: 4,
            borderRadius: 9999,
            border: '2px solid rgba(255,255,255,0.15)',
            borderTopColor: 'rgba(96,165,250,0.95)',
          }}
        />
      )}
    </button>
    </>
  );
}
