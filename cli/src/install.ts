import { spawn } from "node:child_process";
import { once } from "node:events";

import { CliError } from "./log.js";
import type { PackageManager } from "./project.js";

const ADD: Record<PackageManager, string[]> = {
  bun: ["add"],
  npm: ["install"],
  pnpm: ["add"],
  yarn: ["add"],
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
  const [command = manager, ...args] = installCommand(manager, packages, dev);
  const child = spawn(command, args, {
    cwd,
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
