import { isMarkdownPreferred, rewritePath } from "fumadocs-core/negotiation";

import { LINK } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { docsContentRoute, homeContentRoute } from "@/lib/docs";

const { rewrite: rewriteDocs } = rewritePath(
  `${ROUTES.DOCS}{/*path}`,
  `${docsContentRoute}{/*path}/content.md`
);
const { rewrite: rewriteSuffix } = rewritePath(
  `${ROUTES.DOCS}{/*path}.md`,
  `${docsContentRoute}{/*path}/content.md`
);

export const homepageLinkHeader = [
  `<${ROUTES.API_CATALOG}>; rel="api-catalog"`,
  `<${ROUTES.OPENAPI}>; rel="service-desc"`,
  `<${ROUTES.DOCS}>; rel="service-doc"`,
  `<${LINK.SHADCN_MCP_DOCS}>; rel="service-doc"; title="shadcn MCP server"`,
  `<${ROUTES.AGENT_SKILLS_INDEX}>; rel="describedby"`,
].join(", ");

export const routeRequest = (request: Request): Request | Response => {
  const url = new URL(request.url);

  if (
    url.pathname === `${ROUTES.DOCS}.mdx` ||
    (url.pathname.startsWith(`${ROUTES.DOCS}/`) &&
      url.pathname.endsWith(".mdx"))
  ) {
    return new Response(null, {
      headers: { Location: `${url.pathname.slice(0, -1)}${url.search}` },
      status: 308,
    });
  }

  let destination: string | undefined;
  if (
    url.pathname === ROUTES.HOME &&
    (request.method === "GET" || request.method === "HEAD") &&
    isMarkdownPreferred(request)
  ) {
    destination = homeContentRoute;
  } else {
    destination = rewriteSuffix(url.pathname) || undefined;
    if (!destination && isMarkdownPreferred(request)) {
      destination = rewriteDocs(url.pathname) || undefined;
    }
  }

  if (!destination) {
    return request;
  }

  url.pathname = destination;
  return new Request(url, request);
};
