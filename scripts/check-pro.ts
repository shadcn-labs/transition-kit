import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { PAID_TEMPLATES } from "../registry/paid-templates.ts";
import { PRO_CATALOG } from "../registry/pro-catalog.ts";

const productionBuild =
  process.env.WORKERS_CI === "1" && process.env.WORKERS_CI_BRANCH === "main";

if (process.argv.includes("--production-only") && !productionBuild) {
  process.exit(0);
}

const indexFile = path.join(
  import.meta.dirname,
  "../registry/pro/__index__.tsx"
);
const index = existsSync(indexFile) ? readFileSync(indexFile, "utf-8") : "";
const previews = [...PRO_CATALOG, ...PAID_TEMPLATES];
const missing = previews.filter(
  ({ name }) => !index.includes(`${JSON.stringify(name)}: lazy(`)
);

if (missing.length > 0) {
  console.error(
    `[check-pro] No live preview for: ${missing.map(({ title }) => title).join(", ")}.\n` +
      "Check that TRANSITION_KIT_PRO_GITHUB_TOKEN is set for the build and valid, and that these items are on the Pro repo's main branch."
  );
  process.exit(1);
}

console.log(`[check-pro] ${previews.length} paid previews ready`);
