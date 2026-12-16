"use client";

import { SunDimIcon, SunIcon, Volume1Icon, Volume2Icon } from "lucide-react";
import { useState } from "react";

import { ElasticSlider } from "@/registry/motion/elastic-slider";

const ValueChip = ({ value }: { value: number }) => (
  <span className="border-border/60 bg-background text-muted-foreground grid h-5 min-w-9 place-items-center rounded-md border px-1.5 text-xs tabular-nums dark:border-transparent dark:bg-white/[0.07]">
    {value}%
  </span>
);

export const ElasticSliderDemo = () => {
  const [volume, setVolume] = useState(60);
  const [brightness, setBrightness] = useState(40);

  return (
    <div className="border-border/60 bg-muted/50 w-72 rounded-[14px] border p-[3px]">
      <p className="px-3 py-2 text-sm font-medium">Display and sound</p>
      <div className="bg-card divide-border/40 divide-y rounded-[10px] shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-background dark:shadow-none">
        <div className="flex flex-col gap-2.5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Volume</span>
            <ValueChip value={volume} />
          </div>
          <ElasticSlider
            label="Volume"
            value={volume}
            onValueChange={setVolume}
            formatValue={(value) => `${value}%`}
            startIcon={<Volume1Icon />}
            endIcon={<Volume2Icon />}
          />
        </div>
        <div className="flex flex-col gap-2.5 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Brightness</span>
            <ValueChip value={brightness} />
          </div>
          <ElasticSlider
            label="Brightness"
            value={brightness}
            onValueChange={setBrightness}
            formatValue={(value) => `${value}%`}
            startIcon={<SunDimIcon />}
            endIcon={<SunIcon />}
          />
        </div>
      </div>
      <p className="text-muted-foreground px-3 py-2 text-xs">
        Drag past either end to feel the stretch
      </p>
    </div>
  );
};
