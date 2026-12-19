"use client";

import { Maximize2Icon, Minimize2Icon, RotateCcwIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const trapTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
  const dialog = event.currentTarget;
  if (event.key !== "Tab" || !dialog.contains(event.target as Node)) {
    return;
  }
  const focusable = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const [first] = focusable;
  const last = focusable.at(-1);
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === dialog)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
};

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
  fill = false,
  className,
  children,
}: {
  /**
   * Render children directly, without the framed preview container. Use it
   * when the demo already draws its own window, like the page demos.
   */
  bare?: boolean;
  /** Full screen drops its padding, for demos that stretch to the whole screen. */
  fill?: boolean;
  /** Unused, kept so existing pages keep working; the code lives under Installation. */
  name?: string;
  src?: string;
  title?: string;
  className?: string;
  children: ReactNode;
}) => {
  const [run, setRun] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerWrapRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);

  const enter = useCallback(async () => {
    setFullscreen(true);
    try {
      await document.documentElement.requestFullscreen?.();
    } catch {
      // the overlay still fills the window without the Fullscreen API
    }
  }, []);

  const exit = useCallback(() => {
    restoreFocus.current = true;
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
    const dialog = dialogRef.current;
    const inerted = [...document.body.children].filter(
      (node): node is HTMLElement =>
        node instanceof HTMLElement && node !== dialog && !node.inert
    );
    for (const node of inerted) {
      node.inert = true;
    }
    dialog?.focus();
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        restoreFocus.current = true;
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
      for (const node of inerted) {
        node.inert = false;
      }
      document.body.style.overflow = overflow;
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [exit, fullscreen]);

  useEffect(() => {
    if (!fullscreen && restoreFocus.current) {
      restoreFocus.current = false;
      triggerWrapRef.current
        ?.querySelector<HTMLElement>(
          '[aria-label="Open preview in full screen"]'
        )
        ?.focus();
    }
  }, [fullscreen]);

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
    <div data-slot="component-preview" className="preview-shell mt-6 w-full">
      <div
        key={fullscreen ? "placeholder" : run}
        className={cn(
          "preview-panel @container relative flex min-h-96 w-full items-center justify-center p-4 shadow-none sm:p-10",
          className
        )}
      >
        {fullscreen ? (
          <p className="text-muted-foreground text-sm">
            Showing in full screen
          </p>
        ) : (
          <>
            <div
              ref={triggerWrapRef}
              className="absolute top-2 right-2 z-10 flex items-center gap-0.5"
            >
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
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Preview in full screen"
            tabIndex={-1}
            onKeyDown={trapTab}
            data-slot="component-preview-fullscreen"
            className="bg-card dark:bg-background fixed inset-0 z-50 flex outline-none"
          >
            <div
              key={run}
              className={cn(
                "@container relative flex flex-1 items-center justify-center overflow-auto",
                fill ? "p-0" : "p-4 sm:p-10",
                className
              )}
            >
              <div
                className={cn(
                  "absolute top-3 right-3 z-10 flex items-center gap-0.5",
                  fill && "bg-background/80 rounded-lg p-0.5 backdrop-blur-sm"
                )}
              >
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
