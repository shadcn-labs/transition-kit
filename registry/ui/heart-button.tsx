"use client";

import { HeartIcon } from "lucide-react";
import * as React from "react";
import { addTransitionType, startTransition, ViewTransition } from "react";

import { cn } from "@/lib/utils";
import { tk, useTransitionNames } from "@/registry/ui/ui-transition";

const SPARKS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index * Math.PI) / 4 - Math.PI / 2;
  const far = index % 2 === 0;
  const distance = far ? 15 : 11;
  return {
    "--delay": far ? "0ms" : "40ms",
    "--size": far ? "4px" : "3px",
    "--x": `${(Math.cos(angle) * distance).toFixed(2)}px`,
    "--y": `${(Math.sin(angle) * distance).toFixed(2)}px`,
  } as React.CSSProperties;
});

const defaultFormat = new Intl.NumberFormat("en-US").format;

type HeartButtonProps = Omit<React.ComponentProps<"button">, "children"> & {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  count?: number;
  defaultCount?: number;
  formatCount?: (count: number) => string;
  label?: string;
};

const HeartButton = ({
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  count: countProp,
  defaultCount,
  formatCount = defaultFormat,
  label = "Like",
  className,
  onClick,
  "aria-label": ariaLabel,
  ...props
}: HeartButtonProps) => {
  const [uncontrolledPressed, setUncontrolledPressed] =
    React.useState(defaultPressed);
  const [uncontrolledCount, setUncontrolledCount] =
    React.useState(defaultCount);
  const pressed = pressedProp ?? uncontrolledPressed;
  const count = countProp ?? uncontrolledCount;
  const [before, setBefore] = React.useState(count);
  const [burst, setBurst] = React.useState(0);
  const pressedRef = React.useRef(pressed);
  const countRef = React.useRef(count);
  const names = useTransitionNames();
  const on = names("on");
  const off = names("off");

  React.useLayoutEffect(() => {
    pressedRef.current = pressed;
    countRef.current = count;
  }, [pressed, count]);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) {
      return;
    }
    const next = !pressedRef.current;
    const from = countRef.current;
    pressedRef.current = next;
    if (countProp === undefined && from !== undefined) {
      countRef.current = Math.max(0, from + (next ? 1 : -1));
    }
    if (next) {
      setBurst((value) => value + 1);
    }
    startTransition(() => {
      addTransitionType(next ? on : off);
      setBefore(from);
      setUncontrolledPressed(next);
      setUncontrolledCount(countRef.current);
      onPressedChange?.(next);
    });
  };

  const text = count === undefined ? "" : formatCount(count);
  const previous = before === undefined ? "" : formatCount(before);
  const chars = [...text];
  const changedPlaces = chars
    .map((_, index) => chars.length - 1 - index)
    .filter((place) => previous.at(-1 - place) !== text.at(-1 - place))
    .toSorted((a, b) => a - b);
  const settle = {
    [off]: tk("tk-morph"),
    [on]: tk("tk-morph"),
    default: "none",
  };

  return (
    <button
      type="button"
      data-slot="heart-button"
      data-state={pressed ? "on" : "off"}
      aria-pressed={pressed}
      aria-label={ariaLabel ?? (text ? `${label}, ${text}` : label)}
      onClick={handleClick}
      className={cn(
        "text-muted-foreground hover:bg-muted hover:text-foreground inline-flex h-8 min-w-8 shrink-0 cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap tabular-nums transition-[background-color,scale] duration-150 ease-out outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50 data-[state=on]:text-rose-500 data-[state=on]:hover:text-rose-500 motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        !text && "px-0",
        className
      )}
      {...props}
    >
      <span data-slot="heart-button-icon" className="relative inline-flex">
        <ViewTransition
          default="none"
          update={{
            [off]: tk("tk-heart-button-drain"),
            [on]: tk("tk-heart-button-fill"),
            default: "none",
          }}
        >
          <span className="inline-flex">
            <HeartIcon className={cn(pressed && "fill-current")} />
          </span>
        </ViewTransition>
        {burst > 0 ? (
          <span
            key={burst}
            aria-hidden
            data-slot="heart-button-burst"
            className="tk-heart-button-burst pointer-events-none absolute inset-0"
          >
            <span className="tk-heart-button-ring" />
            {SPARKS.map((style, index) => (
              <span
                key={index}
                className="tk-heart-button-spark"
                style={style}
              />
            ))}
          </span>
        ) : null}
      </span>
      {text ? (
        <span
          aria-hidden
          data-slot="heart-button-count"
          className="inline-flex"
        >
          {chars.map((char, index) => {
            const place = chars.length - 1 - index;
            const rank = changedPlaces.indexOf(place);
            const roll = (direction: "tk-up" | "tk-down") =>
              tk(
                "tk-roll",
                direction,
                "tk-clip",
                rank > 0 && `tk-delay-${Math.min(rank, 8)}`
              );
            const rolls = {
              [off]: roll("tk-down"),
              [on]: roll("tk-up"),
              default: "none",
            };
            return (
              <ViewTransition
                key={place}
                default="none"
                update={rank === -1 ? settle : rolls}
                enter={rolls}
                exit={rolls}
              >
                <span className="inline-block">{char}</span>
              </ViewTransition>
            );
          })}
        </span>
      ) : null}
    </button>
  );
};

export { HeartButton };
export type { HeartButtonProps };
