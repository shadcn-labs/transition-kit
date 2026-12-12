"use client";

import { BellIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { ExpandingSearch } from "@/registry/ui/expanding-search";

export const ExpandingSearchDemo = () => {
  const [submitted, setSubmitted] = React.useState("");

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px]">
        <div className="border-border/60 bg-card text-card-foreground rounded-[10px] border shadow-xs flex h-12 items-center gap-1.5 pr-2 pl-3">
          <span className="mr-auto flex items-center gap-2 text-[15px] font-medium">
            <span
              aria-hidden
              className="bg-primary text-primary-foreground grid size-6 place-items-center rounded-md text-xs font-semibold"
            >
              A
            </span>
            Acme
          </span>
          <ExpandingSearch
            placeholder="Search docs…"
            onSubmit={(value) => setSubmitted(value)}
          />
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Notifications"
            className="text-muted-foreground hover:text-foreground size-8 rounded-md"
          >
            <BellIcon />
          </Button>
        </div>
      </div>
      <p
        role="status"
        className="text-muted-foreground h-5 text-center text-xs"
      >
        {submitted ? `Searched for “${submitted}”` : null}
      </p>
    </div>
  );
};
