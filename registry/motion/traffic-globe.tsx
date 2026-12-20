"use client";

import {
  animate,
  AnimatePresence,
  motion,
  MotionConfig,
  motionValue,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.15, duration: 0.35, type: "spring" } as const;
const TURN = { damping: 22, mass: 1, stiffness: 90, type: "spring" } as const;

const RADIUS = 0.46;
const DOT_COUNT = 15_000;
const MAX_TILT = 65;
const REST_TILT = 18;
const DRAG_SLOP = 4;
const RIPPLE_SECONDS = 1.5;
const RIPPLE_REACH = 0.5;
const MAX_RIPPLES = 8;
const LEVELS = 6;

const MAP_COLUMNS = 240;
const MAP_ROWS = 100;
const MAP_STEP = 1.5;
/** Land from Natural Earth (public domain), one bit per 1.5° cell, 90°N to 60°S. */
const LAND_MAP =
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAX/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB//+f///8YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP9/n/////gAAASAAZYAAAeAAAAAAAAAAAAAAAAAGj/8f////8AAAPwAAAAAAAAcAAAAAAAAAAAAAADgAAOAP/////AAADAAAAAAABAMAAAAAAAAAAAAAAA9zhjAAH///+AAAAAAAAHgAAP/8AAvAAAAAAAAAAdAAAAAAD///+AAAAAAAAYAAD//gAAAAAAAAAAAAAf8xq3AAA///YAAAAAAABgDA///7/wCAAAAP/7///3APzkAf/gAAT////////f4kAAAAAMAB//+AB//wPI/+sEn4Bv//wAAAA/8AADHf////////+C8P4AAAAAfvIZ6H/wAD////+AAOcgAQAAAAAAAAAAAE/AAAAAAAAB+AfgAf////4ACHAACgAAAAAAAAAAA54AAAAAAAALwG/gH/4H//4OB4AAAAAAAAAAAAAAAAAf//////9NA+AP4ADAAA/3////////////////+AD///////8COMAHwAAAQD/P////////////////4AB/7/////4APwABwAAAAH/P//////////////wfAAA+AH////4APzAAAAAAAH/D////////////+RhgAAAFAB////8AH/gAAAAAIAOj////////////4AHgAAAQAAP////gX/gAAAAAMBmP////////////wAPgAACAAAX////+f/4AAAAAyAwf////////////AAPAAAAAAAD////+f/+AAAAA3D//////////////8AOAAAAAAAB/////f/8AAAABHn//////////////9AIAAAAAAAB//////8QAAAAAMf//////////////9AQAAAAAAAAf/////2HAAAAAB///////////////4AAAAAAAAAAf/////+AgAAAAB///////////////4AAAAAAAAAAf//////AAAAAAB///yfx/////////wAAAAAAAAAAf/////yAAAAAAB/z/gPj/////////jAAAAAAAAAAf/////gAAAAAA/wY/gDx////////8HAAAAAAAAAAf////+AAAAAAA/gGfnn4////////wAAAAAAAAAAAf////+AAAAAAA/AAZ//4///////1gGAAAAAAAAAAP////8AAAAAAA/ACM//4///////hwEAAAAAAAAAAH////4AAAAAAAILgA3/9///////4wcAAAAAAAAAAH////4AAAAAAAN/gDC/////////wz8AAAAAAAAAAB////gAAAAAAAf/gAA/////////wLgAAAAAAAAAAA////AAAAAAAA//8YB/////////4EAAAAAAAAAAAAX///AAAAAAAB///f//////////4AAAAAAAAAAAAAf/5hAAAAAAAB//////z///////4AAAAAAAAAAAAAb/gBAAAAAAAH////8/5///////wAAAAAAAAAAAAAF/gBgAAAAAAP////+/4P//////wAAAAAAAAAAAAAE/gAAAAAAAAP////+f8wH/////gAAAAAAAAAAAAAAfgAAAAAAAAf/////P/4D/////IAAAAAAAAAAAAAAPgAQAAAAAAf/////v/8D//f/4AAAAAAAAAAAAAAAPgwOAAAAAAf/////n/4Af8P+AAAAAAAAAAAAAAAAHxwAwAAAAAf/////n/wAfwH8wAAAAAAAAAAAAAAAB/gAAAAAAAf/////z/gAfgH+AMAAAAAAAAAAAAAAAT8AAAAAAAf/////z+AAfAB/AIAAAAAAAAAAAAAAAB+AAAAAAAf/////94AAOAB/gIAAAAAAAAAAAAAAAAMAAAAAAAf//////AAAOAA/gAAAAAAAAAAAAAAAAAEBQAAAAAf/////+MAAGAAHgHAAAAAAAAAAAAAAAACDfgAAAAH//////8AAHAACAAAAAAAAAAAAAAAAAABP/wAAAAH//////4AAFAAgADAAAAAAAAAAAAAAAAAP/4AAAAD//////4AABgAQABAAAAAAAAAAAAAAAAAP//gAAAA+D////wAAAAGYBwAAAAAAAAAAAAAAAAAH//wAAAAAA////wAAAADYDAAAAAAAAAAAAAAAAAAP//wAAAAAAf///AAAAABoPgQAAAAAAAAAAAAAAAAf//wAAAAAA///+AAAAAAwfuQAAAAAAAAAAAAAAAA///+AAAAAA///8AAAAAAYfASgAAAAAAAAAAAAAAA////AAAAAA///4AAAAAA8fYCYAAAAAAAAAAAAAAA////8AAAAAf//4AAAAAAODEh/AAAAAAAAAAAAAAA/////AAAAAP//4AAAAAAGAAAPgAAAAAAAAAAAAAAf////gAAAAP//wAAAAAADAABHwAAAAAAAAAAAAAAf////gAAAAH//wAAAAAAAOCAPYAAAAAAAAAAAAAAP////AAAAAH//wAAAAAAAACAAMAAAAAAAAAAAAAAP///+AAAAAH//4AAAAAAAAAEAAAAAAAAAAAAAAAAH///+AAAAAH//4AAAAAAAAAHhAAAAAAAAAAAAAAAH///8AAAAAP//4IAAAAAAAAvjAAAAAAAAAAAAAAAD///8AAAAAP//4cAAAAAAAB/jgAAAAAAAAAAAAAAA///8AAAAAP//h4AAAAAAAH/7gAAAAAAAAAAAAAAAf//8AAAAAP//B4AAAAAAAH//wAAAAAAAAAAAAAAAf//4AAAAAH/+AwIAAAAAAf//4AAAAAAAAAAAAAAAf//4AAAAAH//BwAAAAAAB///8AIAAAAAAAAAAAAAf//AAAAAAD//BwAAAAAAD///+AAAAAAAAAAAAAAAf/8AAAAAAD/+BgAAAAAAD////AAAAAAAAAAAAAAAf/8AAAAAAD/8AAAAAAAAH////AAAAAAAAAAAAAAAf/8AAAAAAD/8AAAAAAAAD////AAAAAAAAAAAAAAA//4AAAAAAB/4AAAAAAAAB////AAAAAAAAAAAAAAA//wAAAAAAA/wAAAAAAAAB////AAAAAAAAAAAAAAA//gAAAAAAA/gAAAAAAAAB/h//AAAAAAAAAAAAAAA//AAAAAAAA+AAAAAAAAAB8Av+AAAAAAAAAAAAAAA/8AAAAAAAAAAAAAAAAAAAAAP8AAQAAAAAAAAAAAB/8AAAAAAAAAAAAAAAAAAAAAH8AAIAAAAAAAAAAAB/4AAAAAAAAAAAAAAAAAAAAADQAAOAAAAAAAAAAAB/gAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAB+AAAAAAAAAAAAAAAAAAAAAAA4AAIAAAAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAAAAYAAwAAAAAAAAAAAB8AAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAD8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

