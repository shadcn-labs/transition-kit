"use client";

import { lazy, Suspense, useEffect, useState } from "react";

import { useSubscribePrompt } from "@/hooks/use-subscribe-prompt";

const SubscribePromptDialog = lazy(async () => {
  const module = await import("@/components/subscribe-prompt-dialog");
  return { default: module.SubscribePromptDialog };
});

/** Runs the prompt's timer; its UI only downloads once it is due to open. */
export const SubscribePrompt = () => {
  const { dismiss, open } = useSubscribePrompt();
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (open) {
      setOpened(true);
    }
  }, [open]);

  return opened ? (
    <Suspense fallback={null}>
      <SubscribePromptDialog dismiss={dismiss} open={open} />
    </Suspense>
  ) : null;
};
