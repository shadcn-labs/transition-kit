"use client";

import { BellIcon, RocketIcon } from "lucide-react";
import * as React from "react";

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
    <div className="flex flex-wrap items-center justify-center gap-2">
      <StatusButton
        size="sm"
        className="h-8 rounded-lg"
        onClick={() => wait(1200)}
        labels={{ pending: "Saving…", success: "Saved" }}
      >
        Save changes
      </StatusButton>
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
      <StatusButton
        variant="secondary"
        size="sm"
        className="h-8 w-32 rounded-lg"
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
    </div>
  );
};
