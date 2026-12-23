"use client";

import { cancelFrame, frame, useReducedMotion } from "motion/react";
import type { FrameData } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const PAD = 0.5;
const SEGMENTS = 9;
const KINDS = ["reach", "spike", "bridge", "reach", "spike"] as const;

interface Point {
  x: number;
  y: number;
}

interface EdgePoint extends Point {
  glyph: number;
  nx: number;
  ny: number;
  phase: number;
}

interface Tendril {
  kind: (typeof KINDS)[number];
  from: EdgePoint | null;
  to: EdgePoint | null;
  bow: number;
  growth: number;
  length: number;
  life: number;
  phase: number;
  velocity: number;
  wait: number;
}

interface Symbiote {
  destroy: () => void;
  move: (clientX: number, clientY: number) => void;
  release: () => void;
}

interface SymbioteParts {
  goo: SVGPathElement;
  label: HTMLElement;
  layer: HTMLElement;
  reach: number;
  root: HTMLElement;
  tendrils: number;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Points along the outline of every letter, with the direction facing out. */
const traceLetters = (root: HTMLElement, label: HTMLElement) => {
  const style = getComputedStyle(label);
  const em = Number.parseFloat(style.fontSize);
  const pad = em * PAD;
  const bounds = root.getBoundingClientRect();
  const width = Math.ceil(bounds.width + pad * 2);
  const height = Math.ceil(bounds.height + pad * 2);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const node = label.firstChild;
  const points: EdgePoint[] = [];
  if (!context || !node) {
    return { em, points };
  }

  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const ascent = context.measureText("x").fontBoundingBoxAscent;
  const range = document.createRange();
  const glyphs: { left: number; right: number; top: number; bottom: number }[] =
    [];
  let offset = 0;
  for (const letter of node.textContent ?? "") {
    range.setStart(node, offset);
    offset += letter.length;
    range.setEnd(node, offset);
    const rect = range.getBoundingClientRect();
    if (letter.trim() && rect.width > 0) {
      const left = rect.left - bounds.left + pad;
      const top = rect.top - bounds.top + pad;
      context.fillText(
        style.textTransform === "uppercase" ? letter.toUpperCase() : letter,
        left,
        top + ascent
      );
      glyphs.push({
        bottom: top + rect.height,
        left,
        right: left + rect.width,
        top,
      });
    }
  }

  const { data } = context.getImageData(0, 0, width, height);
  const alpha = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height
      ? 0
      : data[(y * width + x) * 4 + 3];
  const cell = Math.max(3, em * 0.075);
  const taken = new Set<string>();
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const onEdge =
        alpha(x, y) > 127 &&
        (alpha(x - 1, y) <= 127 ||
          alpha(x + 1, y) <= 127 ||
          alpha(x, y - 1) <= 127 ||
          alpha(x, y + 1) <= 127);
      const key = `${Math.floor(x / cell)}:${Math.floor(y / cell)}`;
      if (onEdge && !taken.has(key)) {
        taken.add(key);
        const nx = alpha(x - 3, y) - alpha(x + 3, y);
        const ny = alpha(x, y - 3) - alpha(x, y + 3);
        const size = Math.hypot(nx, ny) || 1;
        points.push({
          glyph: glyphs.findIndex(
            (box) =>
              x >= box.left && x < box.right && y >= box.top && y < box.bottom
          ),
          nx: nx / size,
          ny: ny / size,
          phase: Math.random() * Math.PI * 2,
          x,
          y,
        });
      }
    }
  }
  return { em, points };
};

const round = (value: number) => Math.round(value * 10) / 10;

const circle = (x: number, y: number, r: number) => {
  const size = round(r);
  return `M${round(x - r)} ${round(y)}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0 ${size * -2} 0`;
};

const strand = (
  from: Point,
  control: Point,
  to: Point,
  halfWidth: (t: number) => number
) => {
  const near: string[] = [];
  const far: string[] = [];
  for (let step = 0; step <= SEGMENTS; step += 1) {
    const t = step / SEGMENTS;
    const s = 1 - t;
    const x = s * s * from.x + 2 * s * t * control.x + t * t * to.x;
    const y = s * s * from.y + 2 * s * t * control.y + t * t * to.y;
    const dx = s * (control.x - from.x) + t * (to.x - control.x);
    const dy = s * (control.y - from.y) + t * (to.y - control.y);
    const scale = halfWidth(t) / (Math.hypot(dx, dy) || 1);
    near.push(`${round(x - dy * scale)} ${round(y + dx * scale)}`);
    far.push(`${round(x + dy * scale)} ${round(y - dx * scale)}`);
  }
  return `M${near.join("L")}L${far.toReversed().join("L")}Z`;
};

