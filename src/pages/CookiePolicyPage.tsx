import React from 'react';
import { Link } from '@tanstack/react-router';
import { Cookie, ExternalLink, MessageCircle, Settings, Shield, ArrowLeft } from 'lucide-react';
import { openCookieSettings } from '@/lib/cookie-consent';

const CookiePolicyPage: React.FC = () => {
  // Keep this in step with what the site really does (see
  // src/lib/cookie-consent.ts and src/components/ChatBot.tsx).
  const sections = [
    {
      icon: Cookie,
      title: 'What Are Cookies',
      content: [
        'Cookies are small text files a website can store on your device.',
        'Websites can also save information in your browser\'s local storage, which works in a similar way. This policy covers both.'
      ]
    },
    {
      icon: Settings,
      title: 'What This Website Stores',
      content: [
        'Our website does not set cookies of its own, and it does not use analytics, advertising or tracking tools.',
        'Your cookie choice: we save whether you chose Accept or Reject in your browser, so we do not have to ask on every visit. We ask again after about 6 months.',
        'Page loading: if part of a page fails to load, we may save a temporary marker so the page reloads only once. It is removed when you close the tab.'
      ]
    },
    {
      icon: MessageCircle,
      title: 'Our Chat Assistant',
      content: [
        'The chat assistant is provided by Voiceflow. It is the only optional part of our website that saves information in your browser.',
        'When it runs, it connects to Voiceflow and saves a random visitor ID in your browser. If you use the chat, it also saves your conversation there, and your messages are sent to Voiceflow so the assistant can reply.',
        'If you choose Accept, the chat starts automatically when you visit.',
        'If you choose Reject, or make no choice, the chat stays off and starts only if you open it yourself.'
      ]
    },
    {
      icon: Shield,
      title: 'Managing Your Choice',
      content: [
        'You can change your choice at any time with the button below. Switching to Reject also removes what the chat has saved in your browser.',
        'You can also delete stored data in your browser settings. We will then ask for your choice again.'
      ]
    },
    {
      icon: ExternalLink,
      title: 'Other Services',
      content: [
        'Some 3D graphics and images load from Spline and Unsplash, and the chat, when it runs, loads from Voiceflow. Like any web request, this shares technical details such as your IP address with them.',
        'Our booking links open Calendly, which is a separate website with its own cookies and cookie policy.'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-black pt-16">
      {/* Subtle Background Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:100px_100px] pointer-events-none"></div>

      {/* Gradient Orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 py-20">
        {/* Back Button */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-12 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Home</span>
        </Link>

        {/* Header */}
        <div className="mb-16">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
              <Cookie className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-5xl md:text-7xl font-bold">
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Cookie Policy
                </span>
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-400">
            <span>SamysAI</span>
            <span>•</span>
            <span>Last Updated: December 2026</span>
          </div>
        </div>

        {/* Introduction */}
        <div className="mb-12">
          <p className="text-lg text-gray-300 leading-relaxed">
            <span className="text-white font-medium">SamysAI</span> keeps this simple: our website sets no cookies of its own and does not track you for analytics or advertising. This policy explains the little information that is saved in your browser, what our chat assistant does, and how to change your choice.
          </p>
        </div>

        {/* Sections */}
        <div className="space-y-12">
          {sections.map((section, index) => {
            const IconComponent = section.icon;
            return (
              <div key={index} className="group">
                <div className="flex items-start gap-6">
                  <div className="flex-shrink-0 w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center border border-white/10 group-hover:border-blue-500/50 group-hover:bg-blue-500/10 transition-all duration-300">
                    <IconComponent className="w-5 h-5 text-gray-400 group-hover:text-blue-400 transition-colors" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-semibold text-white mb-4 tracking-tight">
                      {index + 1}. {section.title}
                    </h2>
                    <ul className="space-y-3">
                      {section.content.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-gray-400 leading-relaxed">
                          <div className="flex-shrink-0 w-1.5 h-1.5 bg-blue-500 rounded-full mt-2"></div>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    {section.title === 'Managing Your Choice' && (
                      <button
                        type="button"
                        onClick={openCookieSettings}
                        className="mt-5 min-h-11 rounded-full border border-blue-500/50 bg-blue-600/20 px-5 text-sm font-semibold text-blue-400 transition-colors hover:bg-blue-600 hover:text-white"
                      >
                        Change my cookie choice
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Spacing */}
        <div className="h-20"></div>
      </div>
    </div>
  );
};

export default CookiePolicyPage;
