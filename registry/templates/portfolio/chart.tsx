"use client";

import { SailboatIcon } from "lucide-react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PHOTOS } from "@/registry/templates/portfolio/data";
import type { Photo } from "@/registry/templates/portfolio/data";
import {
  FOCUS,
  PortfolioLink,
  SPRING,
} from "@/registry/templates/portfolio/layout";
import { Develop } from "@/registry/templates/portfolio/photo";
import { createProgram } from "@/registry/templates/portfolio/tide";

const CONTOURS = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float ratio;
uniform float time;
uniform float offset;
uniform vec2 pointer;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  float near = exp(-dot(p - pointer, p - pointer) / 16000.0);
  p.x += offset;
  vec2 q = p * 0.0032;
  float depth = noise(q + time * 0.012) * 0.7 + noise(q * 2.1 - time * 0.016 + 4.0) * 0.3;
  depth += near * 0.09;
  float bands = depth * 15.0;
  float width = fwidth(bands);
  float line = 1.0 - smoothstep(width * 0.6, width * 1.6, abs(fract(bands) - 0.5));
  float major = step(mod(floor(bands), 5.0), 0.5);
  float tint = 0.05 + 0.24 * smoothstep(0.3, 0.75, floor(bands + 0.5) / 15.0);
  float alpha = max(tint, line * mix(0.42, 0.9, major));
  color = vec4(vec3(0.07, 0.47, 0.56) * alpha, alpha);
}`;

/** Depth contours that drift slowly and swell under the pointer. */
const Contours = ({
  scroller,
}: {
  scroller: React.RefObject<HTMLDivElement | null>;
}) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const canvas = ref.current;
    const area = scroller.current;
    const gl = canvas?.getContext("webgl2", { antialias: false });
    const program = gl && createProgram(gl, CONTOURS);
    if (!canvas || !area || !gl || !program) {
      return;
    }
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = {
      offset: uniform("offset"),
      pointer: uniform("pointer"),
      ratio: uniform("ratio"),
      size: uniform("size"),
      time: uniform("time"),
    };
    const ratio = Math.min(devicePixelRatio, 1.5);
    const goal = { x: -999, y: -999 };
    const pointer = { ...goal };
    let frame = 0;

    const draw = (now: number) => {
      pointer.x += (goal.x - pointer.x) * 0.12;
      pointer.y += (goal.y - pointer.y) * 0.12;
      gl.uniform1f(uniforms.time, reduced ? 0 : now / 1000);
      gl.uniform1f(uniforms.offset, area.scrollLeft);
      gl.uniform2f(uniforms.pointer, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced) {
        frame = requestAnimationFrame(draw);
      }
    };
    const redraw = () => reduced && draw(0);
    const onMove = (event: PointerEvent) => {
      const box = area.getBoundingClientRect();
      goal.x = event.clientX - box.left;
      goal.y = event.clientY - box.top;
    };
    const sizes = new ResizeObserver(() => {
      const { clientHeight, clientWidth } = area;
      canvas.width = Math.round(clientWidth * ratio);
      canvas.height = Math.round(clientHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.size, clientWidth, clientHeight);
      gl.uniform1f(uniforms.ratio, ratio);
      redraw();
    });
    const views = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !reduced) {
        frame = requestAnimationFrame(draw);
      }
    });
    sizes.observe(area);
    views.observe(area);
    area.addEventListener("pointermove", onMove);
    area.addEventListener("scroll", redraw);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("scroll", redraw);
    };
  }, [reduced, scroller]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
};

/** Lets a mouse drag the scroller, with a little glide. Touch and keys scroll it natively. */
const useDragScroll = (ref: React.RefObject<HTMLDivElement | null>) => {
  React.useEffect(() => {
    const area = ref.current;
    if (!area) {
      return;
    }
    let from: { left: number; x: number } | null = null;
    let dragging = false;
    let speed = 0;
    let last = 0;
    let frame = 0;

    const glide = () => {
      speed *= 0.94;
      area.scrollLeft -= speed;
      if (Math.abs(speed) > 0.4) {
        frame = requestAnimationFrame(glide);
      }
    };
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button === 0) {
        cancelAnimationFrame(frame);
        from = { left: area.scrollLeft, x: event.clientX };
        last = event.clientX;
        speed = 0;
      }
    };
    const onMove = (event: PointerEvent) => {
      if (!from) {
        return;
      }
      const moved = event.clientX - from.x;
      if (!dragging && Math.abs(moved) > 5) {
        dragging = true;
        // Captured, so letting go over a photo doesn't open it.
        area.setPointerCapture(event.pointerId);
      }
      if (dragging) {
        speed = event.clientX - last;
        last = event.clientX;
        area.scrollLeft = from.left - moved;
      }
    };
    const onUp = () => {
      if (dragging) {
        frame = requestAnimationFrame(glide);
      }
      from = null;
      dragging = false;
    };
    const onDragStart = (event: DragEvent) => event.preventDefault();

    area.addEventListener("pointerdown", onDown);
    area.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    area.addEventListener("pointercancel", onUp);
    area.addEventListener("dragstart", onDragStart);
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener("pointerdown", onDown);
      area.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      area.removeEventListener("pointercancel", onUp);
      area.removeEventListener("dragstart", onDragStart);
    };
  }, [ref]);
};

const STOPS = PHOTOS.map(({ chart }) => ({
  x: chart.left + chart.width / 2,
  y: chart.top - 2.5,
}));
const [FIRST] = STOPS;
const LAST = STOPS.at(-1) ?? FIRST;
const ROUTE = STOPS.map(
  ({ x, y }, index) => `${index ? "L" : "M"}${x} ${y}`
).join(" ");

/** Every photo pinned to a sea chart. A boat follows the route as you move along it. */
export const Chart = ({ photos }: { photos: Photo[] }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  const { scrollXProgress } = useScroll({ axis: "x", container: ref });
  const boatX = useTransform(
    scrollXProgress,
    (progress) => FIRST.x + (LAST.x - FIRST.x) * progress
  );
  const boatY = useTransform(
    boatX,
    STOPS.map(({ x }) => x),
    STOPS.map(({ y }) => y)
  );
  const left = useTransform(boatX, (value) => `${value}%`);
  const top = useTransform(boatY, (value) => `${value}%`);
  const shown = new Set(photos.map(({ id }) => id));

  return (
    <div className="border-border relative h-[82svh] min-h-[32rem] border-y">
      <Contours scroller={ref} />
      <div
        ref={ref}
        role="group"
        aria-label="Chart of every photo"
        className="absolute inset-0 cursor-grab overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] active:cursor-grabbing"
      >
        <ul className="relative h-full w-[320svh] min-w-[102rem] select-none">
          <li aria-hidden className="pointer-events-none absolute inset-0">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="size-full"
            >
              <motion.path
                d={ROUTE}
                fill="none"
                stroke="#d8432b"
                strokeWidth={1.5}
                strokeDasharray="7 7"
                vectorEffect="non-scaling-stroke"
                animate={{ strokeDashoffset: [0, -28] }}
                transition={{
                  duration: 2.4,
                  ease: "linear",
                  repeat: Number.POSITIVE_INFINITY,
                }}
              />
            </svg>
          </li>
          {PHOTOS.map((photo, index) => (
            <motion.li
              key={photo.id}
              inert={!shown.has(photo.id)}
              animate={{ opacity: shown.has(photo.id) ? 1 : 0.12 }}
              className="absolute"
              style={{
                left: `${photo.chart.left}%`,
                top: `${photo.chart.top}%`,
                width: `${photo.chart.width}%`,
              }}
            >
              <motion.div
                initial={{ rotate: index % 2 ? 1.6 : -1.4 }}
                whileHover={{ rotate: 0, scale: 1.05, y: -6 }}
                transition={SPRING}
              >
                <PortfolioLink
                  page={`work/${photo.series}`}
                  className={cn(
                    "block bg-white p-2 pb-1.5 text-neutral-900 shadow-[0_1px_2px_rgb(0_0_0/0.2),0_14px_30px_-10px_rgb(4_43_69/0.45)]",
                    FOCUS
                  )}
                >
                  <span
                    className="block overflow-hidden bg-neutral-200"
                    style={{ aspectRatio: photo.ratio }}
                  >
                    <Develop>
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        draggable={false}
                        className="size-full object-cover"
                      />
                    </Develop>
                  </span>
                  <span className="flex items-baseline justify-between gap-2 pt-1.5 text-sm">
                    <span className="truncate">{photo.title}</span>
                    <span className="text-xs text-neutral-500 tabular-nums">
                      {photo.year}
                    </span>
                  </span>
                </PortfolioLink>
              </motion.div>
              <span className="mt-2 block font-mono text-[0.7rem] whitespace-pre text-[#0e5a6b] dark:text-[#8fd3dc]">
                {photo.coordinates}
              </span>
            </motion.li>
          ))}
          <motion.li
            aria-hidden
            style={{ left, top }}
            className="pointer-events-none absolute z-10"
          >
            <motion.span
              animate={{ rotate: [-7, 7, -7], y: [0, -3, 0] }}
              transition={{
                duration: 3.2,
                ease: "easeInOut",
                repeat: Number.POSITIVE_INFINITY,
              }}
              className="absolute grid size-10 -translate-1/2 place-items-center rounded-full bg-[#d8432b] text-white shadow-lg"
            >
              <SailboatIcon className="size-5" />
            </motion.span>
          </motion.li>
        </ul>
      </div>
    </div>
  );
};
