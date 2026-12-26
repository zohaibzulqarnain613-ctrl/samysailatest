import { useEffect, useRef, useState } from 'react';
import { getConsent, onConsentChange } from '@/lib/cookie-consent';
import { whenPageIdle } from '@/lib/when-page-idle';

interface VoiceflowChat {
  load: (config: Record<string, unknown>) => Promise<void> | void;
  open: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    voiceflow?: { chat?: VoiceflowChat };
  }
}

const PROJECT_ID = '6b2f83ad0c0aaa88ac4c1952';
const BUNDLE_URL = 'https://cdn.voiceflow.com/widget-next/bundle.mjs';
const SCRIPT_ID = 'voiceflow-script';
const GIVE_UP_MS = 20_000;

/**
 * Voiceflow works out the chat window's position only once, when it loads. If
 * the window is resized or the device rotated after that, the chat gets stuck
 * at the top left, so its place is set here for every size: a box above the
 * button at the bottom right, or the full screen on phones (either way up).
 */
const LAYOUT_CSS = `
.vfrc-chat__container {
  inset: auto 20px 84px auto !important;
  width: 400px !important;
  height: calc(100% - 104px) !important;
  max-height: 800px !important;
}
.vfrc-chat { border-radius: 16px !important; }
@media (max-width: 480px), (max-height: 480px) {
  .vfrc-chat__container {
    inset: 0 !important;
    width: 100% !important;
    height: 100% !important;
    max-height: none !important;
    z-index: 1;
  }
  .vfrc-chat { border-radius: 0 !important; }
}`;

function applyLayout() {
  const root = document.getElementById('voiceflow-chat')?.shadowRoot;
  if (!root || root.querySelector('[data-samysai-layout]')) return;
  const style = document.createElement('style');
  style.setAttribute('data-samysai-layout', '');
  style.textContent = LAYOUT_CSS;
  root.appendChild(style);
}

/** Starts the Voiceflow widget once. A failed download can be tried again. */
function loadChatWidget() {
  if (document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement('script');
  script.id = SCRIPT_ID;
  script.src = BUNDLE_URL;
  script.async = true;
  script.onload = () => {
    window.voiceflow?.chat?.load({
      verify: { projectID: PROJECT_ID },
      url: 'https://general-runtime.voiceflow.com',
      voice: { url: 'https://runtime-api.voiceflow.com' },
    });
  };
  script.onerror = () => script.remove();
  document.body.appendChild(script);
}

/** On "Reject": stops the chat and removes what it saved in this browser. */
export function stopChatWidget() {
  const running = document.getElementById(SCRIPT_ID) !== null;
  if (running) window.voiceflow?.chat?.destroy?.();
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('voiceflow-')) localStorage.removeItem(key);
    }
  } catch {
    // storage blocked: nothing was saved
  }
  // Restart the page so no part of the widget keeps running.
  if (running) window.location.reload();
}

function findRealLauncher() {
  const root = document.getElementById('voiceflow-chat')?.shadowRoot;
  const button = root?.querySelector<HTMLButtonElement>('.vfrc-launcher');
  const icon = button?.querySelector('img');
  const ready = !!button && button.offsetWidth > 0 && (!icon || icon.complete);
  return ready ? button : null;
}

/**
 * Chat button and widget loader.
 *
 * The widget is a 550 KB download, so it never competes with the page: it
 * starts once the page is idle and cookies are accepted, or when the visitor
 * taps the button. Until then this copy of its launcher (same size, place and
 * colours) is shown from the first paint, and removes itself once the real one
 * covers it. An early tap opens the chat as soon as it is ready.
 */
export default function ChatBot() {
  const [state, setState] = useState<'idle' | 'waiting' | 'gone'>('idle');
  const waitingSince = useRef<number | null>(null);

  useEffect(() => {
    let cancelIdle: (() => void) | undefined;
    const startIfAccepted = () => {
      if (getConsent() !== 'accepted') return;
      cancelIdle?.();
      cancelIdle = whenPageIdle(loadChatWidget);
    };
    startIfAccepted();
    const offConsent = onConsentChange(startIfAccepted);

    const timer = window.setInterval(() => {
      const real = findRealLauncher();
      if (real) {
        window.clearInterval(timer);
        applyLayout();
        real.setAttribute('aria-label', 'Open or close chat');
        if (waitingSince.current !== null) window.voiceflow?.chat?.open();
        setState('gone');
      } else if (waitingSince.current !== null && Date.now() - waitingSince.current > GIVE_UP_MS) {
        // Blocked or offline: stop the spinner so the visitor can try again.
        waitingSince.current = null;
        setState('idle');
      }
    }, 100);

    return () => {
      cancelIdle?.();
      offConsent();
      window.clearInterval(timer);
    };
  }, []);

  if (state === 'gone') return null;

  return (
    <button
      type="button"
      aria-label="Open chat"
      aria-busy={state === 'waiting'}
      className="chat-launcher fixed bottom-5 right-5 z-[9999] flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-0 bg-[rgb(3,81,252)] p-0"
      onClick={() => {
        waitingSince.current ??= Date.now();
        setState('waiting');
        loadChatWidget();
      }}
    >
      <img src="/favicon.png" alt="" width={32} height={32} className="h-8 w-8 rounded-[2px]" />
      {state === 'waiting' && (
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-spin rounded-full border-2 border-white/25 border-t-white"
        />
      )}
    </button>
  );
}
