"use client";

import { MeltText } from "@/registry/motion/melt-text";

export const MeltTextDemo = () => (
  <div className="@container w-full text-center">
    <p className="text-[clamp(2.75rem,15cqw,7.5rem)] leading-none font-medium tracking-tight">
      <MeltText>Warm honey</MeltText>
    </p>
  </div>
);
