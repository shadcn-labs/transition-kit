import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { CliError } from "./log.js";

export const DEFAULT_REGISTRY = "https://transition-kit.space/r";
export const SHADCN_REGISTRY = "https://ui.shadcn.com/r/styles/new-york-v4";
export const API_KEY_ENV = "TRANSITION_KIT_API_KEY";

export interface RegistryFile {
  path: string;
  content?: string;
  type: string;
  target?: string;
}

export interface CssObject {
  [key: string]: string | CssObject;
}

export interface RegistryItem {
  name: string;
  type: string;
  title?: string;
  description?: string;
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  files?: RegistryFile[];
  css?: CssObject;
  categories?: string[];
}

export interface ResolvedItem extends RegistryItem {
  url: string;
  source: "transition-kit" | "shadcn";
}

interface RegistryIndex {
  items: RegistryItem[];
}

const ENV_FILES = [".env.local", ".env"];

const parseEnvValue = (raw: string) => {
  const value = raw.trim();
  const [quote] = value;
  if (quote === '"' || quote === "'") {
    const end = value.indexOf(quote, 1);
    return end === -1 ? undefined : value.slice(1, end);
  }
  return value.replace(/\s+#.*$/, "").replace(/^#.*$/, "");
};

const readApiKey = (root?: string) => {
  const fromEnvironment = process.env[API_KEY_ENV];
  if (fromEnvironment || !root) {
    return fromEnvironment;
  }
  const pattern = new RegExp(
    `^[ \\t]*(?:export[ \\t]+)?${API_KEY_ENV}[ \\t]*=([^\\r\\n]*)$`,
    "m"
  );
  for (const name of ENV_FILES) {
    const file = join(root, name);
    if (existsSync(file)) {
      const raw = readFileSync(file, "utf-8").match(pattern)?.[1];
      const value = raw === undefined ? undefined : parseEnvValue(raw);
      if (value) {
        return value;
      }
    }
  }
};

const originOf = (url: string) => {
  try {
    return new URL(url).origin;
  } catch {
    throw new CliError(`--registry must be a full URL, got "${url}".`);
  }
};

const trimSlash = (url: string) => url.replace(/\/+$/, "");

export const createRegistry = (
  registryUrl = DEFAULT_REGISTRY,
  root?: string
) => {
  const base = trimSlash(registryUrl);
  const trusted = originOf(base) === originOf(DEFAULT_REGISTRY);
  const apiKey = trusted ? readApiKey(root) : undefined;
  const indexUrl = `${base}/registry.json`;
  const cache = new Map<string, Promise<unknown>>();
  let index: Promise<RegistryIndex> | undefined;

  const ownUrl = (url: string) =>
    url.startsWith(`${DEFAULT_REGISTRY}/`)
      ? `${base}/${url.slice(DEFAULT_REGISTRY.length + 1)}`
      : url;

  const load = async (url: string, label: string): Promise<unknown> => {
    const headers: Record<string, string> = { accept: "application/json" };
    if (apiKey && url.startsWith(`${base}/`) && url !== indexUrl) {
      headers.authorization = `Bearer ${apiKey}`;
    }
    let response: Response;
    try {
      response = await fetch(url, { headers });
    } catch (error) {
      throw new CliError(
        `Couldn't reach ${url}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new CliError(
        apiKey
          ? `${label} isn't a free item and your key wasn't accepted. Check ${API_KEY_ENV}, or run "transition-kit list" for the free items.`
          : `${label} isn't a free item. If it's a Pro component, add ${API_KEY_ENV} to your .env file; otherwise run "transition-kit list" to check the name.`
      );
    }
    if (response.status === 404) {
      throw new CliError(
        `${label} isn't in the registry. Run "transition-kit list" to see every item.`
      );
    }
    if (!response.ok) {
      throw new CliError(
        `${url} answered ${response.status} ${response.statusText}.`
      );
    }
    return response.json();
  };

  const fetchJson = <T>(url: string, label: string) => {
    let request = cache.get(url);
    if (!request) {
      request = load(url, label);
      cache.set(url, request);
    }
    return request as Promise<T>;
  };

  const getIndex = () => {
    index ??= fetchJson<RegistryIndex>(indexUrl, "The index");
    return index;
  };

  const resolveUrl = async (input: string) => {
    if (/^https?:\/\//.test(input)) {
      return ownUrl(input);
    }
    const name = input
      .replace(/^@transition-kit\//, "")
      .replace(/\.json$/, "")
      .replace(/^\/+/, "");
    const { items } = await getIndex();
    const known = new Set(items.map((item) => item.name));
    if (!known.has(name) && known.has(`motion/${name}`)) {
      return `${base}/motion/${name}.json`;
    }
    if (!known.has(name) && !name.includes("/")) {
      const match = items.find((item) => item.name.endsWith(`/${name}`));
      if (match) {
        return `${base}/${match.name}.json`;
      }
      return `${base}/motion/${name}.json`;
    }
    return `${base}/${name}.json`;
  };

  const dependencyUrl = (dependency: string) => {
    if (/^https?:\/\//.test(dependency)) {
      return ownUrl(dependency);
    }
    if (dependency.startsWith("@transition-kit/")) {
      return `${base}/${dependency.slice("@transition-kit/".length)}.json`;
    }
    return `${SHADCN_REGISTRY}/${dependency}.json`;
  };

  const resolveTree = async (inputs: string[]) => {
    const ordered: ResolvedItem[] = [];
    const seen = new Set<string>();

    const visit = async (url: string, label: string) => {
      if (seen.has(url)) {
        return;
      }
      seen.add(url);
      const item = await fetchJson<RegistryItem>(url, label);
      for (const dependency of item.registryDependencies ?? []) {
        await visit(dependencyUrl(dependency), dependency);
      }
      ordered.push({
        ...item,
        source: url.startsWith(SHADCN_REGISTRY) ? "shadcn" : "transition-kit",
        url,
      });
    };

    for (const input of inputs) {
      await visit(await resolveUrl(input), input);
    }
    return ordered;
  };

  return { getIndex, resolveTree };
};
