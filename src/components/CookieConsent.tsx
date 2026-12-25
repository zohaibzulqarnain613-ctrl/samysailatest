import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Cookie } from 'lucide-react';
import { getConsent, onOpenCookieSettings, setConsent, type Consent } from '@/lib/cookie-consent';
import { clearChatStorage, isChatWidgetLoaded } from '@/components/ChatBot';

/**
 * Cookie popup: a sheet along the bottom on phones, a card above the chat
 * button (bottom-right) on larger screens, clear of the hero text and buttons.
 * It never blocks the page. On phones the chat button is hidden until a choice
 * is made (html[data-cookie-popup] in styles.css), as it would cover content.
 */
export default function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (getConsent() === null) setOpen(true);
    return onOpenCookieSettings(() => setOpen(true));
  }, []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.toggleAttribute('data-cookie-popup', true);
    return () => {
      root.removeAttribute('data-cookie-popup');
    };
  }, [open]);

  if (!open) return null;

  const choose = (choice: Consent) => {
    setConsent(choice);
    setOpen(false);
    if (choice === 'rejected') {
      clearChatStorage();
      // A running widget can't be stopped in place, so restart without it.
      if (isChatWidgetLoaded()) window.location.reload();
    }
  };

  const button =
    'min-h-11 flex-1 rounded-full px-4 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400';

  return (
    <section
      aria-label="Cookie choice"
      className="cookie-popup fixed inset-x-3 bottom-3 z-[890] rounded-2xl border border-white/15 bg-gray-900 p-4 shadow-2xl sm:left-auto sm:right-[45px] sm:bottom-[136px] sm:w-[25rem] sm:p-5"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <h2 className="flex items-center gap-2 text-base font-semibold text-white">
        <Cookie className="h-5 w-5 text-blue-400" aria-hidden="true" />
        Your privacy, your choice
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-300">
        Our chat assistant saves data in your browser and logs visits. If you reject, it only starts
        when you open it.{' '}
        <Link to="/cookie-policy" className="text-blue-400 underline underline-offset-2 hover:text-blue-300">
          Cookie Policy
        </Link>
      </p>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => choose('rejected')} className={`${button} border border-white/30 bg-white/10 hover:bg-white/20`}>
          Reject
        </button>
        <button type="button" onClick={() => choose('accepted')} className={`${button} border border-blue-600 bg-blue-600 hover:bg-blue-700`}>
          Accept
        </button>
      </div>
    </section>
  );
}
