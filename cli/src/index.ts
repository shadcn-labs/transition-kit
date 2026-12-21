#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parseArgs } from "node:util";

import { mergeCss } from "./css.js";
import type { CssResult } from "./css.js";
import { installCommand, runInstall } from "./install.js";
import { CliError, bold, cyan, dim, green, log, yellow } from "./log.js";
import { loadProject, supportsViewTransition } from "./project.js";
import type { Project } from "./project.js";
import { DEFAULT_REGISTRY, createRegistry } from "./registry.js";
import type { RegistryFile, ResolvedItem } from "./registry.js";

const VERSION = (
  JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf-8")
  ) as { version: string }
).version;

const HELP = `${bold("transition-kit")} ${dim(`v${VERSION}`)}

Add transition-kit components and transitions to a React project.

${bold("Usage")}
  transition-kit add <items...>   Copy items into the project and install their packages
  transition-kit list             List every item in the registry
  transition-kit init             Check the project and add the cn() helper

${bold("Examples")}
  npx @transition-kit/cli add select
  npx @transition-kit/cli add theme-transition theme/circle-reveal
  npx @transition-kit/cli add page-transition page/blur

${bold("Options")}
  --cwd <path>        Project directory (default: current directory)
  --css <path>        Stylesheet that receives transition CSS (default: detected)
  --overwrite         Replace files and CSS that differ from the registry
  --dry-run           Show what would change without writing or installing
  --no-install        Write files but skip installing packages
  --registry <url>    Registry base URL (default: ${DEFAULT_REGISTRY})
  -h, --help          Show this help
  -v, --version       Show the version

Pro components read your key from ${bold("TRANSITION_KIT_API_KEY")} (environment, .env.local or .env).`;

const UTILS_SOURCE = `import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
`;

const SCRIPT_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs"];

interface Options {
  cwd: string;
  css?: string;
  overwrite: boolean;
  dryRun: boolean;
  install: boolean;
  registry?: string;
}

const packageName = (dependency: string) => {
  const at = dependency.indexOf("@", 1);
  return at === -1 ? dependency : dependency.slice(0, at);
};

const findUtils = (project: Project) => {
  const base = project.toPath(project.utilsImport);
  const candidates = [
    ...SCRIPT_EXTENSIONS.map((extension) => `${base}${extension}`),
    ...SCRIPT_EXTENSIONS.map((extension) => join(base, `index${extension}`)),
  ];
  return {
    existing: candidates.find((candidate) => existsSync(candidate)),
    target: `${base}${existsSync(join(project.root, "tsconfig.json")) || !existsSync(join(project.root, "jsconfig.json")) ? ".ts" : ".js"}`,
  };
};

