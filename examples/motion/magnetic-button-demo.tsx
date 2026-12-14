"use client";

import { ArrowRightIcon, BookOpenIcon } from "lucide-react";

import { MagneticButton } from "@/registry/motion/magnetic-button";

export const MagneticButtonDemo = () => (
  <div className="flex items-center gap-2.5">
    <MagneticButton>
      Get started
      <ArrowRightIcon />
    </MagneticButton>
    <MagneticButton variant="outline" strength={0.3}>
      <BookOpenIcon />
      Read the docs
    </MagneticButton>
  </div>
);
