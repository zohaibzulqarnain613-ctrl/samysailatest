import { useEffect, type FC } from 'react';

declare global {
  interface Window {
    VG_CONFIG?: Record<string, unknown>;
  }
}

// SamysAI Convocore chatbot (new agent). Replaces the previous widget
// (pCKLFgnMUr7ITbTKd7gF). Mounted by DeferredChatBot in routes/__root.tsx
// right after the page has finished loading.
const CHATBOT_ID = 'vBkk1LVYc7IvqJPhUM1W';

const ChatBot: FC = () => {
  useEffect(() => {
    if (document.getElementById('vg_bundle_script')) return;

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
      stylesheets: ['https://cdn.convocore.ai/vg_live_build/styles.css'],
    };

    const script = document.createElement('script');
    script.id = 'vg_bundle_script';
    script.src = 'https://cdn.convocore.ai/vg_live_build/vg_bundle.js';
    script.defer = true;
    document.body.appendChild(script);
  }, []);

  return null;
};

export default ChatBot;
