"use client";

import { SymbioteText } from "@/registry/motion/symbiote-text";

export const SymbioteTextDemo = () => (
  <div className="@container w-full py-6 text-center">
    <p className="text-[clamp(3.25rem,18cqw,8.5rem)] leading-none font-semibold tracking-tight">
      <SymbioteText>Take hold</SymbioteText>
    </p>
  </div>
);