type Vector = readonly [number, number, number];

interface GlobeLocation {
  id: string;
  label: string;
  lat: number;
  lng: number;
  /** Traffic here. Raising it sends a ripple across the land around it. */
  value: number;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

const toVector = (lat: number, lng: number): Vector => {
  const ring = Math.cos(toRadians(lat));
  return [
    ring * Math.sin(toRadians(lng)),
    Math.sin(toRadians(lat)),
    ring * Math.cos(toRadians(lng)),
  ];
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const angleBetween = (dots: Float32Array, index: number, to: Vector) =>
  Math.acos(
    clamp(
      (dots[index * 3] ?? 0) * to[0] +
        (dots[index * 3 + 1] ?? 0) * to[1] +
        (dots[index * 3 + 2] ?? 0) * to[2],
      -1,
      1
    )
  );

let landDots: Float32Array | undefined;

const getLandDots = () => {
  if (landDots) {
    return landDots;
  }
  const map = atob(LAND_MAP);
  const found: number[] = [];
  const golden = 180 * (3 - Math.sqrt(5));
  for (let index = 0; index < DOT_COUNT; index += 1) {
    const lat =
      (Math.asin(1 - (2 * (index + 0.5)) / DOT_COUNT) * 180) / Math.PI;
    const lng = ((index * golden) % 360) - 180;
    const row = Math.floor((90 - lat) / MAP_STEP);
    const cell = row * MAP_COLUMNS + Math.floor((lng + 180) / MAP_STEP);
    const isLand =
      row < MAP_ROWS &&
      Math.floor(
        (map.codePointAt(Math.floor(cell / 8)) ?? 0) / 2 ** (7 - (cell % 8))
      ) %
        2 ===
        1;
    if (isLand) {
      found.push(...toVector(lat, lng));
    }
  }
  landDots = new Float32Array(found);
  return landDots;
};

interface GlobeParts {
  canvas: HTMLCanvasElement;
  accent: HTMLElement;
  markers: Map<string, HTMLElement>;
  label: HTMLElement;
}

const createGlobe = ({ canvas, accent, markers, label }: GlobeParts) => {
  const context = canvas.getContext("2d");
  const dots = getLandDots();
  const count = dots.length / 3;
  const heat = new Float32Array(count);
  const targetHeat = new Float32Array(count);
  const yaw = motionValue(0);
  const tilt = motionValue(REST_TILT);
  const ripples: { start: number; angles: Float32Array }[] = [];

  let locations: GlobeLocation[] = [];
  let vectors = new Map<string, Vector>();
  let labelled: string | null = null;
  let size = 0;
  let spin = 0;
  let spinTarget = 0;
  let reduced = false;
  let visible = false;
  let warm = false;
  let frame = 0;
  let last = 0;

  const crestAt = (index: number, now: number) => {
    let crest = 0;
    for (const ripple of ripples) {
      const progress = (now - ripple.start) / (RIPPLE_SECONDS * 1000);
      const front = (1 - (1 - progress) ** 2) * RIPPLE_REACH;
      const gap = ((ripple.angles[index] ?? Math.PI) - front) / 0.035;
      if (progress < 1 && Math.abs(gap) < 3) {
        crest = Math.max(crest, Math.exp(-gap * gap) * (1 - progress));
      }
    }
    return crest;
  };

  const placeMarkers = (project: (...point: Vector) => Vector) => {
    for (const { id } of locations) {
      const vector = vectors.get(id);
      const marker = markers.get(id);
      if (!vector || !marker) {
        continue;
      }
      const [x, y, depth] = project(...vector);
      const shown = clamp((depth - 0.05) / 0.2, 0, 1);
      marker.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      marker.style.opacity = String(shown);
      marker.style.pointerEvents = shown > 0.5 ? "auto" : "none";
      marker.style.zIndex = String(Math.round(depth * 100) + 100);
      if (id === labelled) {
        label.style.transform = `translate(${x}px, ${y - 14}px) translate(${(-x / size) * 100}%, -100%)`;
        label.style.opacity = String(shown);
      }
    }
  };

  const draw = (now: number) => {
    if (!context || size === 0) {
      return;
    }
    const ratio = canvas.width / size;
    const radius = size * RADIUS;
    const centre = size / 2;
    const sinYaw = Math.sin(toRadians(yaw.get()));
    const cosYaw = Math.cos(toRadians(yaw.get()));
    const sinTilt = Math.sin(toRadians(tilt.get()));
    const cosTilt = Math.cos(toRadians(tilt.get()));
    const project = (...[x, y, z]: Vector): Vector => {
      const depth = z * cosYaw + x * sinYaw;
      return [
        centre + (x * cosYaw - z * sinYaw) * radius,
        centre - (y * cosTilt - depth * sinTilt) * radius,
        depth * cosTilt + y * sinTilt,
      ];
    };

    const land = Array.from({ length: LEVELS }, () => new Path2D());
    const hot = Array.from({ length: LEVELS }, () => new Path2D());
    const dotSize = radius * 0.0068;

    for (let index = 0; index < count; index += 1) {
      const [x, y, depth] = project(
        dots[index * 3] ?? 0,
        dots[index * 3 + 1] ?? 0,
        dots[index * 3 + 2] ?? 0
      );
      if (depth <= 0.02) {
        continue;
      }
      const glow = Math.max(heat[index] ?? 0, crestAt(index, now));
      const dot = dotSize * (0.55 + 0.45 * depth) * (1 + glow * 0.75);
      const shade = Math.min(LEVELS - 1, Math.floor(depth * LEVELS));
      const basePath = land[shade];
      basePath?.moveTo(x + dot, y);
      basePath?.arc(x, y, dot, 0, Math.PI * 2);
      if (glow > 0.04) {
        const strength = glow * (0.35 + 0.65 * depth);
        const hotPath =
          hot[Math.min(LEVELS - 1, Math.floor(strength * LEVELS))];
        hotPath?.moveTo(x + dot, y);
        hotPath?.arc(x, y, dot, 0, Math.PI * 2);
      }
    }

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, size, size);
    context.fillStyle = getComputedStyle(canvas).color;
    for (const [level, path] of land.entries()) {
      context.globalAlpha = 0.16 + 0.42 * ((level + 1) / LEVELS);
      context.fill(path);
    }
    context.fillStyle = getComputedStyle(accent).color;
    for (const [level, path] of hot.entries()) {
      context.globalAlpha = (level + 1) / LEVELS;
      context.fill(path);
    }

    placeMarkers(project);
  };

  const tick = (now: number) => {
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;

    const speed = reduced ? 0 : spinTarget;
    spin += (speed - spin) * Math.min(1, delta * 4);
    if (Math.abs(spin - speed) < 0.02) {
      spin = speed;
    }
    if (spin !== 0) {
      yaw.set(yaw.get() - spin * delta);
    }

    if (warm) {
      const ease = reduced ? 1 : Math.min(1, delta * 5);
      let widest = 0;
      for (let index = 0; index < count; index += 1) {
        const gap = (targetHeat[index] ?? 0) - (heat[index] ?? 0);
        heat[index] = (heat[index] ?? 0) + gap * ease;
        widest = Math.max(widest, Math.abs(gap));
      }
      warm = widest > 0.005;
    }

    while (ripples[0] && now - ripples[0].start >= RIPPLE_SECONDS * 1000) {
      ripples.shift();
    }

    draw(now);
    return spin !== 0 || speed !== 0 || warm || ripples.length > 0;
  };

  const schedule = () => {
    if (frame === 0 && visible) {
      if (performance.now() - last > 100) {
        last = performance.now();
      }
      frame = requestAnimationFrame((now) => {
        frame = 0;
        if (tick(now)) {
          schedule();
        }
      });
    }
  };

  const stopTurning = () => {
    yaw.stop();
    tilt.stop();
  };

  const unsubscribe = [yaw.on("change", schedule), tilt.on("change", schedule)];

  const resize = new ResizeObserver(([entry]) => {
    size = entry?.contentRect.width ?? 0;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * ratio);
    canvas.height = Math.round(size * ratio);
    draw(performance.now());
  });
  resize.observe(canvas);

