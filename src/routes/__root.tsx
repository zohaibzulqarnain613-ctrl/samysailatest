import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useLocation,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode, Suspense } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import Navbar from "@/components/Navbar";
import { whenPageIdle } from "@/lib/when-page-idle";

import CookieConsent from "@/components/CookieConsent";
import { getConsent, onConsentChange } from "@/lib/cookie-consent";
import { ChatLauncherPlaceholder, loadChatWidget, warmUpChatWidget } from "@/components/ChatBot";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Pages are public and identical for every visitor, so let Vercel's edge CDN
  // cache the server-rendered HTML (browsers still revalidate every visit).
  // A new deployment automatically purges this cache.
  headers: () => ({
    "Cache-Control": "public, max-age=0, must-revalidate",
    "Vercel-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "SamysAI | AI Automation Agency — AI Phone Callers, Chatbots & Growth Systems" },
      {
        name: "description",
        content:
          "SamysAI builds AI phone callers, chatbots, outreach systems, CRM automations and custom web apps that scale business growth. Book a free strategy call.",
      },
      { name: "author", content: "SamysAI" },
      { name: "keywords", content: "AI automation agency, AI phone callers, AI chatbots, cold email automation, CRM auto sync, web development, app development, digital marketing, content creation, SamysAI" },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1" },
      { name: "theme-color", content: "#0b1020" },
      { property: "og:title", content: "SamysAI | AI Automation Agency" },
      {
        property: "og:description",
        content:
          "AI phone callers, chatbots, outreach automations and custom software that scale your business. See verified client experiences and case studies.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "SamysAI" },
      { property: "og:locale", content: "en_US" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "SamysAI | AI Automation Agency" },
      {
        name: "twitter:description",
        content:
          "AI phone callers, chatbots, outreach automations and custom software that scale your business.",
      },
    ],
    // Third-party origins are only DNS-prefetched (not preconnected): they are
    // used below the fold or after load, so early connections would just
    // compete with the page's own critical files on mobile networks.
    links: [
      {
        rel: "dns-prefetch",
        href: "https://prod.spline.design",
      },
      {
        rel: "dns-prefetch",
        href: "https://images.unsplash.com",
      },
      {
        rel: "dns-prefetch",
        href: "https://images.pexels.com",
      },
      // Chat widget: connect to its servers and start downloading its files
      // (365 KB) from the first moment, at LOW priority so the page's own
      // files always go first. When the widget starts after page load its
      // files are already here, so the chat bubble appears right away.
      { rel: "preconnect", href: "https://cdn.convocore.ai" },
      { rel: "preconnect", href: "https://na-cloudflare.vg-stuff.com", crossOrigin: "anonymous" },
      { rel: "preconnect", href: "https://na-gcp-api.vg-stuff.com", crossOrigin: "anonymous" },
      {
        rel: "preload",
        href: "https://cdn.convocore.ai/vg_live_build/vg_bundle.js",
        as: "script",
        fetchPriority: "low",
      },
      {
        rel: "preload",
        href: "https://cdn.convocore.ai/vg_live_build/styles.css",
        as: "style",
        fetchPriority: "low",
      },

      {
        rel: "preload",
        href: appCss,
        as: "style",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      // SamysAI logo for browser tabs, Google results (needs a multiple of 48px)
      // and phone home screens.
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", href: "/icon-96.png", type: "image/png", sizes: "96x96" },
      { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

// ScrollToTop removed to allow TanStack Router's native scrollRestoration: true to manage position memory correctly.

// Main pages whose code is fetched in the background once the current page is
// idle, so tapping a menu link opens the page instantly.
const PREFETCH_PATHS = [
  "/",
  "/about",
  "/blog",
  "/services/ai-phone-callers",
  "/services/ai-chatbots",
  "/services/web-development",
  "/services/app-development",
  "/services/cold-email-dashboard",
  "/services/content-creation",
  "/services/digital-marketing",
] as const;

function usePrefetchMainPages() {
  const router = useRouter();
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    return whenPageIdle(
      () => {
        const current = window.location.pathname;
        for (const to of PREFETCH_PATHS) {
          if (to === current) continue;
          router.preloadRoute({ to }).catch(() => {});
        }
      },
      { minDelay: 2500, timeout: 4000 },
    );
  }, [router]);
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  usePrefetchMainPages();

  return (
    <QueryClientProvider client={queryClient}>

      <div className="w-full bg-gradient-to-br from-gray-900 via-black to-gray-800 overflow-x-hidden">
        <Navbar />
        <main className="w-full">
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Suspense fallback={<div className="min-h-screen w-full bg-gray-950" />}>
            <Outlet />
          </Suspense>
        </main>
        <Suspense fallback={null}>
          <DeferredChatBot />
          <ChatLauncherPlaceholder />
          <CookieConsent />
        </Suspense>
      </div>
    </QueryClientProvider>
  );
}

function DeferredChatBot() {
  useEffect(() => {
    // 1) Connect to the widget's servers and fetch its files at low priority
    //    straight away (they never block the page's own files).
    warmUpChatWidget();
    // 2) If cookies are accepted, start the widget the moment the page has
    //    loaded, or on the first scroll / tap / key press if that comes sooner.
    //    Without consent it starts only when the visitor taps the chat button.
    const events = ['scroll', 'pointerdown', 'keydown', 'touchstart'] as const;
    const start = () => {
      cleanup();
      loadChatWidget();
    };
    const cleanup = () => {
      window.removeEventListener('load', start);
      events.forEach((e) => window.removeEventListener(e, start));
    };
    const startIfAccepted = () => {
      if (getConsent() !== 'accepted') return;
      if (document.readyState === 'complete') {
        start();
      } else {
        window.addEventListener('load', start, { once: true });
        events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
      }
    };
    startIfAccepted();
    const offConsent = onConsentChange(startIfAccepted);
    return () => {
      offConsent();
      cleanup();
    };
  }, []);

  return null;
}

