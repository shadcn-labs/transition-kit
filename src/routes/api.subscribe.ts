import { createFileRoute } from "@tanstack/react-router";

import { handleSubscribe } from "@/src/server/subscribe";

export const Route = createFileRoute("/api/subscribe")({
  server: {
    handlers: {
      POST: ({ request }) => handleSubscribe(request),
    },
  },
});
