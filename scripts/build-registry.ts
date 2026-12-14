/**
 * Generates registry.json from registry/items.ts; `shadcn build` then turns it
 * into public/r/<name>.json.
 *
 * - Cores and components ship their .ts/.tsx to components/transitions/
 *   (Motion components to components/motion/). Their
 *   `@/registry/<group>/<file>` imports are rewritten to the install target in
 *   copies under .registry-build/, which is what `shadcn build` reads.
 * - CSS lives in real .css files and is converted to the shadcn `css` object,
 *   which the CLI merges into the user's global stylesheet.
 * - Styles and components depend on their group's core (unless the item opts
 *   out with `omitGroupCore`, e.g. the theme toggles, which live in `ui` but
 *   are built on the `theme` core), and on every other item they import, through absolute URLs, so `shadcn add` pulls them in
 *   from any registry setup. `@/components/ui/<name>` imports depend on the
 *   shadcn primitive `<name>`.
 * - Fails first, writing nothing, if a components index (`SECTIONS` in
 *   components/component-catalog.tsx for `ui`, components/motion-catalog.tsx
 *   for `motion`) doesn't list every component of its group exactly once.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { parse } from "postcss";
import type { ChildNode, Container } from "postcss";
import type { Registry, RegistryItem } from "shadcn/schema";
import ts from "typescript";

import { FALLBACK_SITE_ORIGIN } from "../constants/site.ts";
import { items } from "../registry/items.ts";
import type { ItemGroup, ItemSource } from "../registry/items.ts";

const root = path.resolve(import.meta.dirname, "..");
const BUILD_DIR = ".registry-build";
const OUTPUT_DIR = "public/r";
const TARGET_DIRS: Record<ItemGroup, string> = {
  motion: "components/motion",
  page: "components/transitions",
  theme: "components/transitions",
  ui: "components/transitions",
};
/** Provided by the user's React 19.3 app, never installed by the CLI. */
const PEER_PACKAGES: Record<string, true> = { react: true, "react-dom": true };

interface CssObject {
  [key: string]: string | CssObject;
}

const readSource = (file: string) => {
  const absolute = path.join(root, file);
  if (!existsSync(absolute)) {
    throw new Error(`build-registry: missing file ${file}`);
  }
  // LF on every OS, so a build on Windows ships the same files as one on Linux.
  return readFileSync(absolute, "utf-8").replaceAll("\r\n", "\n");
};

/** Collapses the newlines and indentation postcss keeps in selectors, params and values. */
const oneLine = (value: string) => value.replaceAll(/\s*\n\s*/g, " ").trim();

const toCssObject = (
  container: Container<ChildNode>,
  file: string
): CssObject => {
  const result: CssObject = {};
  // Repeated selectors/at-rules merge like the cascade: later declarations win.
  const merge = (target: CssObject, key: string, value: CssObject) => {
    const existing = target[key];
    if (typeof existing !== "object") {
      target[key] = value;
      return;
    }
    for (const [innerKey, innerValue] of Object.entries(value)) {
      if (typeof innerValue === "object") {
        merge(existing, innerKey, innerValue);
      } else {
        existing[innerKey] = innerValue;
      }
    }
  };
  container.each((node) => {
    if (node.type === "decl") {
      if (node.prop in result) {
        console.warn(
          `build-registry: ${file}: duplicate "${node.prop}" in one rule; the css object keeps the last value`
        );
      }
      const value = oneLine(node.value);
      result[node.prop] = node.important ? `${value} !important` : value;
    } else if (node.type === "rule") {
      merge(result, oneLine(node.selector), toCssObject(node, file));
    } else if (node.type === "atrule") {
      const key = node.params
        ? `@${node.name} ${oneLine(node.params)}`
        : `@${node.name}`;
      merge(result, key, node.nodes ? toCssObject(node, file) : {});
    }
  });
  return result;
};

/** Every shipped source file → the item shipping it and its install target, e.g. registry/theme/x.tsx → components/transitions/x.tsx, registry/motion/x.tsx → components/motion/x.tsx. */
const shipped = new Map<string, { item: ItemSource; target: string }>(
  items.flatMap((item) =>
    item.files.map((file): [string, { item: ItemSource; target: string }] => [
      file,
      { item, target: `${TARGET_DIRS[item.group]}/${path.basename(file)}` },
    ])
  )
);

const itemUrl = (item: ItemSource) =>
  `${FALLBACK_SITE_ORIGIN}/r/${item.name}.json`;

const resolveImport = (specifier: string, from: string) => {
  const source = specifier.slice("@/".length);
  for (const candidate of [source, `${source}.ts`, `${source}.tsx`]) {
    const entry = shipped.get(candidate);
    if (entry) {
      return entry;
    }
  }
  throw new Error(
    `build-registry: ${from} imports ${specifier}, which no registry item ships`
  );
};

