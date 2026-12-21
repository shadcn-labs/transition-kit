"use client";

import { Button } from "@/components/ui/button";
import { toast, Toaster } from "@/registry/motion/toaster";

export const ToasterDemo = () => (
  <div className="flex flex-wrap justify-center gap-2">
    <Toaster />
    <Button onClick={() => toast.success("Changes saved")}>Success</Button>
    <Button variant="outline" onClick={() => toast.error("Upload failed")}>
      Error
    </Button>
    <Button
      variant="outline"
      onClick={() => {
        const { promise, resolve } = Promise.withResolvers<string>();
        window.setTimeout(() => resolve("Published"), 1500);
        void toast.promise(promise, {
          error: "Could not publish",
          loading: "Publishing…",
          success: "Published",
        });
      }}
    >
      Promise
    </Button>
  </div>
);