const createSymbiote = ({
  goo,
  label,
  layer,
  reach,
  root,
  tendrils: count,
}: SymbioteParts): Symbiote => {
  let em = 0;
  let points: EdgePoint[] = [];
  let awake = false;
  let hovering = false;
  let spread = 0;
  let time = 0;
  const pointer = { x: 0, y: 0 };
  const head = { vx: 0, vy: 0, x: 0, y: 0 };
  const tendrils: Tendril[] = Array.from({ length: count }, (_, index) => ({
    bow: 0,
    from: null,
    growth: 0,
    kind: KINDS[index % KINDS.length],
    length: 0,
    life: 0,
    phase: 0,
    to: null,
    velocity: 0,
    wait: 0,
  }));

  const spawn = (tendril: Tendril, nearby: EdgePoint[]) => {
    tendril.wait = random(0.03, 0.2);
    const options = Array.from({ length: 6 }, () => pick(nearby));
    const [from] =
      tendril.kind === "reach"
        ? options.toSorted((a, b) => distance(a, head) - distance(b, head))
        : options;
    if (tendril.kind === "bridge") {
      const others = nearby.filter((point) => {
        const gap = distance(point, from);
        return point.glyph !== from.glyph && gap > em * 0.12 && gap < em * 0.65;
      });
      if (others.length === 0) {
        return;
      }
      tendril.to = pick(others);
    }
    tendril.from = from;
    tendril.bow = random(-0.28, 0.28);
    tendril.length = random(0.14, 0.32) * em;
    tendril.life = tendril.kind === "reach" ? random(1, 2.6) : random(0.5, 1.6);
    tendril.phase = random(0, Math.PI * 2);
    tendril.velocity = 0;
  };

  const tipOf = (tendril: Tendril, from: EdgePoint): Point => {
    if (tendril.kind === "bridge" && tendril.to) {
      return tendril.to;
    }
    if (tendril.kind === "reach") {
      return {
        x: head.x + Math.cos(tendril.phase) * em * 0.04,
        y: head.y + Math.sin(tendril.phase) * em * 0.04,
      };
    }
    const angle =
      Math.atan2(from.ny, from.nx) + Math.sin(time * 5 + tendril.phase) * 0.45;
    return {
      x: from.x + Math.cos(angle) * tendril.length,
      y: from.y + Math.sin(angle) * tendril.length,
    };
  };

  const drawTendril = (tendril: Tendril, from: EdgePoint) => {
    const { bow, growth, kind, phase } = tendril;
    const tip = tipOf(tendril, from);
    const end = {
      x: from.x + (tip.x - from.x) * growth,
      y: from.y + (tip.y - from.y) * growth,
    };
    const curl = bow + Math.sin(time * 4 + phase) * 0.14;
    const control = {
      x: (from.x + end.x) / 2 - (end.y - from.y) * curl,
      y: (from.y + end.y) / 2 + (end.x - from.x) * curl,
    };
    const stretch = distance(from, end) / em;
    const core = 0.03 / (1 + stretch * 0.9);
    const grip = kind === "spike" ? 0 : 0.035 * Math.max(0, growth - 0.7);
    const pulse = (time * 1.1 + phase) % 1.6;
    const body = strand(from, control, end, (t) => {
      const base = 0.05 * (1 - t) ** 3;
      const taper = kind === "spike" ? 1 - t * 0.75 : 1;
      const bulge = 0.014 * Math.exp(-((t - pulse) ** 2) / 0.008);
      return (
        em *
        Math.min(1, growth * 2) *
        (base + core * taper + bulge + grip * t ** 4)
      );
    });
    return body;
  };

  const updateTendril = (
    tendril: Tendril,
    nearby: EdgePoint[],
    delta: number
  ) => {
    if (!tendril.from) {
      tendril.wait -= delta;
      if (hovering && tendril.wait <= 0 && nearby.length > 0) {
        spawn(tendril, nearby);
      }
      return;
    }
    tendril.life -= delta;
    const holding =
      hovering &&
      tendril.life > 0 &&
      distance(tendril.from, head) < em * reach * 1.25;
    const stiffness = holding ? 240 : 170;
    const damping = holding ? 20 : 27;
    tendril.velocity +=
      ((holding ? 1 : 0) - tendril.growth) * stiffness * delta -
      tendril.velocity * damping * delta;
    tendril.growth = Math.max(0, tendril.growth + tendril.velocity * delta);
    if (!holding && tendril.growth < 0.03) {
      tendril.from = null;
      tendril.growth = 0;
      tendril.velocity = 0;
    }
  };

  const tick = ({ delta: elapsed }: FrameData) => {
    const delta = Math.min(elapsed, 32) / 1000;
    time += delta;
    spread += ((hovering ? 1 : 0) - spread) * (1 - Math.exp(-delta * 7));
    head.vx += (pointer.x - head.x) * 260 * delta - head.vx * 26 * delta;
    head.vy += (pointer.y - head.y) * 260 * delta - head.vy * 26 * delta;
    head.x += head.vx * delta;
    head.y += head.vy * delta;

    const radius = em * reach * spread;
    const nearby = points.filter((point) => distance(point, head) < radius);
    let path = "";
    for (const point of nearby) {
      const falloff = 1 - (distance(point, head) / radius) ** 2;
      const crawl =
        0.6 +
        0.4 * Math.sin(time * 3.2 + point.phase + (point.x + point.y) / em);
      const size = em * 0.062 * falloff * crawl;
      if (size > 0.8) {
        path += circle(point.x, point.y, size);
      }
    }

    let attached = 0;
    let alive = false;
    for (const tendril of tendrils) {
      updateTendril(tendril, nearby, delta);
      if (tendril.from) {
        alive = true;
        path += drawTendril(tendril, tendril.from);
        attached += tendril.kind === "reach" ? Math.min(1, tendril.growth) : 0;
      }
    }
    if (attached > 0.5) {
      path += circle(
        head.x,
        head.y,
        em * Math.min(0.075, 0.02 + attached * 0.012)
      );
    }

    goo.setAttribute("d", path);
    const fade = em * reach * 1.4 * Math.sqrt(spread);
    const mask = `radial-gradient(circle ${fade.toFixed(1)}px at ${head.x.toFixed(1)}px ${head.y.toFixed(1)}px, #000 65%, transparent)`;
    layer.style.maskImage = mask;
    layer.style.webkitMaskImage = mask;

    if (!hovering && !alive && spread < 0.02) {
      awake = false;
      spread = 0;
      goo.setAttribute("d", "");
      layer.style.visibility = "hidden";
      cancelFrame(tick);
    }
  };

  return {
    destroy: () => cancelFrame(tick),
    move: (clientX, clientY) => {
      if (!awake) {
        ({ em, points } = traceLetters(root, label));
      }
      const bounds = root.getBoundingClientRect();
      pointer.x = clientX - bounds.left + em * PAD;
      pointer.y = clientY - bounds.top + em * PAD;
      hovering = true;
      if (!awake) {
        awake = true;
        head.x = pointer.x;
        head.y = pointer.y;
        head.vx = 0;
        head.vy = 0;
        layer.style.visibility = "visible";
        frame.update(tick, true);
      }
    },
    release: () => {
      hovering = false;
    },
  };
};

