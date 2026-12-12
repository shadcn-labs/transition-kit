"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { TextMorph } from "@/registry/ui/text-morph";

const words = ["transition", "transform", "translate", "station", "motion"];

export const TextMorphDemo = () => {
  const [index, setIndex] = React.useState(0);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <div className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px] w-full max-w-sm">
      <div className="border-border/60 bg-card text-card-foreground rounded-[10px] border shadow-xs flex flex-col items-center gap-6 px-4 py-8">
        <TextMorph className="text-4xl font-semibold tracking-tight">
          {words[index]}
        </TextMorph>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-lg shadow-none"
            onClick={() => setIndex((value) => (value + 1) % words.length)}
          >
            Next word
          </Button>
          <Button
            size="sm"
            className="h-8 min-w-24 rounded-lg"
            onClick={() => setCopied(true)}
          >
            <TextMorph>{copied ? "Copied!" : "Copy link"}</TextMorph>
          </Button>
        </div>
      </div>
    </div>
  );
};
