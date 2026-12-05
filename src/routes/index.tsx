import React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { lazyRouteComponent } from "@tanstack/react-router";
const HomePage = lazyRouteComponent(() => import("@/components/HomePage"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SamysAI | AI Automation That Scales Your Business" },
      {
        name: "description",
        content:
          "SamysAI builds AI phone callers, chatbots, outreach and web systems that automate growth for modern businesses.",
      },
      { property: "og:title", content: "SamysAI | AI Automation That Scales Your Business" },
      {
        property: "og:description",
        content:
          "AI phone callers, chatbots, cold email and custom builds that automate your growth.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://www.samysai.com/samysai-social-card.jpg" },
      { property: "og:image:alt", content: "SamysAI — AI Automation That Scales Your Business" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://www.samysai.com/samysai-social-card.jpg" },
      { name: "twitter:image:alt", content: "SamysAI — AI Automation That Scales Your Business" },
    ],
    // The robot still image is the largest element on phones (LCP): start
    // downloading it together with the CSS. The interactive 3D scene file is
    // no longer preloaded — it's fetched after load on desktop only.
    // (React already emits <link rel="preload" fetchpriority="high"> for the
    // robot <img fetchPriority="high"> in SplineScene, so no manual link here.)
  }),

  component: HomePage,
});
