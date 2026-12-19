"use client";

import { lazy, Suspense, useEffect, useState } from "react";

const Toaster = lazy(async () => {
  const module = await import("@/components/ui/sonner");
  return { default: module.Toaster };
});

/** Loads the toaster once the page is idle; nothing toasts before a click. */
export const DeferredToaster = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(() => setReady(true), 1500);
      return () => clearTimeout(timer);
    }
    const idle = requestIdleCallback(() => setReady(true), { timeout: 3000 });
    return () => cancelIdleCallback(idle);
  }, []);

  return ready ? (
    <Suspense fallback={null}>
      <Toaster position="top-center" />
    </Suspense>
  ) : null;
};
