"use client";

import { Maximize2Icon, Minimize2Icon, RotateCcwIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const ControlButton = ({
  label,
  tooltip,
  onClick,
  children,
}: {
  label: string;
  tooltip: string;
  onClick: () => void;
  children: ReactNode;
}) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground hover:text-foreground size-7 rounded-md"
        aria-label={label}
        onClick={onClick}
      >
        {children}
      </Button>
    </TooltipTrigger>
    <TooltipContent>{tooltip}</TooltipContent>
  </Tooltip>
);

export const ComponentPreview = ({
  bare = false,
  className,
  children,
}: {
  /**
   * Render children directly, without the framed preview container. Use it
   * when the demo already draws its own window, like the page demos.
   */
  bare?: boolean;
  /** Unused, kept so existing pages keep working; the code lives under Installation. */
  name?: string;
  src?: string;
  title?: string;
  className?: string;
  children: ReactNode;
}) => {
  const [run, setRun] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const enter = useCallback(async () => {
    setFullscreen(true);
    try {
      await document.documentElement.requestFullscreen?.();
    } catch {
      // the overlay still fills the window without the Fullscreen API
    }
  }, []);

  const exit = useCallback(() => {
    setFullscreen(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    }
  }, []);

  useEffect(() => {
    if (!fullscreen) {
      return;
    }
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFullscreen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        exit();
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exit, fullscreen]);

  if (bare) {
    return <div className="mt-6">{children}</div>;
  }

  const replay = (
    <ControlButton
      label="Replay preview"
      tooltip="Replay"
      onClick={() => setRun((count) => count + 1)}
    >
      <RotateCcwIcon className="size-3.5" />
    </ControlButton>
  );

  return (
    <div data-slot="component-preview" className="bezel mt-6 w-full">
      <div
        key={fullscreen ? "placeholder" : run}
        className={cn(
          "bezel-inner @container relative flex min-h-96 w-full items-center justify-center p-4 shadow-none sm:p-10",
          className
        )}
      >
        {fullscreen ? (
          <p className="text-muted-foreground text-sm">
            Showing in full screen
          </p>
        ) : (
          <>
            <div className="absolute top-2 right-2 z-10 flex items-center gap-0.5">
              {replay}
              <ControlButton
                label="Open preview in full screen"
                tooltip="Full screen"
                onClick={enter}
              >
                <Maximize2Icon className="size-3.5" />
              </ControlButton>
            </div>
            {children}
          </>
        )}
      </div>
      {fullscreen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Preview in full screen"
            data-slot="component-preview-fullscreen"
            className="bg-card fixed inset-0 z-50 flex"
          >
            <div
              key={run}
              className={cn(
                "@container relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-10",
                className
              )}
            >
              <div className="absolute top-3 right-3 z-10 flex items-center gap-0.5">
                {replay}
                <ControlButton
                  label="Exit full screen"
                  tooltip="Exit full screen"
                  onClick={exit}
                >
                  <Minimize2Icon className="size-3.5" />
                </ControlButton>
              </div>
              {children}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
