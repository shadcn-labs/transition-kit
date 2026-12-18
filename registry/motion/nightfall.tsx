"use client";

import {
  frame,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import type { HTMLMotionProps } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const FOLLOW = {
  damping: 50,
  mass: 0.3,
  restDelta: 0.0001,
  restSpeed: 0.001,
  stiffness: 1100,
} as const;
const LEAN = { damping: 24, stiffness: 70 } as const;
const REVEAL = { bounce: 0, duration: 0.9, type: "spring" } as const;
const CONCEAL = { duration: 0.25, ease: "easeIn" } as const;
const STAGGER = 0.09;
const MAX_PIXELS = 2_600_000;

const FALL = [0.02, 0.32] as const;
const LIFT = [0.68, 0.97] as const;
const REACH = 0.48;
const SOFT_PIXELS = 400_000;
const STEPS = 512;
const SUNS = 64;

const DEFAULT_COLORS = {
  body: "#f99b58",
  deep: "#01040d",
  edge: "#fff0d6",
  haze: "#d9808c",
  inner: "#ffc983",
  outer: "#dc5f4c",
  rim: "#3d9bdc",
};

type NightfallColors = typeof DEFAULT_COLORS;
type NightfallPhase = "before" | "inside" | "after";

const PHASES: Record<
  NightfallPhase,
  { from: number; to: number; rest: number }
> = {
  after: { from: 0.92, rest: 1, to: 2 },
  before: { from: -1, rest: 0, to: 0.3 },
  inside: { from: 0.31, rest: 0.5, to: 0.7 },
};

const scatter = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43_758.5453;
  return value - Math.floor(value);
};

const STARS = Array.from({ length: 70 }, (_, index) => ({
  opacity: (0.2 + scatter(index + 0.7) * 0.6).toFixed(2),
  r: (0.4 + scatter(index + 0.3) ** 3 * 0.9).toFixed(2),
  x: `${(scatter(index + 1) * 100).toFixed(2)}%`,
  y: `${(scatter(index + 101) * 100).toFixed(2)}%`,
}));

const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;

const within = (value: number, [from, to]: readonly [number, number]) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

/** The edge of the night, measured up from the bottom: its centre, its bend, and which side is dark. */
const edgeAt = (progress: number, width: number, height: number) => {
  if (progress < 0.5) {
    const amount = within(progress, FALL);
    const bend = mix(0.15, 0.08, amount) * width;
    return { bend, crest: mix(height * 0.74, -bend - 4, amount), side: 1 };
  }
  const amount = within(progress, LIFT);
  const bend = mix(0.16, 0.04, amount) * width;
  return {
    bend: -bend,
    crest: mix(height * 1.2 + bend, height * -0.01, amount),
    side: -1,
  };
};

const VERTEX = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float ratio;
uniform float bend;
uniform float crest;
uniform float side;
uniform float lean;
uniform vec3 edge;
uniform vec3 deep;
uniform vec3 outer;
uniform vec3 body;
uniform vec3 inner;
uniform vec3 haze;
uniform vec3 rim;

vec3 blend(vec3 from, vec3 to, float amount) {
  return sqrt(mix(from * from, to * to, amount));
}