const fileTarget = (
  project: Project,
  item: ResolvedItem,
  file: RegistryFile
) => {
  if (item.source === "shadcn") {
    if (file.type === "registry:ui") {
      return join(project.toPath(project.uiImport), basename(file.path));
    }
    return join(project.baseDir, file.path.replace(/^registry\/[^/]+\//, ""));
  }
  return join(project.baseDir, file.target ?? file.path);
};

type FileResult = "created" | "updated" | "unchanged" | "skipped" | "kept";

interface Write {
  path: string;
  content: string;
}

interface Plan {
  writes: Write[];
  files: { path: string; result: FileResult }[];
  css: { name: string; result: CssResult }[];
  dependencies: Set<string>;
  devDependencies: Set<string>;
}

const FILE_LABELS: Record<FileResult, string> = {
  created: green("created"),
  kept: dim("kept (already there)"),
  skipped: yellow("skipped (differs, use --overwrite)"),
  unchanged: dim("unchanged"),
  updated: green("updated"),
};

const CSS_LABELS: Record<CssResult, string> = {
  added: green("added"),
  skipped: yellow("skipped (differs, use --overwrite)"),
  unchanged: dim("already there"),
  updated: green("updated"),
};

const fileResult = (
  item: ResolvedItem,
  path: string,
  content: string,
  overwrite: boolean
): FileResult => {
  if (!existsSync(path)) {
    return "created";
  }
  if (item.source === "shadcn") {
    return "kept";
  }
  if (readFileSync(path, "utf-8") === content) {
    return "unchanged";
  }
  return overwrite ? "updated" : "skipped";
};

const planFiles = (
  project: Project,
  items: ResolvedItem[],
  options: Options,
  plan: Plan
) => {
  let needsUtils = false;
  for (const item of items) {
    for (const dependency of item.dependencies ?? []) {
      if (dependency !== "cn") {
        plan.dependencies.add(dependency);
      }
    }
    for (const dependency of item.devDependencies ?? []) {
      plan.devDependencies.add(dependency);
    }
    for (const file of item.files ?? []) {
      if (file.content === undefined) {
        continue;
      }
      const path = fileTarget(project, item, file);
      const content = project.rewriteImports(file.content);
      needsUtils ||= content.includes(project.utilsImport);
      const result = fileResult(item, path, content, options.overwrite);
      plan.files.push({ path, result });
      if (result === "created" || result === "updated") {
        plan.writes.push({ content, path });
      }
    }
  }
  const utils = findUtils(project);
  if (needsUtils && !utils.existing) {
    plan.writes.push({ content: UTILS_SOURCE, path: utils.target });
    plan.files.push({ path: utils.target, result: "created" });
    plan.dependencies.add("clsx");
    plan.dependencies.add("tailwind-merge");
  }
};

const planCss = (
  project: Project,
  items: ResolvedItem[],
  options: Options,
  plan: Plan
) => {
  const cssItems = items.filter((item) => item.css);
  if (cssItems.length === 0) {
    return;
  }
  if (!project.cssFile) {
    log.warn(
      `No global stylesheet found, so the CSS for ${cssItems.map((item) => item.name).join(", ")} wasn't added. Rerun with --css <path>.`
    );
    return;
  }
  const before = existsSync(project.cssFile)
    ? readFileSync(project.cssFile, "utf-8")
    : "";
  let stylesheet = before;
  for (const item of cssItems) {
    const merged = mergeCss(
      stylesheet,
      item.name,
      item.css ?? {},
      options.overwrite
    );
    ({ stylesheet } = merged);
    plan.css.push({ name: item.name, result: merged.result });
  }
  if (stylesheet !== before) {
    plan.writes.push({ content: stylesheet, path: project.cssFile });
  }
};

const report = (project: Project, plan: Plan, dryRun: boolean) => {
  const prefix = dryRun ? dim("[dry run] ") : "";
  for (const { path, result } of plan.files) {
    log.info(`  ${prefix}${project.display(path)} ${FILE_LABELS[result]}`);
  }
  const stylesheet = project.display(project.cssFile ?? "");
  for (const { name, result } of plan.css) {
    log.info(
      `  ${prefix}${stylesheet} ${dim(`(${name} css)`)} ${CSS_LABELS[result]}`
    );
  }
};

const warnAboutProject = (project: Project, items: ResolvedItem[]) => {
  if (!project.aliasFound) {
    log.warn(
      `No path alias in tsconfig.json; the files import from "${project.aliasPrefix}/". Add "paths": { "@/*": ["./${project.display(project.baseDir) || "."}/*"] }.`
    );
  }
  const usesViewTransition = items.some(
    (item) =>
      item.source === "transition-kit" && !item.name.startsWith("motion/")
  );
  if (
    usesViewTransition &&
    supportsViewTransition(project.reactVersion) === false
  ) {
    log.warn(
      `Theme and page transitions need React 19.3 or newer (<ViewTransition>); this project has react ${project.reactVersion}.`
    );
  }
};

const installMissing = async (
  project: Project,
  packages: Iterable<string>,
  dev: boolean,
  options: Options
) => {
  const missing = [...packages].filter(
    (dependency) => !project.installed.has(packageName(dependency))
  );
  if (missing.length === 0) {
    return;
  }
  const command = installCommand(project.packageManager, missing, dev);
  if (options.dryRun || !options.install) {
    log.info(`  ${dim("would run")} ${command.join(" ")}`);
    return;
  }
  log.step(command.join(" "));
  await runInstall(project.root, project.packageManager, missing, dev);
};

const add = async (inputs: string[], options: Options) => {
  if (inputs.length === 0) {
    throw new CliError(
      'Name at least one item, for example "transition-kit add select". Run "transition-kit list" to see them all.'
    );
  }
  const project = loadProject(options.cwd, options.css);
  const registry = createRegistry(options.registry, project.root);

  log.step(`Resolving ${inputs.map((input) => cyan(input)).join(", ")}`);
  const items = await registry.resolveTree(inputs);

  const plan: Plan = {
    css: [],
    dependencies: new Set(),
    devDependencies: new Set(),
    files: [],
    writes: [],
  };
  planFiles(project, items, options, plan);
  planCss(project, items, options, plan);

  if (!options.dryRun) {
    for (const write of plan.writes) {
      mkdirSync(dirname(write.path), { recursive: true });
      writeFileSync(write.path, write.content);
    }
  }
  report(project, plan, options.dryRun);
  warnAboutProject(project, items);
  await installMissing(project, plan.dependencies, false, options);
  await installMissing(project, plan.devDependencies, true, options);

  if (!options.dryRun) {
    const added = items
      .filter((item) => item.source === "transition-kit")
      .map((item) => item.name);
    log.success(`Done: ${added.join(", ")}`);
  }
};

const GROUPS: { title: string; match: (name: string) => boolean }[] = [
  { match: (name) => name.startsWith("motion/"), title: "Components" },
  {
    match: (name) => name === "theme-transition" || name.startsWith("theme/"),
    title: "Theme transitions",
  },
  {
    match: (name) => name === "page-transition" || name.startsWith("page/"),
    title: "Page transitions",
  },
  { match: (name) => name.startsWith("theme-"), title: "Theme controls" },
];

const list = async (options: Options) => {
  const { items } = await createRegistry(options.registry).getIndex();
  const visible = items.filter((item) => item.name !== "ui-transition");
  const width = Math.max(...visible.map((item) => item.name.length)) + 2;
  const used = new Set<string>();
  for (const group of GROUPS) {
    const entries = visible.filter(
      (item) => !used.has(item.name) && group.match(item.name)
    );
    if (entries.length === 0) {
      continue;
    }
    log.info(`\n${bold(group.title)}`);
    for (const item of entries) {
      used.add(item.name);
      log.info(`  ${cyan(item.name.padEnd(width))}${dim(item.title ?? "")}`);
    }
  }
  const rest = visible.filter((item) => !used.has(item.name));
  if (rest.length > 0) {
    log.info(`\n${bold("Other")}`);
    for (const item of rest) {
      log.info(`  ${cyan(item.name.padEnd(width))}${dim(item.title ?? "")}`);
    }
  }
  log.info(`\n${dim("Install with")} npx @transition-kit/cli add <name>`);
};

const row = (label: string, value: string) =>
  log.info(`  ${dim(label.padEnd(16))}${value}`);

const init = async (options: Options) => {
  const project = loadProject(options.cwd, options.css);
  log.info(bold("Project"));
  row("root", project.root);
  row(
    "import alias",
    `${project.aliasPrefix}/* → ${project.display(project.baseDir) || "."}`
  );
  row(
    "stylesheet",
    project.cssFile
      ? project.display(project.cssFile)
      : yellow("not found (pass --css)")
  );
  row("package manager", project.packageManager);
  row("react", project.reactVersion ?? yellow("not installed"));

  if (!project.aliasFound) {
    log.warn(
      `No path alias in tsconfig.json. transition-kit files import from "@/"; add "paths": { "@/*": ["./*"] } (or "./src/*").`
    );
  }
  if (supportsViewTransition(project.reactVersion) === false) {
    log.warn(
      "Motion components work on React 19, but theme and page transitions need React 19.3 or newer."
    );
  }

  const utils = findUtils(project);
  const packages = ["clsx", "tailwind-merge"].filter(
    (name) => !project.installed.has(name)
  );
  if (utils.existing) {
    log.success(`cn() helper found at ${project.display(utils.existing)}`);
  } else if (options.dryRun) {
    log.info(
      `  ${dim("[dry run]")} would create ${project.display(utils.target)}`
    );
  } else {
    mkdirSync(dirname(utils.target), { recursive: true });
    writeFileSync(utils.target, UTILS_SOURCE);
    log.success(`Created ${project.display(utils.target)}`);
  }
  if (packages.length > 0 && !utils.existing) {
    const command = installCommand(project.packageManager, packages);
    if (options.dryRun || !options.install) {
      log.info(`  ${dim("would run")} ${command.join(" ")}`);
    } else {
      log.step(command.join(" "));
      await runInstall(project.root, project.packageManager, packages);
    }
  }
  log.info(`\n${dim("Next:")} npx @transition-kit/cli add select`);
};

const main = async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      css: { type: "string" },
      cwd: { type: "string" },
      "dry-run": { type: "boolean" },
      help: { short: "h", type: "boolean" },
      "no-install": { type: "boolean" },
      overwrite: { type: "boolean" },
      registry: { type: "string" },
      version: { short: "v", type: "boolean" },
    },
  });

  if (values.version) {
    log.info(VERSION);
    return;
  }
  const [command, ...rest] = positionals;
  if (values.help || !command || command === "help") {
    log.info(HELP);
    return;
  }

  const options: Options = {
    css: values.css,
    cwd: values.cwd ?? process.cwd(),
    dryRun: values["dry-run"] ?? false,
    install: !values["no-install"],
    overwrite: values.overwrite ?? false,
    registry: values.registry,
  };

  switch (command) {
    case "add": {
      await add(rest, options);
      break;
    }
    case "list":
    case "ls": {
      await list(options);
      break;
    }
    case "init": {
      await init(options);
      break;
    }
    default: {
      throw new CliError(
        `Unknown command "${command}". Run "transition-kit --help".`
      );
    }
  }
};

try {
  await main();
} catch (error) {
  if (error instanceof CliError) {
    log.error(error.message);
  } else if (
    error instanceof Error &&
    "code" in error &&
    String(error.code).startsWith("ERR_PARSE_ARGS")
  ) {
    log.error(`${error.message} Run "transition-kit --help".`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
}
