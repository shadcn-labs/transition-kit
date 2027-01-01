"use client";

import { FoggedGlass } from "@/registry/motion/fogged-glass";

export const FoggedGlassDemo = () => (
  <FoggedGlass
    src="/images/templates/tree-house.webp"
    alt="A timber house at dusk with its lights on"
    message={"back by\nsupper"}
    className="@container h-[30rem] rounded-xl in-data-[slot=component-preview-fullscreen]:h-dvh in-data-[slot=component-preview-fullscreen]:rounded-none"
  >
    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 [text-shadow:0_1px_12px_rgb(0_0_0/0.5)] @lg:p-7">
      <p className="text-lg font-medium tracking-tight">Alder House</p>
      <p className="text-sm text-white/80">Wipe the window</p>
    </div>
  </FoggedGlass>
);
