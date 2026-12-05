import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
  defaultPreload: "intent",
  defaultPreloadStaleTime: 30000,
  // Keep the current page on screen while the next one loads (no blank flash);
  // only show the placeholder if a navigation is genuinely slow.
  defaultPendingMs: 1000,
  defaultPendingMinMs: 200,
  defaultPendingComponent: () => <div className="min-h-screen w-full bg-gray-950" />,
  });

  return router;
};