void main() {
  vec2 point = gl_FragCoord.xy / ratio;
  float across = point.x / size.x * 2.0 - 1.0;
  float slope = 4.0 * bend * across / size.x;
  float away = (crest + bend * across * across - point.y) * side;
  float distance = away / sqrt(1.0 + slope * slope);

  float sun = exp(-2.2 * (across - lean) * (across - lean));
  float reach = ${REACH} * min(size.y, size.x * 1.3) * mix(0.3, 1.0, sun);

  float depth = -min(distance, 0.0);
  float near = mix(0.6, 1.0, sun);
  vec3 planet = deep;
  planet = blend(planet, rim * 0.45, 0.5 * near * exp(-depth / (reach * 0.16)));
  planet = blend(planet, rim, 0.6 * near * exp(-depth / (reach * 0.045)));
  planet = blend(planet, mix(rim, edge, 0.2), 0.5 * near * exp(-depth / 2.0));

  float height = max(away, 0.0) / reach;
  vec3 sky = mix(mix(inner, edge, sun), inner, smoothstep(-0.1, 0.3, height));
  sky = blend(sky, body, smoothstep(0.2, 0.52, height));
  sky = blend(sky, outer, smoothstep(0.44, 0.74, height));
  sky = blend(sky, haze, smoothstep(0.66, 0.92, height));
  sky = blend(sky, rim, 0.25 * exp(-max(distance, 0.0) / 1.2));
  float air = 1.0 - smoothstep(0.58, 1.0, height);

  float lit = smoothstep(-0.75, 0.75, distance);
  vec4 color = mix(vec4(planet, 1.0), vec4(sky * air, air), lit);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  color.rgb += (grain - 0.5) / 255.0 * color.a;
  gl_FragColor = color;
}`;

const COLOR_KEYS = [
  "edge",
  "deep",
  "outer",
  "body",
  "inner",
  "haze",
  "rim",
] as const;

const toRgb = (colors: string[]) => {
  const context = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  return colors.map((color) => {
    if (!context) {
      return [0, 0, 0];
    }
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [red = 0, green = 0, blue = 0] = context.getImageData(
      0,
      0,
      1,
      1
    ).data;
    return [red / 255, green / 255, blue / 255];
  });
};

interface Painter {
  destroy: () => void;
  draw: (progress: number, lean: number) => void;
  paint: (colors: string[]) => void;
  resize: () => void;
}

const smooth = (from: number, to: number, value: number) => {
  const amount = within(value, [from, to]);
  return amount * amount * (3 - 2 * amount);
};

const lerp = (from: number[], to: number[], amount: number) =>
  from.map((value, index) => mix(value, to[index] ?? 0, amount));

const blend = (from: number[], to: number[], amount: number) =>
  from.map((value, index) =>
    Math.sqrt(mix(value ** 2, (to[index] ?? 0) ** 2, amount))
  );

/** Every shade the shader can produce, packed as pixels: one row per sun strength. */
const toTable = (shade: (sun: number, at: number) => number[]) => {
  const bytes = new Uint8ClampedArray(SUNS * STEPS * 4);
  for (let row = 0; row < SUNS; row += 1) {
    for (let step = 0; step < STEPS; step += 1) {
      const color = shade(row / (SUNS - 1), step / (STEPS - 1));
      bytes.set(
        color.map((value) => value * 255),
        (row * STEPS + step) * 4
      );
    }
  }
  return { bytes, words: new Uint32Array(bytes.buffer) };
};

const toTables = (colors: string[]) => {
  const rgb = toRgb(colors);
  const pick = (key: (typeof COLOR_KEYS)[number]) =>
    rgb[COLOR_KEYS.indexOf(key)] ?? [0, 0, 0];
  const inner = pick("inner");
  const rim = pick("rim");
  const dim = rim.map((value) => value * 0.45);
  return {
    night: toTable((sun, at) => {
      const near = mix(0.6, 1, sun);
      const color = blend(pick("deep"), dim, 0.5 * near * Math.exp(-at / 0.16));
      return [...blend(color, rim, 0.6 * near * Math.exp(-at / 0.045)), 1];
    }),
    sky: toTable((sun, at) => {
      const base = lerp(inner, pick("edge"), sun);
      let color = lerp(base, inner, smooth(-0.1, 0.3, at));
      color = blend(color, pick("body"), smooth(0.2, 0.52, at));
      color = blend(color, pick("outer"), smooth(0.44, 0.74, at));
      color = blend(color, pick("haze"), smooth(0.66, 0.92, at));
      return [...color, 1 - smooth(0.58, 1, at)];
    }),
  };
};

/** The same picture without WebGL: one table lookup per pixel, at a reduced size. */
const createSoftPainter = (canvas: HTMLCanvasElement): Painter | null => {
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  let image: ImageData | null = null;
  let pixels = new Uint32Array(0);
  let tables: ReturnType<typeof toTables> | null = null;

  return {
    destroy: () => {
      image = null;
    },
    draw: (progress, lean) => {
      if (!image || !tables) {
        return;
      }
      const { data, height, width } = image;
      const { night, sky } = tables;
      const { bend, crest, side } = edgeAt(progress, width, height);
      const peak = REACH * Math.min(height, width * 1.3);
      const last = STEPS - 1;

      for (let column = 0; column < width; column += 1) {
        const across = ((column + 0.5) / width) * 2 - 1;
        const sun = Math.exp(-2.2 * (across - lean) ** 2);
        const row = Math.round(sun * (SUNS - 1)) * STEPS;
        const edge = crest + bend * across * across;
        const slant = 1 / Math.hypot(1, (4 * bend * across) / width);
        const scale = last / (peak * mix(0.3, 1, sun));
        for (let y = 0; y < height; y += 1) {
          const away = (edge - height + y + 0.5) * side;
          const distance = away * slant;
          const light =
            row + Math.trunc(Math.min(last, Math.max(0, away * scale)));
          const dark =
            row + Math.trunc(Math.min(last, Math.max(0, -distance * scale)));
          const index = y * width + column;
          if (distance >= 0.75) {
            pixels[index] = sky.words[light] ?? 0;
          } else if (distance <= -0.75) {
            pixels[index] = night.words[dark] ?? 0;
          } else {
            const amount = smooth(-0.75, 0.75, distance);
            for (let channel = 0; channel < 4; channel += 1) {
              data[index * 4 + channel] = mix(
                night.bytes[dark * 4 + channel] ?? 0,
                sky.bytes[light * 4 + channel] ?? 0,
                amount
              );
            }
          }
        }
      }
      context.putImageData(image, 0, 0);
    },
    paint: (colors) => {
      tables = toTables(colors);
    },
    resize: () => {
      const { clientHeight, clientWidth } = canvas;
      const area = Math.max(1, clientWidth * clientHeight);
      const ratio = Math.min(1, Math.sqrt(SOFT_PIXELS / area));
      canvas.width = Math.max(1, Math.round(clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(clientHeight * ratio));
      image = context.createImageData(canvas.width, canvas.height);
      pixels = new Uint32Array(image.data.buffer);
    },
  };
};

const createPainter = (canvas: HTMLCanvasElement): Painter | null => {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
    premultipliedAlpha: true,
  });
  const program = gl?.createProgram();
  if (!gl || !program) {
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
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!uniforms.has(name)) {
      uniforms.set(name, gl.getUniformLocation(program, name));
    }
    return uniforms.get(name) ?? null;
  };

  let width = 0;
  let height = 0;

  return {
    destroy: () => {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
    draw: (progress: number, lean: number) => {
      if (!width || !height) {
        return;
      }
      const { bend, crest, side } = edgeAt(progress, width, height);
      gl.uniform2f(at("size"), width, height);
      gl.uniform1f(at("bend"), bend);
      gl.uniform1f(at("crest"), crest);
      gl.uniform1f(at("side"), side);
      gl.uniform1f(at("lean"), lean);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    paint: (colors: string[]) => {
      for (const [index, rgb] of toRgb(colors).entries()) {
        gl.uniform3fv(at(COLOR_KEYS[index] ?? "edge"), rgb);
      }
    },
    resize: () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const area = Math.max(1, width * height);
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.max(1, Math.sqrt(MAX_PIXELS / area))
      );
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(at("ratio"), ratio);
    },
  };
};

interface NightfallContextValue {
  progress: number;
  reveal: (progress: number) => void;
}

const NightfallContext = React.createContext<NightfallContextValue | null>(
  null
);

const SceneContext = React.createContext(true);

type NightfallProps = React.ComponentProps<"section"> & {
  /** Screens of scrolling it takes to fall asleep and wake up. */
  length?: number;
  /** Any CSS colours. Missing ones keep their default. */
  colors?: Partial<NightfallColors>;
  /** The scrolling element, when it isn't the page. It needs `position: relative`. */
  container?: React.RefObject<HTMLElement | null>;
};

/** One number per phase change, so scenes only render when they enter or leave. */
const stopFor = (progress: number) => {
  const { after, before, inside } = PHASES;
  if (progress < before.to) {
    return before.rest;
  }
  if (progress >= after.from) {
    return after.rest;
  }
  return progress >= inside.from && progress < inside.to ? inside.rest : -2;
};

const Nightfall = ({
  length = 4,
  colors,
  container,
  className,
  style,
  children,
  onPointerMove,
  onPointerLeave,
  ...props
}: NightfallProps) => {
  const reduceMotion = useReducedMotion();
  const rootRef = React.useRef<HTMLElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const painter = React.useRef<Painter | null>(null);
  const placed = React.useRef(false);
  const [stop, setStop] = React.useState<number>(PHASES.before.rest);
  const [soft, setSoft] = React.useState(false);
  const { scrollYProgress } = useScroll({
    container,
    offset: ["start start", "end end"],
    target: rootRef,
  });
  const progress = useSpring(0, FOLLOW);
  const lean = useSpring(0, LEAN);

  const palette = { ...DEFAULT_COLORS, ...colors };
  const paletteKey = COLOR_KEYS.map((key) => palette[key]).join("|");
  const paletteRef = React.useRef(paletteKey);

  const draw = React.useCallback(() => {
    painter.current?.draw(progress.get(), lean.get());
  }, [lean, progress]);

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (reduceMotion || !placed.current) {
      placed.current = true;
      progress.jump(value);
      return;
    }
    progress.set(value);
  });

  useMotionValueEvent(progress, "change", (value) => {
    frame.render(draw);
    setStop(stopFor(value));
  });
  useMotionValueEvent(lean, "change", () => frame.render(draw));

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    painter.current = soft ? createSoftPainter(canvas) : createPainter(canvas);
    if (!painter.current) {
      setSoft(true);
      return;
    }
    painter.current.paint(paletteRef.current.split("|"));
    painter.current.resize();
    draw();
    const lose = () => setSoft(true);
    const observer = new ResizeObserver(() => {
      painter.current?.resize();
      draw();
    });
    observer.observe(canvas);
    canvas.addEventListener("webglcontextlost", lose);
    return () => {
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lose);
      painter.current?.destroy();
      painter.current = null;
    };
  }, [draw, soft]);

  React.useEffect(() => {
    paletteRef.current = paletteKey;
    painter.current?.paint(paletteKey.split("|"));
    draw();
  }, [draw, paletteKey]);

  const reveal = React.useCallback(
    (target: number) => {
      const root = rootRef.current;
      const stage = stageRef.current;
      if (!root || !stage) {
        return;
      }
      const scroller = container ? container.current : null;
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      (scroller ?? window).scrollBy({
        behavior: reduceMotion ? "auto" : "smooth",
        top:
          root.getBoundingClientRect().top -
          top +
          target * (root.offsetHeight - stage.offsetHeight),
      });
    },
    [container, reduceMotion]
  );

  const context = React.useMemo(
    () => ({ progress: stop, reveal }),
    [reveal, stop]
  );

  return (
    <NightfallContext.Provider value={context}>
      <MotionConfig reducedMotion="user">
        <section
          ref={rootRef}
          data-slot="nightfall"
          onPointerMove={(event) => {
            onPointerMove?.(event);
            if (event.pointerType === "mouse" && !reduceMotion) {
              const box = event.currentTarget.getBoundingClientRect();
              lean.set(((event.clientX - box.left) / box.width - 0.5) * 0.6);
            }
          }}
          onPointerLeave={(event) => {
            onPointerLeave?.(event);
            lean.set(0);
          }}
          className={cn(
            "relative w-full [--nightfall-height:100svh]",
            className
          )}
          style={{
            height: `calc(var(--nightfall-height) * ${1 + Math.max(0.5, length)})`,
            ...style,
          }}
          {...props}
        >
          <div
            ref={stageRef}
            data-slot="nightfall-stage"
            className="bg-background text-foreground @container sticky top-0 isolate h-(--nightfall-height) overflow-clip"
          >
            <canvas
              key={soft ? "soft" : "webgl"}
              ref={canvasRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 size-full"
            />
            <svg
              aria-hidden="true"
              data-slot="nightfall-stars"
              className={cn(
                "pointer-events-none absolute inset-0 z-10 size-full fill-white transition-opacity will-change-[opacity]",
                stop === PHASES.inside.rest
                  ? "opacity-100 duration-1000"
                  : "opacity-0 duration-200"
              )}
            >
              {STARS.map((star) => (
                <circle
                  key={star.x}
                  cx={star.x}
                  cy={star.y}
                  r={star.r}
                  opacity={star.opacity}
                />
              ))}
            </svg>
            {children}
          </div>
        </section>
      </MotionConfig>
    </NightfallContext.Provider>
  );
};

type NightfallSceneProps = React.ComponentProps<"div"> & {
  /** Shown before night falls, in the dark, or once it lifts. */
  phase: NightfallPhase;
};

const NightfallScene = ({
  phase,
  className,
  onFocus,
  ...props
}: NightfallSceneProps) => {
  const context = React.useContext(NightfallContext);
  if (!context) {
    throw new Error("NightfallScene must be used inside Nightfall.");
  }
  const { rest } = PHASES[phase];
  const active = context.progress === rest;

  return (
    <SceneContext.Provider value={active}>
      <div
        data-slot="nightfall-scene"
        data-phase={phase}
        data-state={active ? "active" : "inactive"}
        onFocus={(event) => {
          onFocus?.(event);
          if (!active) {
            context.reveal(rest);
          }
        }}
        className={cn(
          "absolute inset-0 flex p-6 @3xl:p-9",
          phase === "before" && "flex-col items-center justify-end text-center",
          phase === "after" &&
            "flex-col items-center pt-14 text-center @3xl:pt-14",
          phase === "inside" &&
            "z-20 flex-col items-center justify-center text-center text-white",
          !active && "pointer-events-none",
          className
        )}
        {...props}
      />
    </SceneContext.Provider>
  );
};

type NightfallLinesProps = React.ComponentProps<"h2"> & {
  /** Each line rises from behind its own edge, one after the other. */
  lines: React.ReactNode[];
};

const NightfallLines = ({
  lines,
  className,
  ...props
}: NightfallLinesProps) => {
  const active = React.useContext(SceneContext);

  return (
    <h2
      data-slot="nightfall-lines"
      className={cn(
        "text-3xl leading-[1.1] font-medium tracking-tight text-balance @3xl:text-5xl",
        className
      )}
      {...props}
    >
      {lines.map((line, index) => (
        <React.Fragment key={index}>
          {index > 0 ? " " : null}
          <span className="-mb-[0.14em] block overflow-clip pb-[0.14em]">
            <motion.span
              initial={false}
              animate={{ opacity: active ? 1 : 0, y: active ? "0%" : "115%" }}
              transition={
                active ? { ...REVEAL, delay: index * STAGGER } : CONCEAL
              }
              className="block"
            >
              {line}
            </motion.span>
          </span>
        </React.Fragment>
      ))}
    </h2>
  );
};

type NightfallFadeProps = HTMLMotionProps<"div"> & {
  /** Seconds to wait after the scene appears. */
  delay?: number;
};

const NightfallFade = ({ delay = 0.25, ...props }: NightfallFadeProps) => {
  const active = React.useContext(SceneContext);

  return (
    <motion.div
      data-slot="nightfall-fade"
      initial={false}
      animate={{ opacity: active ? 1 : 0, y: active ? 0 : 10 }}
      transition={active ? { ...REVEAL, delay } : CONCEAL}
      {...props}
    />
  );
};

export { Nightfall, NightfallFade, NightfallLines, NightfallScene };
export type {
  NightfallColors,
  NightfallFadeProps,
  NightfallLinesProps,
  NightfallPhase,
  NightfallProps,
  NightfallSceneProps,
};
