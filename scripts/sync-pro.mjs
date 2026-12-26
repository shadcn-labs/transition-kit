import { existsSync, readFileSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseEnv } from "node:util";

const REPO = "AbdullahMukadam/transition-kit-pro";
const root = path.join(import.meta.dirname, "..");
const proDir = path.join(root, "registry", "pro");
const indexFile = path.join(proDir, "__index__.tsx");
const catalogFile = path.join(root, "registry", "pro-catalog.ts");
const args = new Set(process.argv.slice(2));
const localArg = process.argv.find((arg) => arg.startsWith("--local="));
const localDir = localArg
  ? path.resolve(root, localArg.slice("--local=".length))
  : undefined;

const log = (message) => console.log(`[sync-pro] ${message}`);

const readToken = () => {
  if (process.env.TRANSITION_KIT_PRO_GITHUB_TOKEN) {
    return process.env.TRANSITION_KIT_PRO_GITHUB_TOKEN;
  }
  const vars = path.join(root, ".dev.vars");
  if (!existsSync(vars)) {
    return;
  }
  return parseEnv(readFileSync(vars, "utf-8")).TRANSITION_KIT_PRO_GITHUB_TOKEN;
};

const writeIndex = async (demos) => {
  const lines = [
    'import { lazy } from "react";',
    'import type { ComponentType, LazyExoticComponent } from "react";',
    "",
    "export const PRO_DEMOS: Partial<Record<string, LazyExoticComponent<ComponentType>>> = {",
    ...demos.map(
      ({ exportName, file, name }) =>
        `  ${JSON.stringify(name)}: lazy(() => import(${JSON.stringify(`./${file.replace(/\.tsx$/u, "")}`)}).then((module) => ({ default: module.${exportName} }))),`
    ),
    "};",
    "",
  ];
  await mkdir(proDir, { recursive: true });
  await writeFile(indexFile, lines.join("\n"));
};

const writeCatalog = async (items) => {
  const components = items.filter(
    (item) => !item.name.startsWith("templates/")
  );
  const entries = components.map((item) => ({
    description: item.description ?? "",
    name: item.name,
    title: item.title ?? item.name,
  }));
  await writeFile(
    catalogFile,
    `export interface ProCatalogItem {
  name: string;
  title: string;
  description: string;
}

export const PRO_CATALOG: ProCatalogItem[] = ${JSON.stringify(entries, null, 2)};

export const isProItem = (name: string) =>
  PRO_CATALOG.some((item) => item.name === name);
`
  );
};

const token = readToken();

if (args.has("--if-missing") && existsSync(indexFile)) {
  process.exit(0);
}

if (!token && !localDir) {
  if (!existsSync(indexFile)) {
    await writeIndex([]);
  }
  log("TRANSITION_KIT_PRO_GITHUB_TOKEN is not set; Pro previews stay locked.");
  process.exit(0);
}

const fetchFile = async (file) => {
  if (localDir) {
    const absolute = path.join(localDir, file);
    return existsSync(absolute) ? readFileSync(absolute, "utf-8") : null;
  }
  const response = await fetch(
    `https://api.github.com/repos/${REPO}/contents/${file.split("/").map(encodeURIComponent).join("/")}?ref=main`,
    {
      headers: {
        Accept: "application/vnd.github.raw+json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "transition-kit",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    }
  );
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`GitHub returned ${response.status} for ${file}`);
  }
  return response.text();
};

const isSafe = (file) =>
  file.startsWith("registry/") &&
  file.split("/").every((part) => part && part !== "." && part !== "..");

const download = async () => {
  const manifest = JSON.parse((await fetchFile("registry.json")) ?? "{}");
  const items = manifest.items ?? [];
  const proNames = new Set(items.map((item) => item.name));
  const toLocalImports = (source) =>
    source.replaceAll(
      /@\/registry\/(?<group>ui|motion|templates)\/(?<slug>[\w-]+)/gu,
      (match, group, slug) =>
        proNames.has(group === "ui" ? slug : `${group}/${slug}`)
          ? `@/registry/pro/${group}/${slug}`
          : match
    );
  const files = [];
  const demos = [];
  for (const item of items) {
    for (const file of [
      ...(item.files ?? []),
      ...(item.css ? [item.css] : []),
    ]) {
      if (!isSafe(file)) {
        throw new Error(`Unsafe path in registry.json: ${file}`);
      }
      files.push({
        content: toLocalImports((await fetchFile(file)) ?? ""),
        target: file.slice("registry/".length),
      });
    }
    const demoPath = `examples/${item.name}-demo.tsx`;
    const demo = await fetchFile(demoPath);
    if (demo) {
      files.push({ content: toLocalImports(demo), target: demoPath });
      const exportName = `${item.name
        .split("/")
        .at(-1)
        .split("-")
        .map((part) => part[0].toUpperCase() + part.slice(1))
        .join("")}Demo`;
      demos.push({ exportName, file: demoPath, name: item.name });
    }
  }
  return { demos, files, items };
};

let synced;
try {
  synced = await download();
} catch (error) {
  if (!existsSync(indexFile)) {
    await writeIndex([]);
  }
  log(
    `could not reach the Pro source (${error.cause?.code ?? error.message}); keeping the last synced copy.`
  );
  process.exit(0);
}

await rm(proDir, { force: true, recursive: true });
for (const { content, target } of synced.files) {
  const absolute = path.join(proDir, target);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, content);
}
await writeIndex(synced.demos);
if (args.has("--catalog")) {
  await writeCatalog(synced.items);
}
log(`synced ${synced.items.length} Pro items, ${synced.demos.length} demos`);
