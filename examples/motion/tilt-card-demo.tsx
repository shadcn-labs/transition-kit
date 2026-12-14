"use client";

import { TiltCard } from "@/registry/motion/tilt-card";

export const TiltCardDemo = () => (
  <TiltCard className="w-72">
    <div className="relative aspect-[1.58] text-neutral-900">
      <img
        src="/images/motion/pass.webp"
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover select-none"
      />
      <div className="relative flex size-full flex-col justify-between p-5">
        <div className="flex items-start justify-between">
          <p className="text-[11px] font-medium text-neutral-900/60">
            Exhibition pass
          </p>
          <p className="font-mono text-[11px] text-neutral-900/60">No. 042</p>
        </div>
        <div>
          <p className="text-lg font-semibold tracking-tight">Soft Matter</p>
          <p className="text-xs text-neutral-900/70">Hall 3 · until 12 March</p>
        </div>
      </div>
    </div>
  </TiltCard>
);
