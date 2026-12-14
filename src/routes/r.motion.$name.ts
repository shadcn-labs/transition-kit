import { createFileRoute } from "@tanstack/react-router";

import { handleProRegistry } from "@/src/server/pro";

export const Route = createFileRoute("/r/motion/$name")({
  server: {
    handlers: {
      GET: ({ params, request }) =>
        handleProRegistry(request, `motion/${params.name}`),
    },
  },
});
