"use client";

import { ArrowRightIcon, HeartIcon, SparklesIcon } from "lucide-react";

import { Button3D } from "@/registry/motion/button-3d";
import type { Button3DColor } from "@/registry/motion/button-3d";

const COLORS: Button3DColor[] = [
  "pink",
  "blue",
  "green",
  "amber",
  "violet",
  "neutral",
];

export const Button3DDemo = () => (
  <div className="flex flex-col items-center gap-6">
    <Button3D size="lg">
      Get started
      <ArrowRightIcon />
    </Button3D>
    <div className="flex max-w-md flex-wrap justify-center gap-2.5">
      {COLORS.map((color) => (
        <Button3D key={color} color={color} size="sm" className="capitalize">
          {color}
        </Button3D>
      ))}
    </div>
    <div className="flex flex-wrap justify-center gap-2.5">
      <Button3D color="violet">
        <SparklesIcon />
        Upgrade
      </Button3D>
      <Button3D color="neutral">
        <HeartIcon />
        Sponsor
      </Button3D>
    </div>
  </div>
);
