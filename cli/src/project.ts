import { existsSync, readFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";

import { CliError } from "./log.js";

export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

interface ComponentsJson {
  tailwind?: { css?: string };
  aliases?: { components?: string; ui?: string; utils?: string };
}

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

export interface Project {
  root: string;
  aliasPrefix: string;
  aliasFound: boolean;
  baseDir: string;
  utilsImport: string;
  uiImport: string;
  cssFile?: string;
  packageManager: PackageManager;
  installed: Set<string>;
  reactVersion?: string;
  toPath: (importPath: string) => string;
  rewriteImports: (content: string) => string;
  display: (file: string) => string;
}

const CSS_CANDIDATES = [
  "app/globals.css",
  "src/app/globals.css",
  "styles/globals.css",
  "src/styles/globals.css",
  "app/global.css",
  "src/app/global.css",
  "src/index.css",
  "src/styles.css",
  "src/styles/app.css",
  "app/app.css",
  "app/styles/app.css",
  "src/global.css",
  "src/globals.css",
];

const TSCONFIGS = ["tsconfig.json", "tsconfig.app.json", "jsconfig.json"];

const stripTrailingCommas = (json: string) => {
  let output = "";
  let inString = false;
  for (let index = 0; index < json.length; index += 1) {
    const char = json[index];
    if (inString) {
      output += char;
      if (char === "\\") {
        output += json[index + 1] ?? "";
        index += 1;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
    } else if (char === "," && /^\s*[}\]]/.test(json.slice(index + 1))) {
      continue;
    }
    output += char;
  }
  return output;
};

export const readJsonc = <T>(file: string): T | undefined => {
  if (!existsSync(file)) {
    return undefined;
  }
  const text = readFileSync(file, "utf-8");
  let output = "";
  let inString = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (inString) {
      output += char;
      if (char === "\\") {
        output += next ?? "";
        index += 1;
      } else if (char === '"') {
        inString = false;
      }
    } else if (char === '"') {
      inString = true;
      output += char;
    } else if (char === "/" && next === "/") {
      while (index < text.length && text[index] !== "\n") {
        index += 1;
      }
      output += "\n";
    } else if (char === "/" && next === "*") {
      index = text.indexOf("*/", index + 2) + 1;
      if (index === 0) {
        break;
      }
    } else {
      output += char;
    }
  }
  try {
    return JSON.parse(stripTrailingCommas(output)) as T;
  } catch {
    throw new CliError(`Couldn't parse ${file}.`);
  }
};

const findRoot = (cwd: string) => {
  let directory = resolve(cwd);
  for (;;) {
    if (existsSync(join(directory, "package.json"))) {
      return directory;
    }
    const parent = dirname(directory);
    if (parent === directory) {
      throw new CliError(
        `No package.json in ${cwd} or above it. Run this inside a React project.`
      );
    }
    directory = parent;
  }
};

interface TsConfig {
  extends?: string | string[];
  compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> };
}

const findAlias = (root: string) => {
  for (const name of TSCONFIGS) {
    const visited = new Set<string>();
    let file: string | undefined = join(root, name);
    while (file && !visited.has(file)) {
      visited.add(file);
      const config: TsConfig | undefined = readJsonc<TsConfig>(file);
      if (!config) {
        break;
      }
      const paths = config.compilerOptions?.paths;
      if (paths) {
        const keys = Object.keys(paths).filter(
          (key) => key.endsWith("/*") && paths[key]?.[0]?.endsWith("/*")
        );
        const key =
          keys.find((candidate) => candidate === "@/*") ??
          keys.find((candidate) => candidate === "~/*") ??
          keys[0];
        if (key) {
          const configDir = dirname(file);
          const baseUrl = config.compilerOptions?.baseUrl ?? ".";
          const all = new Map(
            keys.map((candidate) => [
              candidate.slice(0, -2),
              resolve(
                configDir,
                baseUrl,
                paths[candidate]?.[0]?.slice(0, -2) ?? "."
              ),
            ])
          );
          const prefix = key.slice(0, -2);
          return { all, baseDir: all.get(prefix) ?? configDir, prefix };
        }
      }
      const parent: string | undefined = Array.isArray(config.extends)
        ? config.extends[0]
        : config.extends;
      file =
        parent?.startsWith(".") === true
          ? resolve(
              dirname(file),
              parent.endsWith(".json") ? parent : `${parent}.json`
            )
          : undefined;
    }
  }
};

const findUp = (start: string, names: string[]) => {
  let directory = start;
  for (;;) {
    for (const name of names) {
      if (existsSync(join(directory, name))) {
        return name;
      }
    }
    const parent = dirname(directory);
    if (parent === directory) {
      return;
    }
    directory = parent;
  }
};