const IMPORT_SPECIFIER = /(\bfrom\s*|\bimport\s*\(?\s*)(["'])([^"']+)\2/g;

/** shadcn/ui primitives, installed from shadcn's registry by name (`button`). */
const SHADCN_UI_IMPORT = "@/components/ui/";

/** Bare package imports (minus React) become the item's npm dependencies. */
const packageName = (specifier: string) => {
  if (specifier.startsWith(".") || specifier.startsWith("@/")) {
    return;
  }
  const parts = specifier.split("/");
  const name = specifier.startsWith("@")
    ? parts.slice(0, 2).join("/")
    : parts[0];
  return PEER_PACKAGES[name] ? undefined : name;
};

interface ItemDependencies {
  /** npm packages. */
  packages: Set<string>;
  /** shadcn primitive names and transition-kit item URLs. */
  registry: Set<string>;
}

/**
 * Copies `file` into BUILD_DIR with `@/registry/...` imports pointing at their
 * install targets, collecting what the imports need installed alongside.
 */
const buildFile = (
  owner: ItemSource,
  file: string,
  dependencies: ItemDependencies
) => {
  const content = readSource(file).replace(
    IMPORT_SPECIFIER,
    (match, prefix: string, quote: string, specifier: string) => {
      const name = packageName(specifier);
      if (name) {
        dependencies.packages.add(name);
      }
      if (specifier.startsWith(SHADCN_UI_IMPORT)) {
        dependencies.registry.add(specifier.slice(SHADCN_UI_IMPORT.length));
      }
      if (!specifier.startsWith("@/registry/")) {
        return match;
      }
      const { item, target } = resolveImport(specifier, file);
      if (item !== owner) {
        dependencies.registry.add(itemUrl(item));
      }
      return `${prefix}${quote}@/${target.replace(/\.tsx?$/, "")}${quote}`;
    }
  );
  const built = path.join(BUILD_DIR, file);
  mkdirSync(path.dirname(path.join(root, built)), { recursive: true });
  writeFileSync(path.join(root, built), content);
  return {
    path: built.replaceAll(path.sep, "/"),
    target:
      shipped.get(file)?.target ??
      `${TARGET_DIRS[owner.group]}/${path.basename(file)}`,
    type: "registry:component" as const,
  };
};

/** Groups without a core (Motion) ship self-contained components. */
const coreOf = (group: ItemGroup) =>
  items.find((item) => item.group === group && item.kind === "core");

const toRegistryItem = (item: ItemSource): RegistryItem => {
  // Every style and component needs a core: its group's core by default, or —
  // for components built on another group's core — the core they import, which
  // `buildFile` adds from their `@/registry/...` imports.
  const core = coreOf(item.group);
  const dependencies: ItemDependencies = {
    packages: new Set(),
    registry: new Set(
      item.kind === "core" || item.omitGroupCore || !core ? [] : [itemUrl(core)]
    ),
  };
  const files = item.files.map((file) => buildFile(item, file, dependencies));
  // oxlint-disable-next-line sort-keys -- keep shadcn's documented field order
  return {
    name: item.name,
    // Styles ship only `css`: registry:item merges it without the base-style
    // overwrite prompt that registry:style triggers.
    type: item.kind === "style" ? "registry:item" : "registry:component",
    title: item.title,
    description: item.description,
    ...(dependencies.packages.size > 0 && {
      dependencies: [...dependencies.packages].toSorted(),
    }),
    ...(dependencies.registry.size > 0 && {
      registryDependencies: [...dependencies.registry],
    }),
    ...(files.length > 0 && { files }),
    ...(item.css && {
      css: toCssObject(
        parse(
          (Array.isArray(item.css) ? item.css : [item.css])
            .map((file) => readSource(file))
            .join("\n")
        ),
        Array.isArray(item.css) ? item.css.join(" + ") : item.css
      ),
    }),
    categories: [item.group],
  };
};

const CATALOGS: { file: string; group: ItemGroup }[] = [
  { file: "components/component-catalog.tsx", group: "ui" },
  { file: "components/motion-catalog.tsx", group: "motion" },
];

/** Strips the parentheses, `as` and `satisfies` that leave a value unchanged at runtime. */
const unwrap = (node: ts.Expression): ts.Expression =>
  ts.isParenthesizedExpression(node) ||
  ts.isAsExpression(node) ||
  ts.isSatisfiesExpression(node)
    ? unwrap(node.expression)
    : node;

/**
 * `name` of every entry in `SECTIONS`, the components index in `file`.
 * Parsed with the TypeScript compiler, so only real string literals count;
 * comments and other strings are ignored. Anything the check can't read
 * statically, such as a spread or computed key that could set an entry's
 * `name`, fails the build instead of being skipped.
 */
const catalogNames = (file: string): string[] => {
  const source = ts.createSourceFile(
    file,
    readSource(file),
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.TSX
  );
  const fail = (reason: string, node?: ts.Node) => {
    const at = node
      ? `line ${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}: `
      : "";
    return new Error(`build-registry: ${file}: ${at}${reason}`);
  };

  const entryName = (element: ts.Expression) => {
    const entry = unwrap(element);
    if (!ts.isObjectLiteralExpression(entry)) {
      throw fail("expected an entry with a string `name`", element);
    }
    const names = entry.properties.filter((property) => {
      if (ts.isSpreadAssignment(property)) {
        throw fail(
          "spread in an entry, which could override its `name`",
          property
        );
      }
      if (ts.isComputedPropertyName(property.name)) {
        throw fail("computed key in an entry, which could be `name`", property);
      }
      return (
        (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
        property.name.text === "name"
      );
    });
    if (names.length > 1) {
      throw fail("entry sets `name` more than once", names[1]);
    }
    const [property] = names;
    const name =
      property && ts.isPropertyAssignment(property)
        ? unwrap(property.initializer)
        : undefined;
    if (!name || !ts.isStringLiteralLike(name)) {
      throw fail("expected an entry with a string `name`", property ?? entry);
    }
    return name.text;
  };

  const initializer = source.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => statement.declarationList.declarations)
    .find(
      (declaration) =>
        ts.isIdentifier(declaration.name) &&
        declaration.name.text === "SECTIONS"
    )?.initializer;
  const sections = initializer && unwrap(initializer);
  if (!sections || !ts.isObjectLiteralExpression(sections)) {
    throw fail("expected `const SECTIONS = { ... }`");
  }

  return sections.properties.flatMap((section) => {
    const entries = ts.isPropertyAssignment(section)
      ? unwrap(section.initializer)
      : undefined;
    if (!entries || !ts.isArrayLiteralExpression(entries)) {
      throw fail("expected every SECTIONS value to be an array literal");
    }
    return entries.elements.map(entryName);
  });
};

const quoted = (names: Iterable<string>) =>
  [...names].map((name) => `"${name}"`).join(", ");

/**
 * Fails the build, before any output is touched, when a components index
 * drifts from the registry: a component of its group missing from SECTIONS,
 * listed twice, or listed but not a component of that group in
 * registry/items.ts.
 */
const assertCatalogMatchesRegistry = ({
  file,
  group,
}: {
  file: string;
  group: ItemGroup;
}) => {
  const listed = catalogNames(file);
  const components = new Set(
    items
      .filter((item) => item.group === group && item.kind === "component")
      .map((item) => item.name)
  );

  const problems: string[] = [];
  const missing = [...components].filter((name) => !listed.includes(name));
  if (missing.length > 0) {
    problems.push(`missing from SECTIONS: ${quoted(missing)}`);
  }
  const duplicates = new Set(
    listed.filter((name, index) => listed.indexOf(name) !== index)
  );
  if (duplicates.size > 0) {
    problems.push(`listed more than once in SECTIONS: ${quoted(duplicates)}`);
  }
  const unknown = new Set(listed.filter((name) => !components.has(name)));
  if (unknown.size > 0) {
    problems.push(
      `in SECTIONS but not a ${group} component in registry/items.ts: ${quoted(unknown)}`
    );
  }

  if (problems.length > 0) {
    throw new Error(
      `build-registry: the components index (${file}) is out of sync with registry/items.ts:\n  - ${problems.join("\n  - ")}`
    );
  }
};

for (const catalog of CATALOGS) {
  assertCatalogMatchesRegistry(catalog);
}

rmSync(path.join(root, BUILD_DIR), { force: true, recursive: true });
const registry: Registry & { $schema: string } = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  homepage: FALLBACK_SITE_ORIGIN,
  items: items.map(toRegistryItem),
  name: "transition-kit",
};

// `shadcn build` writes public/r/<name>.json but only creates the output dir
// itself; create (and clear) it plus the group dirs, so renamed items leave
// no stale files behind.
rmSync(path.join(root, OUTPUT_DIR), { force: true, recursive: true });
mkdirSync(path.join(root, OUTPUT_DIR), { recursive: true });
for (const group of new Set(items.map((item) => item.group))) {
  const dir = path.join(root, OUTPUT_DIR, group);
  mkdirSync(dir, { recursive: true });
}

writeFileSync(
  path.join(root, "registry.json"),
  `${JSON.stringify(registry, null, 2)}\n`
);
console.log(
  `registry.json: ${registry.items.length} items for ${FALLBACK_SITE_ORIGIN}`
);
