import { spawn } from "node:child_process";
import { once } from "node:events";

import { CliError } from "./log.js";
import type { PackageManager } from "./project.js";
import { API_KEY_ENV } from "./registry.js";

const ADD: Record<PackageManager, string[]> = {
  bun: ["add"],
  npm: ["install"],
  pnpm: ["add"],
  yarn: ["add"],
};

const PACKAGE_SPEC =
  /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(?:@[\w.^~*+-]+)?$/i;

export const assertPackageSpecs = (packages: string[]) => {
  const invalid = packages.filter((name) => !PACKAGE_SPEC.test(name));
  if (invalid.length > 0) {
    throw new CliError(
      `The registry listed invalid package names: ${invalid.join(", ")}. Nothing was installed.`
    );
  }
};

export const installCommand = (
  manager: PackageManager,
  packages: string[],
  dev = false
) => [manager, ...ADD[manager], ...(dev ? ["-D"] : []), ...packages];

export const runInstall = async (
  cwd: string,
  manager: PackageManager,
  packages: string[],
  dev = false
) => {
  assertPackageSpecs(packages);
  const [command = manager, ...args] = installCommand(manager, packages, dev);
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => key !== API_KEY_ENV)
  );
  const child = spawn(command, args, {
    cwd,
    env,
    shell: process.platform === "win32",
    stdio: "inherit",
  });
  let code: number | null;
  try {
    [code] = (await once(child, "close")) as [number | null];
  } catch (error) {
    throw new CliError(
      `Couldn't run ${command}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
  if (code !== 0) {
    throw new CliError(
      `${[command, ...args].join(" ")} exited with code ${code}.`
    );
  }
};