  const sight = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    if (visible) {
      schedule();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  sight.observe(canvas);

  const theme = new MutationObserver(() => draw(performance.now()));
  theme.observe(document.documentElement, {
    attributeFilter: ["class", "data-theme", "style"],
    attributes: true,
  });

  return {
    destroy: () => {
      cancelAnimationFrame(frame);
      stopTurning();
      for (const stop of unsubscribe) {
        stop();
      }
      resize.disconnect();
      sight.disconnect();
      theme.disconnect();
    },
    drag: (x: number, y: number) => {
      const perPixel = 180 / (Math.PI * Math.max(1, size * RADIUS));
      yaw.set(yaw.get() - x * perPixel);
      tilt.set(clamp(tilt.get() + y * perPixel, -MAX_TILT, MAX_TILT));
    },
    face: (id: string, instant = false) => {
      const place = locations.find((location) => location.id === id);
      if (!place) {
        return;
      }
      const nearest =
        place.lng + 360 * Math.round((yaw.get() - place.lng) / 360);
      const lift = clamp(place.lat - 8, -MAX_TILT, MAX_TILT);
      spin = 0;
      stopTurning();
      if (reduced || instant) {
        yaw.set(nearest);
        tilt.set(lift);
        return;
      }
      animate(yaw, nearest, TURN);
      animate(tilt, lift, TURN);
    },
    grab: () => {
      spin = 0;
      stopTurning();
    },
    release: () => {
      if (reduced) {
        return;
      }
      animate(yaw, yaw.get(), {
        power: 0.25,
        timeConstant: 260,
        type: "inertia",
        velocity: clamp(yaw.getVelocity(), -400, 400),
      });
    },
    setLabelled: (id: string | null) => {
      labelled = id;
      draw(performance.now());
    },
    setLocations: (next: GlobeLocation[]) => {
      const before = new Map(locations.map(({ id, value }) => [id, value]));
      locations = next;
      vectors = new Map(
        next.map(({ id, lat, lng }) => [id, toVector(lat, lng)])
      );
      const peak = Math.max(1, ...next.map(({ value }) => value));
      targetHeat.fill(0);
      for (const { id, value } of next) {
        const vector = vectors.get(id);
        if (!vector || value <= 0) {
          continue;
        }
        const share = Math.sqrt(value / peak);
        const spread = 0.05 + 0.13 * share;
        const previous = before.get(id);
        const rippling =
          !reduced && visible && previous !== undefined && value > previous;
        const angles = new Float32Array(rippling ? count : 0);
        for (let index = 0; index < count; index += 1) {
          const angle = angleBetween(dots, index, vector);
          const warmth = share * Math.exp(-((angle / spread) ** 2));
          targetHeat[index] = Math.max(targetHeat[index] ?? 0, warmth);
          if (rippling) {
            angles[index] = angle;
          }
        }
        if (rippling) {
          ripples.push({ angles, start: performance.now() });
          ripples.splice(0, ripples.length - MAX_RIPPLES);
        }
      }
      warm = true;
      draw(performance.now());
      schedule();
    },
    setReduced: (next: boolean) => {
      reduced = next;
      schedule();
    },
    setSpin: (next: number) => {
      spinTarget = next;
      schedule();
    },
    start: (lat: number, lng: number) => {
      yaw.jump(lng);
      tilt.jump(clamp(lat, -MAX_TILT, MAX_TILT));
    },
  };
};

type Globe = ReturnType<typeof createGlobe>;

type TrafficGlobeProps = Omit<
  React.ComponentProps<"div">,
  "children" | "defaultValue" | "onChange"
> & {
  locations: GlobeLocation[];
  /** Id of the selected location. The globe turns to face it. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Formats the number in the label and for screen readers. */
  formatValue?: (value: number) => string;
  /** Idle rotation in degrees per second; 0 keeps it still. */
  speed?: number;
  /** Point facing the viewer at first, as `[lat, lng]`. */
  center?: readonly [lat: number, lng: number];
};

const formatNumber = (value: number) => value.toLocaleString("en-US");

const DEFAULT_CENTER = [REST_TILT, 10] as const;

const TrafficGlobe = ({
  locations,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  formatValue = formatNumber,
  speed = 6,
  center = DEFAULT_CENTER,
  className,
  "aria-label": ariaLabel = "Traffic by location",
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onPointerEnter,
  onPointerLeave,
  onClickCapture,
  onKeyDown,
  ...props
}: TrafficGlobeProps) => {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp === undefined ? uncontrolled : valueProp;
  const [peeked, setPeeked] = React.useState<string | null>(null);
  const [resting, setResting] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const reduceMotion = useReducedMotion() ?? false;

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const accentRef = React.useRef<HTMLSpanElement>(null);
  const labelRef = React.useRef<HTMLDivElement>(null);
  const markersRef = React.useRef(new Map<string, HTMLElement>());
  const globeRef = React.useRef<Globe | null>(null);
  const placedRef = React.useRef(false);
  const dragRef = React.useRef({ id: -1, moved: false, x: 0, y: 0 });

  const peak = Math.max(1, ...locations.map((location) => location.value));
  const shown =
    locations.find(({ id }) => id === peeked) ??
    locations.find(({ id }) => id === value);
  const shownId = shown?.id ?? null;
  const [centerLat, centerLng] = center;

  React.useEffect(() => {
    if (!canvasRef.current || !accentRef.current || !labelRef.current) {
      return;
    }
    const globe = createGlobe({
      accent: accentRef.current,
      canvas: canvasRef.current,
      label: labelRef.current,
      markers: markersRef.current,
    });
    globeRef.current = globe;
    placedRef.current = false;
    return () => {
      globe.destroy();
      globeRef.current = null;
    };
  }, []);

  React.useEffect(() => {
    globeRef.current?.start(centerLat, centerLng);
  }, [centerLat, centerLng]);

  React.useEffect(() => {
    globeRef.current?.setReduced(reduceMotion);
  }, [reduceMotion]);

  React.useEffect(() => {
    globeRef.current?.setLocations(locations);
  }, [locations]);

  React.useEffect(() => {
    if (value !== null) {
      globeRef.current?.face(value, !placedRef.current);
    }
    placedRef.current = true;
  }, [value]);

  React.useEffect(() => {
    globeRef.current?.setLabelled(shownId);
  }, [shownId]);

  const still = resting || dragging || shownId !== null;
  React.useEffect(() => {
    globeRef.current?.setSpin(still ? 0 : speed);
  }, [still, speed]);

  const select = (next: string | null) => {
    if (next === value) {
      return;
    }
    setUncontrolled(next);
    onValueChange?.(next);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.id !== event.pointerId) {
      return;
    }
    dragRef.current.id = -1;
    if (dragRef.current.moved) {
      setDragging(false);
      globeRef.current?.release();
    }
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        role="group"
        aria-label={ariaLabel}
        data-slot="traffic-globe"
        data-dragging={dragging || undefined}
        className={cn(
          "text-foreground relative aspect-square w-full cursor-grab touch-pan-y isolate select-none [--globe-accent:var(--chart-2)] data-[dragging]:cursor-grabbing",
          className
        )}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (event.button === 0 && dragRef.current.id === -1) {
            dragRef.current = {
              id: event.pointerId,
              moved: false,
              x: event.clientX,
              y: event.clientY,
            };
          }
        }}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          const drag = dragRef.current;
          if (drag.id !== event.pointerId) {
            return;
          }
          const x = event.clientX - drag.x;
          const y = event.clientY - drag.y;
          if (!drag.moved) {
            if (Math.hypot(x, y) < DRAG_SLOP) {
              return;
            }
            drag.moved = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
            globeRef.current?.grab();
          }
          drag.x = event.clientX;
          drag.y = event.clientY;
          globeRef.current?.drag(x, y);
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          endDrag(event);
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          endDrag(event);
        }}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          setResting(event.pointerType === "mouse");
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          setResting(false);
          if (!dragRef.current.moved) {
            dragRef.current.id = -1;
          }
        }}
        onClickCapture={(event) => {
          onClickCapture?.(event);
          if (dragRef.current.moved) {
            dragRef.current.moved = false;
            event.stopPropagation();
          }
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key === "Escape" && value !== null) {
            event.stopPropagation();
            select(null);
          }
        }}
        {...props}
      >
        <div
          aria-hidden="true"
          data-slot="traffic-globe-sphere"
          className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_50%_38%,transparent_45%,color-mix(in_oklab,var(--foreground)_7%,transparent)_100%)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_6%,transparent)]"
        />
        <span
          ref={accentRef}
          hidden
          aria-hidden="true"
          className="text-(--globe-accent)"
        />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          data-slot="traffic-globe-canvas"
          className="absolute inset-0 size-full"
        />
        {locations.map((location) => {
          const selected = location.id === value;
          const dot = 5 + 5 * Math.sqrt(Math.max(0, location.value) / peak);
          return (
            <button
              key={location.id}
              ref={(node) => {
                const markers = markersRef.current;
                if (node) {
                  markers.set(location.id, node);
                }
                return () => {
                  markers.delete(location.id);
                };
              }}
              type="button"
              aria-pressed={selected}
              aria-label={`${location.label}, ${formatValue(location.value)}`}
              data-slot="traffic-globe-marker"
              className="group/marker focus-visible:ring-ring/50 absolute top-0 left-0 flex size-6 cursor-pointer items-center justify-center rounded-full opacity-0 outline-none focus-visible:ring-[3px]"
              onClick={() => select(selected ? null : location.id)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  setPeeked(location.id);
                }
              }}
              onPointerLeave={() => setPeeked(null)}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  setPeeked(location.id);
                  globeRef.current?.face(location.id);
                }
              }}
              onBlur={() => setPeeked(null)}
            >
              <span
                className="ring-background rounded-full bg-(--globe-accent) ring-2 transition-[width,height,scale] duration-300 group-hover/marker:scale-125 group-aria-pressed/marker:scale-140 motion-reduce:transition-none"
                style={{ height: dot, width: dot }}
              />
            </button>
          );
        })}
        <div
          ref={labelRef}
          aria-hidden="true"
          data-slot="traffic-globe-label"
          className="pointer-events-none absolute top-0 left-0 z-[300] w-max"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {shown && (
              <motion.div
                key={shown.id}
                initial={{ filter: "blur(4px)", opacity: 0, scale: 0.9, y: 6 }}
                animate={{ filter: "blur(0px)", opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                className="border-border/60 bg-popover text-popover-foreground flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs whitespace-nowrap shadow-[0_4px_16px_rgb(0_0_0/0.1)] dark:border-white/[0.08]"
              >
                <span className="text-muted-foreground">{shown.label}</span>
                <span className="font-medium tabular-nums">
                  {formatValue(shown.value)}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
};

export { TrafficGlobe };
export type { GlobeLocation, TrafficGlobeProps };
