/** Where the gallery stills and clips live. Point this at a CDN to move them. */
const PREVIEW_BASE = "/images/previews";

/** Motion items too big for a gallery card, recorded with `pnpm previews:record <slug>`. */
const RECORDED = new Set([
  "accordion",
  "archive-flight",
  "attachments",
  "cloth-trail",
  "courier-route",
  "customer-stories",
  "depth-field",
  "domino-run",
  "light-table",
  "logo-stamps",
  "map-fold",
  "morphing-popover",
  "nightfall",
  "notification-center",
  "page-fold",
  "parallax-carousel",
  "patch-bay",
  "peel-pricing",
  "prompt-composer",
  "prompt-input",
  "rip-open",
  "slipstream",
  "snowed-in",
  "spec-scan",
  "traffic-globe",
  "warp-grid",
  "work-spiral",
]);

export const hasPreview = (name: string) =>
  name.startsWith("motion/") && RECORDED.has(name.slice("motion/".length));

export const previewUrl = (
  name: string,
  theme: "light" | "dark",
  type: "webp" | "mp4"
) => `${PREVIEW_BASE}/${name.split("/").at(-1)}-${theme}.${type}`;
