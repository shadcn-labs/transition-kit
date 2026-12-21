import { useAtom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export type PackageManager = "npm" | "yarn" | "pnpm" | "bun";

/** Command prefix that runs a package binary without installing it. */
export const PACKAGE_RUNNERS: Record<PackageManager, string> = {
  bun: "bunx --bun",
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn",
};

export type CommandTab = PackageManager | "shadcn" | "prompt";

const packageManagerAtom = atomWithStorage<{
  packageManager: PackageManager;
  commandTab: CommandTab;
}>("command-preferences", {
  commandTab: "pnpm",
  packageManager: "pnpm",
});

export const usePackageManager = () => useAtom(packageManagerAtom);

export type Installer = "shadcn" | "transition-kit";

export const CLI_PACKAGE = "@transition-kit/cli";

/** Runs the transition-kit CLI without installing it. */
export const CLI_RUNNERS: Record<PackageManager, string> = {
  bun: "bunx",
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
};

export const cliAddCommand = (manager: PackageManager, items: string) =>
  `${CLI_RUNNERS[manager]} ${CLI_PACKAGE} add ${items}`;

const installerAtom = atomWithStorage<Installer>("install-tool", "shadcn");

export const useInstaller = () => useAtom(installerAtom);