type SymbioteTextProps = Omit<React.ComponentProps<"span">, "children"> & {
  children: string;
  /** How far from the pointer the letters are infected, in em. */
  reach?: number;
  /** How many tendrils can be out at once. */
  tendrils?: number;
};

const SymbioteText = ({
  children,
  reach = 0.95,
  tendrils = 22,
  className,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerCancel,
  ...props
}: SymbioteTextProps) => {
  const filterId = `symbiote-${React.useId().replaceAll(/\W/gu, "")}`;
  const reducedMotion = useReducedMotion();
  const rootRef = React.useRef<HTMLSpanElement>(null);
  const labelRef = React.useRef<HTMLSpanElement>(null);
  const layerRef = React.useRef<HTMLSpanElement>(null);
  const gooRef = React.useRef<SVGPathElement>(null);
  const symbiote = React.useRef<Symbiote | null>(null);

  React.useEffect(() => {
    const root = rootRef.current;
    const label = labelRef.current;
    const layer = layerRef.current;
    const goo = gooRef.current;
    if (reducedMotion || !root || !label || !layer || !goo) {
      return;
    }
    const creature = createSymbiote({
      goo,
      label,
      layer,
      reach,
      root,
      tendrils,
    });
    symbiote.current = creature;
    return () => {
      creature.destroy();
      symbiote.current = null;
      goo.setAttribute("d", "");
      layer.style.visibility = "hidden";
    };
  }, [children, reach, reducedMotion, tendrils]);

  return (
    <span
      ref={rootRef}
      data-slot="symbiote-text"
      className={cn("relative inline-block", className)}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        symbiote.current?.move(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        symbiote.current?.move(event.clientX, event.clientY);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        symbiote.current?.release();
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        symbiote.current?.release();
      }}
      {...props}
    >
      <span ref={labelRef} data-slot="symbiote-text-label">
        {children}
      </span>
      <span
        ref={layerRef}
        aria-hidden="true"
        data-slot="symbiote-text-goo"
        className="invisible pointer-events-none absolute -inset-[0.5em] select-none"
        style={{ filter: `url(#${filterId})` }}
      >
        <span className="absolute inset-0 p-[0.5em]">{children}</span>
        <svg className="absolute inset-0 size-full">
          <path ref={gooRef} fill="currentColor" />
        </svg>
      </span>
      <svg aria-hidden="true" className="absolute size-0">
        <filter
          id={filterId}
          x="0"
          y="0"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="1.6" />
          <feColorMatrix
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 9 -2.8"
            result="goo"
          />
          <feGaussianBlur in="goo" stdDeviation="2" />
          <feColorMatrix
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 8 -6.4"
            result="core"
          />
          <feOffset in="core" dx="1.6" dy="2.2" result="shifted" />
          <feComposite in="core" in2="shifted" operator="out" result="shine" />
          <feFlood floodColor="var(--background)" floodOpacity="0.8" />
          <feComposite in2="shine" operator="in" result="sheen" />
          <feMerge>
            <feMergeNode in="goo" />
            <feMergeNode in="sheen" />
          </feMerge>
        </filter>
      </svg>
    </span>
  );
};

export { SymbioteText };
export type { SymbioteTextProps };
