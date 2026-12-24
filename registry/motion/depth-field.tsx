"use client";

import { useAnimationFrame, useReducedMotion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const NEAR = 0.32;
const FAR = 4.4;
const SPAN = FAR - NEAR;
/** Photos are laid out larger than they start, so they stay sharp as they grow. */
const RASTER = 2.2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const CLEARING = 0.62;
const REACH = 2.5;

const ENTER_SECONDS = 1.7;
const ENTER_DEPTH = 2.4;
const GLIDE_RATE = 6.5;
const LOOK_RATE = 5;
const LOOK_SHIFT = 0.07;
const WHEEL_DEPTH = 0.0022;
const DRAG_DEPTH = 0.005;
const FLICK_SECONDS = 0.22;
const GESTURE_GAP = 220;
const KEY_DEPTH: Record<string, number> = {
  ArrowDown: 0.5,
  ArrowUp: -0.5,
  PageDown: 1.6,
  PageUp: -1.6,
};

interface DepthFieldPhoto {
  src: string;
  alt: string;
  /** Width divided by height. The photo is cropped to fit. */
  ratio?: number;
}

interface Drag {
  id: number;
  x: number;
  y: number;
  time: number;
  speed: number;
}

interface Flight {
  drag: Drag | null;
  dirty: boolean;
  enter: number;
  height: number;
  look: { x: number; y: number };
  lookTo: { x: number; y: number };
  target: number;
  travel: number;
  visible: boolean;
  width: number;
}

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

const wrap = (value: number, size: number) => ((value % size) + size) % size;

const smooth = (from: number, to: number, value: number) => {
  const share = clamp((value - from) / (to - from));
  return share * share * (3 - 2 * share);
};

const createFlight = (): Flight => ({
  dirty: true,
  drag: null,
  enter: 0,
  height: 0,
  look: { x: 0, y: 0 },
  lookTo: { x: 0, y: 0 },
  target: 0,
  travel: 0,
  visible: false,
  width: 0,
});

/** The golden angle keeps neighbours in depth on opposite sides of the clearing. */
const spotOf = (serial: number) => {
  const angle = serial * GOLDEN_ANGLE;
  const spread = Math.sqrt(wrap(serial * 0.7548, 1));
  const radius = CLEARING + (REACH - CLEARING) * spread;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
};

const unitOf = (width: number, height: number) =>
  clamp(Math.min(width, height * 1.5) * 0.27, 90, 400);

const placePhoto = (
  node: HTMLElement,
  slot: number,
  slots: number,
  travel: number,
  flight: Flight
) => {
  const along = (slot / slots) * SPAN - travel;
  const depth = NEAR + wrap(along, SPAN);
  const spot = spotOf(slot - Math.floor(along / SPAN) * slots);
  const x = ((spot.x - flight.look.x) * flight.width) / 2 / depth;
  const y = ((spot.y - flight.look.y) * flight.height) / 2 / depth;
  const fog = (1 - smooth(1.5, FAR, depth)) ** 1.5;
  const { style } = node;
  style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${(1 / depth / RASTER).toFixed(4)})`;
  style.opacity = (fog * smooth(NEAR, NEAR + 0.1, depth)).toFixed(3);
  style.zIndex = String(Math.round((FAR - depth) * 100));
};

const stepFlight = (flight: Flight, seconds: number, still: boolean) => {
  const glide = still ? 1 : 1 - Math.exp(-seconds * GLIDE_RATE);
  const turn = still ? 1 : 1 - Math.exp(-seconds * LOOK_RATE);
  flight.enter = still ? 1 : clamp(flight.enter + seconds / ENTER_SECONDS);
  flight.travel += (flight.target - flight.travel) * glide;
  flight.look.x += (flight.lookTo.x - flight.look.x) * turn;
  flight.look.y += (flight.lookTo.y - flight.look.y) * turn;
};

const isResting = (flight: Flight) =>
  !flight.dirty &&
  flight.enter === 1 &&
  Math.abs(flight.target - flight.travel) < 0.0004 &&
  Math.abs(flight.lookTo.x - flight.look.x) < 0.0004 &&
  Math.abs(flight.lookTo.y - flight.look.y) < 0.0004;

/**
 * Wheel events for a gesture that starts here. A page scroll that merely passes
 * under the pointer keeps scrolling the page.
 */
const useOwnWheel = (
  rootRef: React.RefObject<HTMLElement | null>,
  onWheel: (delta: number) => void
) => {
  const latest = React.useRef(onWheel);
  React.useLayoutEffect(() => {
    latest.current = onWheel;
  }, [onWheel]);

  React.useEffect(() => {
    const { current: root } = rootRef;
    if (!root) {
      return;
    }
    const events = new AbortController();
    const { signal } = events;
    let last = Number.NEGATIVE_INFINITY;
    let armed = false;
    let owned = false;
    root.addEventListener(
      "pointermove",
      (event) => {
        armed ||= event.movementX !== 0 || event.movementY !== 0;
      },
      { signal }
    );
    window.addEventListener(
      "wheel",
      (event) => {
        if (event.timeStamp - last > GESTURE_GAP) {
          owned = armed && root.contains(event.target as Node);
          armed = owned;
        }
        last = event.timeStamp;
      },
      { capture: true, passive: true, signal }
    );
    root.addEventListener(
      "wheel",
      (event) => {
        const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
        if (!owned || event.ctrlKey || sideways) {
          return;
        }
        event.preventDefault();
        latest.current(event.deltaY * (event.deltaMode === 1 ? 32 : 1));
      },
      { passive: false, signal }
    );
    return () => events.abort();
  }, [rootRef]);
};

type DepthFieldProps = React.ComponentProps<"div"> & {
  photos: DepthFieldPhoto[];
  /** How many photos are in the air at once. */
  density?: number;
  /** How far one scroll or drag flies. */
  speed?: number;
  /** Classes for every photo, such as a corner radius. */
  photoClassName?: string;
};

const DepthField = ({
  photos,
  density = 44,
  speed = 1,
  photoClassName,
  children,
  className,
  "aria-label": ariaLabel = "Photo field",
  onKeyDown,
  onPointerCancel,
  onPointerDown,
  onPointerLeave,
  onPointerMove,
  onPointerUp,
  ref,
  ...props
}: DepthFieldProps) => {
  const still = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const nodes = React.useRef<(HTMLImageElement | null)[]>([]);
  const flightRef = React.useRef<Flight | null>(null);
  const slots = photos.length
    ? Math.max(Math.round(density), photos.length, 1)
    : 0;

  const getFlight = React.useCallback(() => {
    flightRef.current ??= createFlight();
    return flightRef.current;
  }, []);

  const fly = (depth: number) => {
    getFlight().target += depth * speed;
  };

  useOwnWheel(rootRef, (delta) => fly(delta * WHEEL_DEPTH));

  React.useLayoutEffect(() => {
    const { current: root } = rootRef;
    if (!root) {
      return;
    }
    const flight = getFlight();
    const measure = () => {
      flight.width = root.clientWidth;
      flight.height = root.clientHeight;
      flight.dirty = true;
      const unit = unitOf(flight.width, flight.height) * RASTER;
      root.style.setProperty("--depth-field-unit", `${unit}px`);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    const sight = new IntersectionObserver(([entry]) => {
      flight.visible = entry?.isIntersecting ?? true;
    });
    sight.observe(root);
    return () => {
      resize.disconnect();
      sight.disconnect();
    };
  }, [getFlight]);

  React.useEffect(() => {
    getFlight().dirty = true;
  }, [getFlight, slots]);

  useAnimationFrame((_, delta) => {
    const flight = getFlight();
    if (!flight.visible || !flight.width || isResting(flight)) {
      return;
    }
    flight.dirty = false;
    stepFlight(flight, clamp(delta / 1000, 0.001, 0.05), still);
    const travel = flight.travel - ENTER_DEPTH * (1 - flight.enter) ** 3;
    for (let slot = 0; slot < slots; slot += 1) {
      const node = nodes.current[slot];
      if (node) {
        placePhoto(node, slot, slots, travel, flight);
      }
    }
  });

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event);
    const flight = getFlight();
    const pressed = (event.target as Element).closest("a, button, input");
    if (event.defaultPrevented || event.button !== 0 || pressed) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    flight.target = flight.travel;
    flight.drag = {
      id: event.pointerId,
      speed: 0,
      time: event.timeStamp,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    const flight = getFlight();
    if (event.pointerType === "mouse" && !still) {
      const box = event.currentTarget.getBoundingClientRect();
      flight.lookTo = {
        x: ((event.clientX - box.left) / box.width - 0.5) * 2 * LOOK_SHIFT,
        y: ((event.clientY - box.top) / box.height - 0.5) * 2 * LOOK_SHIFT,
      };
    }
    const { drag } = flight;
    if (drag?.id !== event.pointerId) {
      return;
    }
    const pulled = drag.x - event.clientX + (drag.y - event.clientY);
    const seconds = Math.max(event.timeStamp - drag.time, 1) / 1000;
    drag.speed += (pulled / seconds - drag.speed) * 0.4;
    drag.time = event.timeStamp;
    drag.x = event.clientX;
    drag.y = event.clientY;
    fly(pulled * DRAG_DEPTH);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const flight = getFlight();
    const { drag } = flight;
    if (drag?.id !== event.pointerId) {
      return;
    }
    flight.drag = null;
    if (!still && event.timeStamp - drag.time < 80) {
      fly(drag.speed * FLICK_SECONDS * DRAG_DEPTH);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const depth = KEY_DEPTH[event.key];
    if (
      !depth ||
      event.defaultPrevented ||
      event.target !== event.currentTarget
    ) {
      return;
    }
    event.preventDefault();
    fly(depth);
  };

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={ariaLabel}
      tabIndex={0}
      data-slot="depth-field"
      {...props}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        endDrag(event);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        endDrag(event);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        getFlight().lookTo = { x: 0, y: 0 };
      }}
      className={cn(
        "bg-background focus-visible:ring-ring/50 relative isolate h-120 w-full cursor-grab touch-pan-y overflow-hidden outline-none select-none focus-visible:ring-[3px] active:cursor-grabbing",
        className
      )}
    >
      <div
        data-slot="depth-field-photos"
        className="pointer-events-none absolute inset-0 isolate"
      >
        {Array.from({ length: slots }, (_, slot) => {
          const photo = photos[slot % photos.length];
          const ratio = photo.ratio ?? 1;
          return (
            <img
              key={slot}
              ref={(node) => {
                nodes.current[slot] = node;
              }}
              src={photo.src}
              alt={slot < photos.length ? photo.alt : ""}
              draggable={false}
              data-slot="depth-field-photo"
              style={{
                aspectRatio: ratio,
                opacity: 0,
                width: `calc(var(--depth-field-unit, 0px) * ${Math.sqrt(ratio).toFixed(3)})`,
              }}
              className={cn(
                "absolute top-1/2 left-1/2 max-w-none object-cover will-change-transform",
                photoClassName
              )}
            />
          );
        })}
      </div>
      {children ? (
        <div
          data-slot="depth-field-content"
          className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center text-white mix-blend-difference [&_:is(a,button)]:pointer-events-auto"
        >
          {children}
        </div>
      ) : null}
    </div>
  );
};

export { DepthField };
export type { DepthFieldPhoto, DepthFieldProps };
