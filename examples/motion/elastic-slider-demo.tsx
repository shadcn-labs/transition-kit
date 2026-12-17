"use client";

import { SunDimIcon, SunIcon, Volume1Icon, Volume2Icon } from "lucide-react";
import { useState } from "react";

import { ElasticSlider } from "@/registry/motion/elastic-slider";

export const ElasticSliderDemo = () => {
  const [volume, setVolume] = useState(60);
  const [brightness, setBrightness] = useState(40);

  return (
    <div className="flex w-full max-w-72 flex-col gap-6">
      <ElasticSlider
        label="Volume"
        value={volume}
        onValueChange={setVolume}
        formatValue={(value) => `${value}%`}
        startIcon={<Volume1Icon />}
        endIcon={<Volume2Icon />}
      />
      <ElasticSlider
        label="Brightness"
        value={brightness}
        onValueChange={setBrightness}
        formatValue={(value) => `${value}%`}
        startIcon={<SunDimIcon />}
        endIcon={<SunIcon />}
      />
    </div>
  );
};
