"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PREVIEWS } from "@/registry/templates/dev-portfolio/data";

const THEMES = [
  { name: "light", show: "dark:hidden" },
  { name: "dark", show: "hidden dark:block" },
];

/** A still in the current theme, with its clip on top while `playing`. */
export const Cover = ({
  alt,
  className,
  cover,
  eager = false,
  playing,
}: {
  alt: string;
  className?: string;
  cover: string;
  eager?: boolean;
  playing: boolean;
}) => {
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const play = async (video: HTMLVideoElement) => {
      try {
        await video.play();
      } catch {
        video.pause();
      }
    };
    for (const video of ref.current?.querySelectorAll("video") ?? []) {
      if (playing && video.checkVisibility()) {
        play(video);
      } else {
        video.pause();
      }
    }
  }, [playing]);

  return (
    <span
      ref={ref}
      className={cn(
        "bg-muted after:border-foreground/10 relative block aspect-[4/3] overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border",
        className
      )}
    >
      {THEMES.map(({ name, show }) => (
        <span key={name} className={cn("absolute inset-0", show)}>
          <img
            src={`${PREVIEWS}${cover}-${name}.webp`}
            alt={alt}
            loading={eager ? "eager" : "lazy"}
            draggable={false}
            className="size-full object-cover"
          />
          <video
            src={`${PREVIEWS}${cover}-${name}.mp4`}
            aria-hidden
            muted
            loop
            playsInline
            preload="none"
            tabIndex={-1}
            className={cn(
              "absolute inset-0 size-full object-cover transition-opacity duration-300",
              !playing && "opacity-0"
            )}
          />
        </span>
      ))}
    </span>
  );
};

/** Plays a cover while its card is hovered or focused. */
export const usePlayOnHover = () => {
  const reduced = useReducedMotion();
  const [playing, setPlaying] = React.useState(false);
  return {
    handlers: {
      onBlur: () => setPlaying(false),
      onFocus: () => setPlaying(!reduced),
      onPointerEnter: (event: React.PointerEvent) =>
        setPlaying(!reduced && event.pointerType === "mouse"),
      onPointerLeave: () => setPlaying(false),
    },
    playing,
  };
};