const detectPackageManager = (root: string): PackageManager => {
  const lockfile = findUp(root, [
    "pnpm-lock.yaml",
    "bun.lock",
    "bun.lockb",
    "yarn.lock",
    "package-lock.json",
  ]);
  if (lockfile?.startsWith("pnpm")) {
    return "pnpm";
  }
  if (lockfile?.startsWith("bun")) {
    return "bun";
  }
  if (lockfile === "yarn.lock") {
    return "yarn";
  }
  if (lockfile) {
    return "npm";
  }
  const agent = process.env.npm_config_user_agent ?? "";
  for (const manager of ["pnpm", "bun", "yarn"] as const) {
    if (agent.startsWith(manager)) {
      return manager;
    }
  }
  return "npm";
};

const IMPORT_PATTERN =
  /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])([^"'\n]+)\2/g;

const createImportRewriter = (
  aliasPrefix: string,
  utilsImport: string,
  uiImport: string
) => {
  const mapSpecifier = (specifier: string) => {
    if (specifier === "cn" || specifier === "@/lib/utils") {
      return utilsImport;
    }
    if (specifier.startsWith("@/components/ui/")) {
      return `${uiImport}/${specifier.slice("@/components/ui/".length)}`;
    }
    if (specifier.startsWith("@/") && aliasPrefix !== "@") {
      return `${aliasPrefix}/${specifier.slice(2)}`;
    }
    return specifier;
  };
  return (content: string) =>
    content.replaceAll(
      IMPORT_PATTERN,
      (_match, lead: string, quote: string, specifier: string) =>
        `${lead}${quote}${mapSpecifier(specifier)}${quote}`
    );
};

const findStylesheet = (
  root: string,
  cwd: string,
  components: ComponentsJson | undefined,
  cssOverride: string | undefined
) => {
  if (cssOverride) {
    return resolve(cwd, cssOverride);
  }
  if (components?.tailwind?.css) {
    return join(root, components.tailwind.css);
  }
  const found = CSS_CANDIDATES.find((candidate) =>
    existsSync(join(root, candidate))
  );
  return found ? join(root, found) : undefined;
};

const readPackages = (root: string) => {
  const packageJson = readJsonc<PackageJson>(join(root, "package.json")) ?? {};
  return {
    installed: new Set([
      ...Object.keys(packageJson.dependencies ?? {}),
      ...Object.keys(packageJson.devDependencies ?? {}),
      ...Object.keys(packageJson.peerDependencies ?? {}),
    ]),
    reactVersion:
      packageJson.dependencies?.react ?? packageJson.devDependencies?.react,
  };
};

export const loadProject = (cwd: string, cssOverride?: string): Project => {
  const root = findRoot(cwd);
  const components = readJsonc<ComponentsJson>(join(root, "components.json"));
  const alias = findAlias(root);
  const aliasPrefix = alias?.prefix ?? "@";
  const fallbackBase = existsSync(join(root, "src")) ? join(root, "src") : root;
  const baseDir = alias?.baseDir ?? fallbackBase;
  const componentsImport =
    components?.aliases?.components ?? `${aliasPrefix}/components`;
  const utilsImport = components?.aliases?.utils ?? `${aliasPrefix}/lib/utils`;
  const uiImport = components?.aliases?.ui ?? `${componentsImport}/ui`;

  const aliases = alias?.all ?? new Map([[aliasPrefix, baseDir]]);
  const toPath = (importPath: string) => {
    let match: string | undefined;
    for (const prefix of aliases.keys()) {
      const fits = importPath === prefix || importPath.startsWith(`${prefix}/`);
      if (fits && prefix.length > (match?.length ?? -1)) {
        match = prefix;
      }
    }
    if (match !== undefined) {
      return join(
        aliases.get(match) ?? baseDir,
        importPath.slice(match.length + 1)
      );
    }
    return join(root, importPath);
  };

  return {
    ...readPackages(root),
    aliasFound: alias !== undefined,
    aliasPrefix,
    baseDir,
    cssFile: findStylesheet(root, cwd, components, cssOverride),
    display: (file) => relative(root, file).split(sep).join(posix.sep),
    packageManager: detectPackageManager(root),
    rewriteImports: createImportRewriter(aliasPrefix, utilsImport, uiImport),
    root,
    toPath,
    uiImport,
    utilsImport,
  };
};

export const supportsViewTransition = (range: string | undefined) => {
  if (!range) {
    return;
  }
  if (/canary|experimental|latest|next/.test(range)) {
    return true;
  }
  const match = range.match(/(\d+)\.(\d+)/) ?? range.match(/(\d+)/);
  if (!match) {
    return;
  }
  const major = Number(match[1]);
  const minor = Number(match[2] ?? 0);
  return major > 19 || (major === 19 && minor >= 3);
};
