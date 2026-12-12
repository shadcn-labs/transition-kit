"use client";

import { BellIcon, GitBranchIcon, RocketIcon } from "lucide-react";
import * as React from "react";

import { Input } from "@/components/ui/input";
import { StatusButton } from "@/registry/ui/status-button";
import type { StatusButtonStatus } from "@/registry/ui/status-button";

const wait = (ms: number) =>
  // oxlint-disable-next-line promise/avoid-new -- setTimeout has no promise form in the browser
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const deploy = async () => {
  await wait(1600);
  throw new Error("Build failed: missing environment variable DATABASE_URL");
};

export const StatusButtonDemo = () => {
  const [subscription, setSubscription] =
    React.useState<StatusButtonStatus>("idle");

  return (
    <div className="@container w-full max-w-md space-y-3">
      <div className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px]">
        <div className="border-border/60 bg-card text-card-foreground flex items-center gap-3 rounded-[10px] border p-4 shadow-xs">
          <span
            aria-hidden
            className="size-10 shrink-0 rounded-full bg-[conic-gradient(at_30%_30%,var(--color-chart-1),var(--color-chart-2),var(--color-chart-3),var(--color-chart-1))]"
          />
          <div className="grid min-w-0 flex-1 gap-1.5">
            <label
              htmlFor="status-button-demo-name"
              className="text-sm font-medium"
            >
              Display name
            </label>
            <Input
              id="status-button-demo-name"
              defaultValue="Ada Lovelace"
              className="border-border/60 h-8 rounded-lg px-2.5 shadow-none"
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 py-1.5 pr-1 pl-3">
          <p className="text-muted-foreground hidden truncate text-xs @sm:block">
            Visible to everyone in your workspace.
          </p>
          <StatusButton
            size="sm"
            className="ml-auto h-7 rounded-md px-2.5 text-xs"
            onClick={() => wait(1200)}
            labels={{ pending: "Saving…", success: "Saved" }}
          >
            Save changes
          </StatusButton>
        </div>
      </div>

      <div className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px]">
        <div className="border-border/60 bg-card text-card-foreground flex items-center gap-3 rounded-[10px] border p-3 shadow-xs">
          <span
            aria-hidden
            className="bg-muted border-background grid size-10 shrink-0 place-items-center rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)]"
          >
            <RocketIcon className="text-muted-foreground size-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-sm font-medium">
              acme-web
              <span className="border-border bg-background text-foreground inline-flex h-5 items-center rounded-md border px-1.5 text-xs font-medium">
                Production
              </span>
            </p>
            <p className="text-muted-foreground mt-0.5 flex items-center gap-1 truncate text-xs">
              <GitBranchIcon aria-hidden className="size-3" />
              main · <span className="font-mono text-[0.7rem]">
                a1f9c2e
              </span> ·
              2 minutes ago
            </p>
          </div>
          <StatusButton
            variant="outline"
            size="sm"
            className="h-8 rounded-lg shadow-none"
            onClick={deploy}
            icons={{ idle: <RocketIcon /> }}
            labels={{
              error: "Build failed",
              pending: "Deploying…",
              success: "Live",
            }}
            resetAfter={2500}
          >
            Deploy
          </StatusButton>
        </div>
      </div>

      <form
        className="flex items-center gap-2"
        onSubmit={(event) => event.preventDefault()}
      >
        <Input
          type="email"
          required
          aria-label="Email"
          placeholder="you@example.com"
          defaultValue="ada@example.com"
          className="border-border/60 h-8 rounded-lg px-2.5 shadow-none"
        />
        <StatusButton
          type="submit"
          variant="secondary"
          size="sm"
          className="h-8 w-36 rounded-lg"
          status={subscription}
          onStatusChange={setSubscription}
          resetAfter={false}
          icons={{ idle: <BellIcon /> }}
          onClick={(event) => {
            if (subscription === "success") {
              event.preventDefault();
              setSubscription("idle");
              return;
            }
            if (!event.currentTarget.form?.checkValidity()) {
              return;
            }
            return wait(1000);
          }}
        >
          {(status) =>
            ({
              error: "Try again",
              idle: "Subscribe",
              pending: "Subscribing…",
              success: "Subscribed",
            })[status]
          }
        </StatusButton>
      </form>
    </div>
  );
};
