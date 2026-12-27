"use client";

import {
  MotionConfig,
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { damping: 24, stiffness: 170, type: "spring" } as const;
const DRAW = { duration: 0.5, ease: [0.3, 0, 0.2, 1] } as const;
const REACH = 1.3;
const LOUPE = 0.14;
const CALLOUT_GAP = 88;

interface SpecScanItem {
  id: string;
  /** 0 to 1 across the picture. */
  x: number;
  /** 0 to 1 down the picture. */
  y: number;
  label: string;
  /** Shown large. Its digits spin into place when the scan reaches it. */
  value: string;
  /** Loupe radius, as a share of the picture's width. */
  radius?: number;
}

interface Frame {
  left: number;
  top: number;
  width: number;
  height: number;
  stage: number;
}

interface PrintState {
  scan: number;
  dot: number;
  ink: number[];
  accent: number[];
  loupe: number[];
  pointer: number[];
}

const VERTEX = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform vec4 uCrop, uFrame, uLoupe;
uniform vec2 uGrid, uView;
uniform vec3 uInk, uAccent, uPointer;
uniform float uDot, uScan, uLod;
out vec4 vColor;
out float vSize;
float noise(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
void main() {
  vec2 cell = vec2(float(gl_VertexID % int(uGrid.x)), float(gl_VertexID / int(uGrid.x)));
  vec2 spot = vec2(cell.x + 0.25 + 0.5 * mod(cell.y, 2.0), (cell.y + 0.5) * 0.866) * uDot;
  vec2 uv = spot / uFrame.zw;
  vec4 photo = textureLod(uPhoto, uCrop.xy + uv * uCrop.zw, uLod);
  float light = dot(photo.rgb / max(photo.a, 0.001), vec3(0.299, 0.587, 0.114));
  float paper = step(0.5, dot(uInk, vec3(0.299, 0.587, 0.114)));
  float tone = mix(1.0 - light, light, paper);
  tone = pow(smoothstep(0.03, 1.0, tone), mix(1.25, 1.7, paper)) * photo.a;

  float late = noise(cell + 3.0), side = noise(cell + 47.0), height = noise(cell + 91.0);
  float fall = clamp((uScan * ${REACH.toFixed(2)} - uv.y - late * 0.14) / 0.15, 0.0, 1.0);
  float landed = 1.0 - pow(1.0 - fall, 3.0);
  vec2 home = uFrame.xy + spot;
  vec2 at = home - vec2((side - 0.5) * 60.0, 40.0 + height * 130.0) * (1.0 - landed) * (uDot / 6.0);

  vec2 away = at - uPointer.xy;
  float near = length(away), reach = uDot * 9.0;
  at += away / max(near, 0.01) * exp(-near * near / (reach * reach)) * uDot * 1.5 * uPointer.z;

  float hole = 1.0 - smoothstep(uLoupe.z - uDot, uLoupe.z, length(home - uLoupe.xy));
  float shown = step(max(uv.x, uv.y), 1.0) * smoothstep(0.0, 0.2, fall);
  shown *= (1.0 - hole) * (1.0 - 0.68 * uLoupe.w);

  vec2 clip = at / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vSize = uDot * 1.02 * sqrt(tone) + 1.0;
  gl_PointSize = shown * tone > 0.004 ? vSize : 0.0;
  vColor = vec4(mix(uAccent, uInk, smoothstep(0.7, 1.0, landed)), shown);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec4 vColor;
in float vSize;
out vec4 color;
void main() {
  float edge = (0.5 - length(gl_PointCoord - 0.5)) * vSize;
  float alpha = vColor.a * clamp(edge, 0.0, 1.0);
  color = vec4(vColor.rgb * alpha, alpha);
}`;

const createPrinter = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", { antialias: false });
  const program = gl?.createProgram();
  if (!(gl && program)) {
    return null;
  }
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }
  const texture = gl.createTexture();
  const vertices = gl.createVertexArray();
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const at = {
    accent: uniform("uAccent"),
    crop: uniform("uCrop"),
    dot: uniform("uDot"),
    frame: uniform("uFrame"),
    grid: uniform("uGrid"),
    ink: uniform("uInk"),
    lod: uniform("uLod"),
    loupe: uniform("uLoupe"),
    pointer: uniform("uPointer"),
    scan: uniform("uScan"),
    view: uniform("uView"),
  };
  const photo = { height: 0, width: 0 };

  return {
    destroy: () => {
      gl.deleteTexture(texture);
      gl.deleteVertexArray(vertices);
      gl.deleteProgram(program);
    },
    draw: (frame: Frame, state: PrintState) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(frame.stage * ratio);
      const height = Math.round((frame.top + frame.height + 16) * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!photo.width) {
        return;
      }
      const dot = state.dot * ratio;
      const columns = Math.ceil((frame.width * ratio) / dot);
      const rows = Math.ceil((frame.height * ratio) / (dot * 0.866));
      const cover = Math.max(
        frame.width / photo.width,
        frame.height / photo.height
      );
      const cropX = frame.width / cover / photo.width;
      const cropY = frame.height / cover / photo.height;

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindVertexArray(vertices);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform4f(at.crop, (1 - cropX) / 2, (1 - cropY) / 2, cropX, cropY);
      gl.uniform4f(
        at.frame,
        frame.left * ratio,
        frame.top * ratio,
        frame.width * ratio,
        frame.height * ratio
      );
      gl.uniform2f(at.grid, columns, rows);
      gl.uniform2f(at.view, width, height);
      gl.uniform1f(at.dot, dot);
      gl.uniform1f(at.scan, state.scan);
      gl.uniform1f(
        at.lod,
        Math.max(0, Math.log2((photo.width * cropX) / columns) - 0.5)
      );
      gl.uniform3fv(at.ink, state.ink);
      gl.uniform3fv(at.accent, state.accent);
      const [loupeX, loupeY, loupeRadius, loupeOpen] = state.loupe;
      gl.uniform4f(
        at.loupe,
        (frame.left + loupeX * frame.width) * ratio,
        (frame.top + loupeY * frame.height) * ratio,
        loupeRadius * frame.width * ratio,
        loupeOpen
      );
      const [pointerX, pointerY, push] = state.pointer;
      gl.uniform3f(
        at.pointer,
        (frame.left + pointerX) * ratio,
        (frame.top + pointerY) * ratio,
        push
      );
      gl.drawArrays(gl.POINTS, 0, columns * rows);
    },
    load: (image: HTMLImageElement) => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      photo.width = image.naturalWidth;
      photo.height = image.naturalHeight;
    },
  };
};

const readColor = (element: Element | null) => {
  const context = document.createElement("canvas").getContext("2d");
  if (!(context && element)) {
    return [0, 0, 0];
  }
  context.fillStyle = getComputedStyle(element).color;
  context.fillRect(0, 0, 1, 1);
  return Array.from(
    context.getImageData(0, 0, 1, 1).data.subarray(0, 3),
    (channel) => channel / 255
  );
};

const spreadDown = (items: SpecScanItem[], height: number) => {
  const sorted = items.toSorted((a, b) => a.y - b.y);
  const tops: number[] = [];
  for (const item of sorted) {
    const previous = tops.at(-1);
    tops.push(
      Math.max(
        item.y * height,
        previous === undefined ? CALLOUT_GAP / 2 : previous + CALLOUT_GAP
      )
    );
  }
  const over = Math.max(0, (tops.at(-1) ?? 0) - (height - CALLOUT_GAP / 2));
  return sorted.map((item, index) => [item.id, tops[index] - over] as const);
};

const SpinValue = ({ text, run }: { text: string; run: boolean }) => {
  const shown = React.useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    if (!run || reduced) {
      return;
    }
    const controls = animate(0, 1, {
      duration: 0.7,
      ease: "linear",
      onUpdate: (progress) => {
        if (shown.current) {
          shown.current.textContent = [...text]
            .map((letter, index) =>
              /\d/.test(letter) && index >= progress * text.length
                ? Math.floor(progress * 37 + index * 7) % 10
                : letter
            )
            .join("");
        }
      },
    });
    return () => controls.stop();
  }, [reduced, run, text]);

  return (
    <span className="text-foreground text-lg leading-tight font-semibold tracking-tight tabular-nums @3xl:text-2xl">
      <span ref={shown} aria-hidden>
        {text}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
};

const Callout = ({
  item,
  index,
  top,
  locked,
  active,
  dimmed,
  pinned,
  onPreview,
  onPin,
}: {
  item: SpecScanItem;
  index: number;
  top: number;
  locked: boolean;
  active: boolean;
  dimmed: boolean;
  pinned: boolean;
  onPreview: (id: string | null) => void;
  onPin: (id: string | null) => void;
}) => {
  const left = item.x < 0.5;
  const shown = locked || active;
  const visible = dimmed ? 0.45 : 1;
  const away = left ? 12 : -12;

  return (
    <li
      className={cn(
        "@3xl:absolute @3xl:top-(--spec-top) @3xl:w-[calc(22%-2.75rem)] @3xl:-translate-y-1/2",
        left ? "@3xl:left-0" : "@3xl:right-0"
      )}
      style={{ "--spec-top": `${top}px` } as React.CSSProperties}
    >
      <motion.button
        type="button"
        data-slot="spec-scan-item"
        aria-pressed={pinned}
        className={cn(
          "focus-visible:ring-ring/50 -mx-2 flex w-[calc(100%+1rem)] cursor-pointer flex-col gap-0.5 rounded-lg p-2 text-left outline-none focus-visible:ring-[3px]",
          left && "@3xl:items-end @3xl:text-right"
        )}
        initial={false}
        animate={{ opacity: shown ? visible : 0, x: shown ? 0 : away }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") {
            onPreview(item.id);
          }
        }}
        onPointerLeave={() => onPreview(null)}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) {
            onPreview(item.id);
          }
        }}
        onBlur={() => onPreview(null)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onPreview(null);
            onPin(null);
          }
        }}
        onClick={() => onPin(pinned ? null : item.id)}
      >
        <span className="text-muted-foreground flex items-center gap-1.5 text-sm leading-snug">
          <span
            aria-hidden
            className="text-foreground text-xs font-medium tabular-nums @3xl:hidden"
          >
            {index + 1}
          </span>
          {item.label}
        </span>
        <SpinValue text={item.value} run={locked} />
      </motion.button>
    </li>
  );
};

const Leaders = ({
  items,
  frame,
  tops,
  reached,
  active,
}: {
  items: SpecScanItem[];
  frame: Frame;
  tops: Map<string, number>;
  reached: number;
  active?: string;
}) => (
  <svg
    aria-hidden
    className="pointer-events-none absolute top-0 left-0 hidden w-full overflow-visible @3xl:block"
    style={{ height: frame.height }}
    fill="none"
  >
    {items.map((item) => {
      const left = item.x < 0.5;
      const x = frame.left + item.x * frame.width;
      const y = item.y * frame.height;
      const top = tops.get(item.id) ?? y;
      const end = left ? frame.left - 26 : frame.left + frame.width + 26;
      const elbow = left ? end + 40 : end - 40;
      const rim = active === item.id ? (item.radius ?? LOUPE) * frame.width : 0;
      const start = left ? Math.max(x - rim, elbow) : Math.min(x + rim, elbow);
      const path = `M${start} ${y}L${elbow} ${top}H${end}`;
      const shown = item.y <= reached || item.id === active;
      const line = {
        animate: {
          opacity: shown ? 1 : 0,
          pathLength: shown ? 1 : 0,
        },
        d: path,
        initial: false,
        transition: DRAW,
      } as const;
      return (
        <g
          key={item.id}
          className={cn(
            "transition-opacity duration-300",
            active && active !== item.id && "opacity-25"
          )}
        >
          <motion.path
            {...line}
            className="stroke-background"
            strokeWidth={4}
          />
          <motion.path
            {...line}
            className={cn(
              "transition-[stroke]",
              active === item.id
                ? "stroke-(--spec-scan-accent)"
                : "stroke-foreground"
            )}
            strokeWidth={1.25}
          />
        </g>
      );
    })}
  </svg>
);

const useScanDriver = ({
  duration,
  inView,
  progress,
  scan,
}: {
  duration: number;
  inView: boolean;
  progress?: MotionValue<number> | number;
  scan: MotionValue<number>;
}) => {
  const reduced = useReducedMotion();
  React.useEffect(() => {
    if (typeof progress === "number") {
      scan.set(progress);
      return;
    }
    if (progress) {
      scan.set(progress.get());
      return progress.on("change", (latest) => scan.set(latest));
    }
    if (reduced) {
      scan.set(1);
      return;
    }
    if (inView) {
      const controls = animate(scan, 1, {
        duration: duration * (1 - scan.get()),
        ease: [0.4, 0.1, 0.4, 1],
      });
      return () => controls.stop();
    }
  }, [duration, inView, progress, reduced, scan]);
};

type SpecScanProps = Omit<
  React.ComponentProps<"div">,
  "children" | "defaultValue"
> & {
  src: string;
  alt: string;
  items: SpecScanItem[];
  /** The picture's shape, width over height. It is cropped to fit. */
  aspect?: number;
  /** Drives the scan from 0 to 1. Leave it out to play once when in view. */
  progress?: MotionValue<number> | number;
  /** Seconds the scan takes when it plays by itself. */
  duration?: number;
  /** Space between dots, in px. */
  dot?: number;
  /** The id of the spec kept open. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
};

const SpecScan = ({
  src,
  alt,
  items,
  aspect = 4 / 5,
  progress,
  duration = 2.8,
  dot = 4,
  value,
  defaultValue = null,
  onValueChange,
  className,
  style,
  ...props
}: SpecScanProps) => {
  const reduced = useReducedMotion();
  const stage = React.useRef<HTMLDivElement>(null);
  const picture = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const accent = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(stage, { amount: 0.35, once: true });

  const [frame, setFrame] = React.useState<Frame | null>(null);
  const [plain, setPlain] = React.useState(false);
  const [reached, setReached] = React.useState(-1);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [inner, setInner] = React.useState(defaultValue);
  const pinned = value === undefined ? inner : value;
  const active = items.find(({ id }) => id === (preview ?? pinned));

  const scan = useMotionValue(0);
  const loupeX = useSpring(0.5, SPRING);
  const loupeY = useSpring(0.5, SPRING);
  const loupeRadius = useSpring(0, SPRING);
  const push = useSpring(0, SPRING);
  const pointer = React.useRef([0, 0]);

  const frameWidth = frame?.width ?? 0;
  const frameHeight = frame?.height ?? 0;
  const lensX = useTransform(() => loupeX.get() * frameWidth);
  const lensY = useTransform(() => loupeY.get() * frameHeight);
  const lensRadius = useTransform(() =>
    Math.max(0, loupeRadius.get() * frameWidth)
  );
  const lensSize = useTransform(() => lensRadius.get() * 2);
  const lensLeft = useTransform(() => lensX.get() - lensRadius.get());
  const lensTop = useTransform(() => lensY.get() - lensRadius.get());
  const lens = useMotionTemplate`circle(${lensRadius}px at ${lensX}px ${lensY}px)`;
  const lineTop = useTransform(
    () => Math.min(1, scan.get() * REACH) * frameHeight
  );
  const lineOpacity = useTransform(scan, [0, 0.02, 0.72, 0.8], [0, 1, 1, 0]);

  const redraw = React.useRef<(() => void) | null>(null);
  const schedule = React.useCallback(() => redraw.current?.(), []);

  useScanDriver({ duration, inView, progress, scan });

  useMotionValueEvent(scan, "change", (latest) => {
    schedule();
    const edge = latest >= 1 ? 1 : latest * REACH - 0.2;
    setReached(
      Math.max(-1, ...items.map(({ y }) => y).filter((y) => y <= edge))
    );
  });
  useMotionValueEvent(loupeX, "change", schedule);
  useMotionValueEvent(loupeY, "change", schedule);
  useMotionValueEvent(loupeRadius, "change", schedule);
  useMotionValueEvent(push, "change", schedule);

  const activeX = active?.x;
  const activeY = active?.y;
  const activeRadius = active ? (active.radius ?? LOUPE) : 0;
  React.useEffect(() => {
    if (activeX !== undefined && activeY !== undefined) {
      const move = (spring: MotionValue<number>, to: number) =>
        reduced || loupeRadius.get() < 0.005 ? spring.jump(to) : spring.set(to);
      move(loupeX, activeX);
      move(loupeY, activeY);
    }
    if (reduced) {
      loupeRadius.jump(activeRadius);
    } else {
      loupeRadius.set(activeRadius);
    }
  }, [activeRadius, activeX, activeY, loupeRadius, loupeX, loupeY, reduced]);

  React.useLayoutEffect(() => {
    const measure = () => {
      if (stage.current && picture.current) {
        setFrame({
          height: picture.current.offsetHeight,
          left: picture.current.offsetLeft,
          stage: stage.current.offsetWidth,
          top: picture.current.offsetTop,
          width: picture.current.offsetWidth,
        });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [stage.current, picture.current]) {
      if (element) {
        observer.observe(element);
      }
    }
    return () => observer.disconnect();
  }, []);

  const printer = React.useRef<ReturnType<typeof createPrinter>>(null);
  React.useEffect(() => {
    const element = canvas.current;
    if (!element) {
      return;
    }
    let disposed = false;
    const image = new Image();
    image.crossOrigin = "anonymous";
    const start = () => {
      printer.current?.destroy();
      printer.current = createPrinter(element);
      if (printer.current && image.naturalWidth) {
        printer.current.load(image);
      }
      setPlain(!printer.current);
      schedule();
    };
    const lost = (event: Event) => event.preventDefault();
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", start);
    start();
    const load = async () => {
      try {
        image.src = src;
        await image.decode();
        if (!disposed) {
          printer.current?.load(image);
          schedule();
        }
      } catch {
        if (!disposed) {
          setPlain(true);
        }
      }
    };
    void load();
    return () => {
      disposed = true;
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", start);
      printer.current?.destroy();
      printer.current = null;
    };
  }, [schedule, src]);

  React.useEffect(() => {
    if (!frame || plain) {
      return;
    }
    let request = 0;
    let ink = readColor(canvas.current);
    let glow = readColor(accent.current);
    const draw = () => {
      request = 0;
      const open = Math.min(1, Math.max(0, loupeRadius.get() / 0.1));
      printer.current?.draw(frame, {
        accent: glow,
        dot,
        ink,
        loupe: [loupeX.get(), loupeY.get(), loupeRadius.get(), open],
        pointer: [...pointer.current, push.get()],
        scan: scan.get(),
      });
    };
    redraw.current = () => {
      request ||= requestAnimationFrame(draw);
    };
    draw();
    const theme = new MutationObserver(() => {
      ink = readColor(canvas.current);
      glow = readColor(accent.current);
      redraw.current?.();
    });
    theme.observe(document.documentElement, {
      attributeFilter: ["class", "style", "data-theme"],
    });
    return () => {
      cancelAnimationFrame(request);
      theme.disconnect();
      redraw.current = null;
    };
  }, [dot, frame, loupeRadius, loupeX, loupeY, plain, push, scan]);

  const pin = (next: string | null) => {
    if (next !== pinned) {
      setInner(next);
      onValueChange?.(next);
    }
  };

  const itemUnder = (event: React.PointerEvent | React.MouseEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const near = items
      .map((item) => ({
        away: Math.hypot(item.x * box.width - x, item.y * box.height - y),
        item,
      }))
      .filter(
        ({ away, item }) =>
          item.y <= reached && away < (item.radius ?? LOUPE) * box.width
      )
      .toSorted((a, b) => a.away - b.away);
    return near[0]?.item.id ?? null;
  };

  const tops = new Map([
    ...spreadDown(
      items.filter(({ x }) => x < 0.5),
      frameHeight
    ),
    ...spreadDown(
      items.filter(({ x }) => x >= 0.5),
      frameHeight
    ),
  ]);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        data-slot="spec-scan"
        className={cn(
          "@container w-full [--spec-scan-accent:var(--color-orange-500)]",
          className
        )}
        style={style}
        {...props}
      >
        <div ref={stage} className="relative">
          <span
            ref={accent}
            aria-hidden
            className="absolute size-0 text-(--spec-scan-accent)"
          />
          <canvas
            ref={canvas}
            aria-hidden
            className="text-foreground pointer-events-none absolute top-0 left-0 w-full"
            style={{ height: frame ? frame.top + frame.height + 16 : 0 }}
          />
          <div
            ref={picture}
            data-slot="spec-scan-picture"
            className="relative mx-auto w-full cursor-crosshair touch-pan-y select-none @3xl:w-[56%]"
            style={{ aspectRatio: aspect }}
            onPointerMove={(event) => {
              if (event.pointerType === "touch") {
                return;
              }
              const box = event.currentTarget.getBoundingClientRect();
              pointer.current = [
                event.clientX - box.left,
                event.clientY - box.top,
              ];
              const under = itemUnder(event);
              setPreview(under);
              push.set(under || reduced ? 0 : 1);
              schedule();
            }}
            onPointerLeave={() => {
              setPreview(null);
              push.set(0);
            }}
            onClick={(event) => {
              const under = itemUnder(event);
              pin(under === pinned ? null : under);
            }}
          >
            <img
              src={src}
              alt={alt}
              draggable={false}
              className={cn(
                "size-full object-cover",
                plain ? "opacity-60 grayscale" : "opacity-0"
              )}
            />
            <motion.img
              src={src}
              alt=""
              draggable={false}
              className="absolute inset-0 size-full object-cover"
              style={{ clipPath: lens }}
            />
            <motion.span
              aria-hidden
              className="ring-background pointer-events-none absolute rounded-full border-2 border-(--spec-scan-accent) ring-2"
              style={{
                height: lensSize,
                left: lensLeft,
                opacity: active ? 1 : 0,
                top: lensTop,
                width: lensSize,
              }}
            />
            <motion.span
              aria-hidden
              className="pointer-events-none absolute -inset-x-3 top-0 h-px bg-(--spec-scan-accent) shadow-[0_0_12px_1px_var(--spec-scan-accent)]"
              style={{ opacity: lineOpacity, y: lineTop }}
            />
          </div>

          {frame ? (
            <Leaders
              items={items}
              frame={frame}
              tops={tops}
              reached={reached}
              active={active?.id}
            />
          ) : null}

          {frame
            ? items.map((item, index) => (
                <motion.span
                  key={item.id}
                  aria-hidden
                  className={cn(
                    "bg-background text-foreground ring-foreground pointer-events-none absolute -mt-2.5 -ml-2.5 flex size-5 items-center justify-center rounded-full text-[11px] font-medium tabular-nums ring-[1.5px] @3xl:-mt-1.5 @3xl:-ml-1.5 @3xl:size-3",
                    active?.id === item.id && "opacity-0!"
                  )}
                  style={{
                    left: frame.left + item.x * frame.width,
                    top: frame.top + item.y * frame.height,
                  }}
                  initial={false}
                  animate={
                    item.y <= reached
                      ? { opacity: active ? 0.4 : 1, scale: 1 }
                      : { opacity: 0, scale: 2.4 }
                  }
                >
                  <span className="@3xl:hidden">{index + 1}</span>
                </motion.span>
              ))
            : null}

          <ul
            data-slot="spec-scan-list"
            className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 @3xl:contents"
          >
            {items.map((item, index) => (
              <Callout
                key={item.id}
                item={item}
                index={index}
                top={tops.get(item.id) ?? 0}
                locked={item.y <= reached}
                active={active?.id === item.id}
                dimmed={active !== undefined && active.id !== item.id}
                pinned={pinned === item.id}
                onPreview={setPreview}
                onPin={pin}
              />
            ))}
          </ul>
        </div>
      </div>
    </MotionConfig>
  );
};

export { SpecScan };
export type { SpecScanItem, SpecScanProps };
