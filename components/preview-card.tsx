"use client";

import { useRef, useState } from "react";
import type { ComponentProps, PointerEvent } from "react";

import { ItemCard } from "@/components/item-grid";
import { previewUrl } from "@/lib/previews";
import { cn } from "@/lib/utils";

const FRAME = "absolute inset-0 size-full object-cover";

/** A gallery card: a still at rest, and its clip while hovered or focused. */
export const PreviewCard = ({
  item,
}: Pick<ComponentProps<typeof ItemCard>, "item">) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const active = useRef(false);
  const [clip, setClip] = useState<string>();
  const [playing, setPlaying] = useState(false);

  const start = async () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    active.current = true;
    const dark = document.documentElement.classList.contains("dark");
    const next = previewUrl(item.name, dark ? "dark" : "light", "mp4");
    const video = videoRef.current;
    if (video && clip === next) {
      video.currentTime = 0;
      try {
        await video.play();
      } catch {
        setPlaying(false);
      }
    } else {
      setClip(next);
    }
  };

  const stop = () => {
    active.current = false;
    setPlaying(false);
    videoRef.current?.pause();
  };

  const onHover = (event: PointerEvent) => {
    if (event.pointerType === "mouse") {
      void start();
    }
  };

  return (
    <ItemCard
      item={item}
      linked
      onPointerEnter={onHover}
      onPointerLeave={stop}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) {
          void start();
        }
      }}
      onBlur={stop}
      preview={
        <div className="flex flex-1 items-center">
          <div className="relative aspect-4/3 w-full">
            {(["light", "dark"] as const).map((theme) => (
              <img
                key={theme}
                src={previewUrl(item.name, theme, "webp")}
                alt=""
                width={960}
                height={720}
                loading="lazy"
                decoding="async"
                className={cn(
                  FRAME,
                  theme === "light" ? "dark:hidden" : "hidden dark:block"
                )}
              />
            ))}
            {clip && (
              <video
                ref={videoRef}
                src={clip}
                autoPlay
                loop
                muted
                playsInline
                aria-hidden
                tabIndex={-1}
                onPlaying={(event) => {
                  if (active.current) {
                    setPlaying(true);
                  } else {
                    event.currentTarget.pause();
                  }
                }}
                className={cn(
                  FRAME,
                  "transition-opacity duration-200",
                  !playing && "opacity-0"
                )}
              />
            )}
          </div>
        </div>
      }
    />
  );
};
