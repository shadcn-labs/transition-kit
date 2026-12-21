"use client";

import { Link } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";

import { CopyButton } from "@/components/copy-button";
import { getIconForCommandTab } from "@/components/icons";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ROUTES } from "@/constants/routes";
import type {
  CommandTab,
  Installer,
  PackageManager,
} from "@/hooks/use-package-manager";
import {
  cliAddCommand,
  useInstaller,
  usePackageManager,
} from "@/hooks/use-package-manager";
import { cn } from "@/lib/utils";

const PACKAGE_MANAGERS: PackageManager[] = ["bun", "npm", "pnpm", "yarn"];

const INSTALLERS: { label: string; value: Installer }[] = [
  { label: "shadcn CLI", value: "shadcn" },
  { label: "transition-kit CLI", value: "transition-kit" },
];

const PROMPT_TEMPLATE = (cmd: string, installer: Installer) =>
  `Run \`${cmd}\` in this project to install it with the ${installer} CLI. Don't rewrite the files it adds; if the command fails, show me the error.`;

const REGISTRY_ADD = /^npx shadcn@latest add ((?:@transition-kit\/\S+\s*)+)$/;

const TRIGGER_CLS =
  "text-muted-foreground hover:text-foreground data-[state=active]:bg-card data-[state=active]:border-border data-[state=active]:text-foreground dark:data-[state=active]:bg-background dark:data-[state=active]:border-border dark:data-[state=active]:text-foreground h-7 flex-none rounded-md border border-transparent px-2.5 data-[state=active]:shadow-sm";

const CommandLine = ({ children }: { children: string }) => (
  <pre>
    <code
      data-slot="code-block"
      data-language="bash"
      className="font-mono text-sm/none"
    >
      <span className="text-muted-foreground select-none">$ </span>
      {children}
    </code>
  </pre>
);

export const CodeBlockCommand = ({
  __npm__,
  __yarn__,
  __pnpm__,
  __bun__,
  className,
}: {
  __npm__?: string;
  __yarn__?: string;
  __pnpm__?: string;
  __bun__?: string;
  className?: string;
}) => {
  const [{ packageManager, commandTab }, setPreferences] = usePackageManager();
  const [storedInstaller, setInstaller] = useInstaller();

  const isShadcnCommand = __npm__?.startsWith("npx shadcn@latest") ?? false;
  const registryItems = __npm__?.match(REGISTRY_ADD)?.[1]?.trim();
  const installer: Installer = registryItems ? storedInstaller : "shadcn";
  const usesCli = installer === "transition-kit";

  const commandTabs = useMemo(() => {
    const shadcn: Record<PackageManager, string | undefined> = {
      bun: __bun__,
      npm: __npm__,
      pnpm: __pnpm__,
      yarn: __yarn__,
    };
    if (!(usesCli && registryItems)) {
      return shadcn;
    }
    const items = registryItems
      .replaceAll("@transition-kit/motion/", "")
      .replaceAll("@transition-kit/", "");
    return Object.fromEntries(
      PACKAGE_MANAGERS.map((manager) => [
        manager,
        cliAddCommand(manager, items),
      ])
    ) as Record<PackageManager, string>;
  }, [__npm__, __pnpm__, __yarn__, __bun__, usesCli, registryItems]);

  const allTabs = useMemo<CommandTab[]>(() => {
    if (!isShadcnCommand) {
      return PACKAGE_MANAGERS;
    }
    if (usesCli) {
      return [...PACKAGE_MANAGERS, "prompt"];
    }
    return [...PACKAGE_MANAGERS, "shadcn", "prompt"];
  }, [isShadcnCommand, usesCli]);

  const activeTab: CommandTab = allTabs.includes(commandTab)
    ? commandTab
    : packageManager;

  const handleCommandTabChange = useCallback(
    (value: string) => {
      const tab = value as CommandTab;
      setPreferences((preferences) => ({
        commandTab: tab,
        packageManager:
          tab === "shadcn" || tab === "prompt"
            ? preferences.packageManager
            : tab,
      }));
    },
    [setPreferences]
  );

  const shadcnCommand = __npm__?.replace("npx shadcn@latest ", "shadcn ") ?? "";
  const npmCommand = commandTabs.npm ?? "";
  const promptCommand = npmCommand
    ? PROMPT_TEMPLATE(npmCommand, installer)
    : "";

  let copyValue = commandTabs[packageManager] ?? "";
  if (activeTab === "shadcn") {
    copyValue = shadcnCommand;
  } else if (activeTab === "prompt") {
    copyValue = promptCommand;
  }

  return (
    <div
      data-slot="code-block-command"
      className={cn("bezel text-code-foreground relative text-sm", className)}
    >
      <Tabs
        className="gap-0"
        onValueChange={handleCommandTabChange}
        value={activeTab}
      >
        <div className="flex items-center gap-2 py-0.5 pr-10 pl-2">
          <TabsList className="no-scrollbar h-8 justify-start gap-0.5 overflow-x-auto rounded-none bg-transparent p-0 [&_svg]:me-2 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
            {getIconForCommandTab(activeTab)}

            {allTabs.map((key) => (
              <TabsTrigger
                key={key}
                className={TRIGGER_CLS}
                sound="tabSwitch"
                value={key}
              >
                {key}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <div className="bezel-inner no-scrollbar overflow-x-auto">
          {PACKAGE_MANAGERS.map((key) => (
            <TabsContent key={key} className="mt-0 px-4 py-3.5" value={key}>
              <CommandLine>{commandTabs[key] ?? ""}</CommandLine>
            </TabsContent>
          ))}
          {isShadcnCommand && (
            <>
              {!usesCli && (
                <TabsContent className="mt-0 px-4 py-3.5" value="shadcn">
                  <CommandLine>{shadcnCommand}</CommandLine>
                </TabsContent>
              )}
              <TabsContent className="mt-0 px-4 py-3.5" value="prompt">
                <p className="whitespace-normal text-sm leading-relaxed">
                  {promptCommand}
                </p>
              </TabsContent>
            </>
          )}
        </div>
      </Tabs>
      {registryItems && (
        <div
          role="group"
          aria-label="Installer"
          className="text-muted-foreground flex items-center gap-0.5 py-1 pr-2 pl-2 text-xs"
        >
          {INSTALLERS.map(({ label, value }) => (
            <button
              key={value}
              type="button"
              aria-pressed={installer === value}
              onClick={() => setInstaller(value)}
              className="hover:text-foreground aria-pressed:bg-card aria-pressed:border-border aria-pressed:text-foreground dark:aria-pressed:bg-background focus-visible:ring-ring/50 h-6 rounded-md border border-transparent px-2 outline-none transition-colors focus-visible:ring-[3px] aria-pressed:shadow-sm"
            >
              {label}
            </button>
          ))}
          <Link
            to="/docs/$"
            params={{ _splat: ROUTES.DOCS_CLI.slice(ROUTES.DOCS.length + 1) }}
            viewTransition={{ types: ["nav-forward"] }}
            className="hover:text-foreground ml-auto hidden underline-offset-4 hover:underline sm:inline"
          >
            Which one?
          </Link>
        </div>
      )}
      <CopyButton
        className="absolute top-1.5 right-2 z-10 size-7 bg-transparent opacity-70 hover:opacity-100 focus-visible:opacity-100"
        value={copyValue}
      />
    </div>
  );
};
