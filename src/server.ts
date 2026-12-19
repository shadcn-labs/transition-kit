import {
  createStartHandler,
  defaultStreamHandler,
} from "@tanstack/react-start/server";
import { createServerEntry } from "@tanstack/react-start/server-entry";

import { ROUTES } from "@/constants/routes";
import { FALLBACK_SITE_ORIGIN } from "@/constants/site";
import { legacyRedirectTarget } from "@/src/server/legacy-redirects";
import { homepageLinkHeader, routeRequest } from "@/src/server/request-routing";

const handle = createStartHandler(defaultStreamHandler);

const SITE_HOST = new URL(FALLBACK_SITE_ORIGIN).hostname;

/** Decode like the router decodes the docs splat, keeping malformed escapes. */
const decodeSegment = (segment: string) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};
const LEGACY_PREFIXES = [`${ROUTES.DOCS}/`, "/transition/", "/templates/"];

/**
 * 301s for `http://` on the production host and for old docs URLs (see
 * `legacy-redirects.ts`), in one hop so Google never follows a chain.
 */
const redirectLegacyRequest = async (
  request: Request
): Promise<Response | undefined> => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return undefined;
  }

  const url = new URL(request.url);
  let target: string | undefined;
  if (LEGACY_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    const { source } = await import("@/lib/source");
    target = legacyRedirectTarget(url.pathname, (path) =>
      Boolean(
        source.getPage(
          path
            .slice(ROUTES.DOCS.length)
            .split("/")
            .filter(Boolean)
            .map(decodeSegment)
        )
      )
    );
  }

  const insecure = url.protocol === "http:" && url.hostname === SITE_HOST;
  if (!target && !insecure) {
    return undefined;
  }

  // `target` is always a site path. Without one, keep the request URL as is so
  // a path like `//example.org` can't change the host.
  const location = target ? new URL(target, url) : new URL(url);
  location.search = url.search;
  if (insecure) {
    location.protocol = "https:";
  }

  return new Response(null, {
    headers: { Location: location.toString() },
    status: 301,
  });
};

export default createServerEntry({
  async fetch(request, options) {
    const legacy = await redirectLegacyRequest(request);
    if (legacy) {
      return legacy;
    }

    const routed = routeRequest(request);
    if (routed instanceof Response) {
      return routed;
    }

    const response = await handle(routed, options);
    if (new URL(request.url).pathname !== ROUTES.HOME) {
      return response;
    }

    const headers = new Headers(response.headers);
    headers.set("Link", homepageLinkHeader);
    return new Response(response.body, {
      headers,
      status: response.status,
      statusText: response.statusText,
    });
  },
});
