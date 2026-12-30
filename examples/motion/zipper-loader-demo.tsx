"use client";

import { RotateCcwIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { ElasticSlider } from "@/registry/motion/elastic-slider";
import { ZipperLoader } from "@/registry/motion/zipper-loader";

const TAPES = [
  { color: "#1f3fae", metal: "brass", name: "Cobalt and brass" },
  { color: "#c8371d", metal: "nickel", name: "Rust and nickel" },
  { color: "#d9cdb4", metal: "onyx", name: "Canvas and onyx" },
] as const;

const PHOTOS = 248;

export const ZipperLoaderDemo = () => {
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(true);
  const [ready, setReady] = useState(false);
  const [tape, setTape] = useState<(typeof TAPES)[number]>(TAPES[0]);

  useEffect(() => {
    if (!running) {
      return;
    }
    const timer = setInterval(() => {
      setProgress((now) => Math.min(100, now + 3 + Math.random() * 11));
    }, 420);
    return () => clearInterval(timer);
  }, [running]);

  const scrub = (value: number) => {
    setRunning(false);
    setProgress(value);
    if (value < 100) {
      setReady(false);
    }
  };

  const replay = () => {
    setReady(false);
    setProgress(0);
    setRunning(true);
  };

  return (
    <div className="@container flex w-full max-w-2xl flex-col gap-8">
      <ZipperLoader
        value={progress}
        color={tape.color}
        metal={tape.metal}
        label={`Zipping ${PHOTOS} photos`}
        completeLabel="autumn-lookbook.zip is ready"
        onComplete={() => {
          setRunning(false);
          setReady(true);
        }}
      />
      <div className="mx-auto flex w-full max-w-md items-center gap-3">
        <div className="flex gap-1">
          {TAPES.map((option) => (
            <button
              key={option.name}
              type="button"
              aria-label={option.name}
              aria-pressed={option === tape}
              onClick={() => setTape(option)}
              className={cn(
                "focus-visible:ring-ring/50 grid size-7 place-items-center rounded-full border border-transparent outline-none focus-visible:ring-[3px]",
                option === tape && "border-foreground/40"
              )}
            >
              <span
                className="size-4.5 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]"
                style={{ background: option.color }}
              />
            </button>
          ))}
        </div>
        <ElasticSlider
          label="Progress"
          className="min-w-0 flex-1"
          value={Math.round(progress)}
          onValueChange={scrub}
          formatValue={(value) => `${value}%`}
        />
        <button
          type="button"
          onClick={replay}
          className={cn(
            "focus-visible:ring-ring/50 inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-medium transition-colors outline-none focus-visible:ring-[3px]",
            ready
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-background hover:bg-muted"
          )}
        >
          <RotateCcwIcon className="size-3.5" />
          <span className="@max-[26rem]:sr-only">Zip again</span>
        </button>
      </div>
    </div>
  );
};
