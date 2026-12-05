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
import { useEffect, type ReactNode, Suspense, useState } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { lazyWithRetry } from "../lib/lazy-with-retry";
import Navbar from "@/components/Navbar";
import { whenPageIdle } from "@/lib/when-page-idle";

const ChatBot = lazyWithRetry(() => import("@/components/ChatBot"));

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
      // Chat widget host: resolve DNS early so the bubble appears quickly
      // right after page load.
      {
        rel: "dns-prefetch",
        href: "https://cdn.convocore.ai",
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
      { rel: "icon", href: "/favicon.png", type: "image/png" },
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
        </Suspense>
      </div>
    </QueryClientProvider>
  );
}

function DeferredChatBot() {
  const [shouldRender, setShouldRender] = useState(false);
  
  useEffect(() => {
    // The chat widget is a ~380 KB third-party bundle. It starts loading the
    // moment the page itself has finished loading (window "load"), so it
    // appears right away but never competes with the page's first paint.
    // A first interaction (scroll / tap / key) starts it even sooner.
    const events = ['scroll', 'pointerdown', 'keydown', 'touchstart'] as const;
    let done = false;
    let idleId: number | undefined;
    const load = () => {
      if (done) return;
      done = true;
      cleanup();
      if ('requestIdleCallback' in window) {
        // Short timeout: show the bubble within ~0.5s of page load at most.
        idleId = window.requestIdleCallback(() => setShouldRender(true), { timeout: 500 });
      } else {
        setShouldRender(true);
      }
    };
    const cleanup = () => {
      window.removeEventListener('load', load);
      events.forEach((e) => window.removeEventListener(e, load));
    };
    if (document.readyState === 'complete') {
      load();
    } else {
      window.addEventListener('load', load, { once: true });
      events.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    }
    return () => {
      cleanup();
      if (idleId !== undefined && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    };
  }, []);

  if (!shouldRender) return null;
  return <ChatBot />;
}

