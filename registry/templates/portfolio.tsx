"use client";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  XIcon,
} from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.12, duration: 0.7, type: "spring" } as const;
const RISE = { duration: 0.9, ease: [0.2, 0.8, 0.2, 1] } as const;

const PERSON = {
  city: "Aarhus",
  email: "noa@example.com",
  intro:
    "Photographer working on coastlines and with the people who live along them. Available for magazines, tourism boards and small brands.",
  name: "Noa Vester",
  timeZone: "Europe/Copenhagen",
};

const HEADLINE = ["Coastlines, and the", "people who stay."];

type Kind = "Coast" | "People";
type View = "grid" | "list";

interface Photo {
  id: string;
  /** Shown in the viewfinder while the photo is hovered. */
  exposure: string;
  title: string;
  place: string;
  year: number;
  kind: Kind;
  src: string;
  alt: string;
  /** Width divided by height. */
  ratio: number;
  /** Where the photo sits in the twelve-column grid. */
  place12: string;
}

const PHOTOS: Photo[] = [
  {
    alt: "Cliffs dropping into the sea, seen from the air",
    exposure: "f/8  1/500",
    id: "headland",
    kind: "Coast",
    place: "Western Cape",
    place12: "md:col-span-5",
    ratio: 3 / 4,
    src: "/images/motion/coast-aerial.webp",
    title: "Headland",
    year: 2026,
  },
  {
    alt: "A laughing woman in a denim jacket against a blue wall",
    exposure: "f/2  1/250",
    id: "blue-wall",
    kind: "People",
    place: "Lisbon",
    place12: "md:col-span-3 md:mt-40",
    ratio: 1,
    src: "/images/stories/street.webp",
    title: "Blue Wall",
    year: 2026,
  },
  {
    alt: "A row of green and white beach huts",
    exposure: "f/11  1/125",
    id: "off-season",
    kind: "Coast",
    place: "Devon",
    place12: "md:col-span-4 md:mt-16",
    ratio: 3 / 4,
    src: "/images/motion/coast-huts.webp",
    title: "Off Season",
    year: 2025,
  },
  {
    alt: "A restaurant owner sitting at his bar",
    exposure: "f/1.8  1/80",
    id: "first-service",
    kind: "People",
    place: "Copenhagen",
    place12: "md:col-span-4 md:mt-10",
    ratio: 1,
    src: "/images/stories/bistro.webp",
    title: "First Service",
    year: 2025,
  },
  {
    alt: "A harbour wall under a clear sky",
    exposure: "f/8  1/320",
    id: "breakwater",
    kind: "Coast",
    place: "Dalian",
    place12: "md:col-span-3 md:mt-28",
    ratio: 3 / 4,
    src: "/images/motion/coast-harbour.webp",
    title: "Breakwater",
    year: 2025,
  },
  {
    alt: "Boats in a bay at dusk",
    exposure: "f/4  1/30",
    id: "last-boats",
    kind: "Coast",
    place: "Albufeira",
    place12: "md:col-span-5",
    ratio: 3 / 4,
    src: "/images/motion/coast-sunset.webp",
    title: "Last Boats",
    year: 2024,
  },
  {
    alt: "A woman in a grey blazer beside an orange wall",
    exposure: "f/2.8  1/160",
    id: "third-floor",
    kind: "People",
    place: "Chicago",
    place12: "md:col-span-5 md:mt-12",
    ratio: 1,
    src: "/images/stories/studio.webp",
    title: "Third Floor",
    year: 2024,
  },
  {
    alt: "A white town above an empty beach",
    exposure: "f/11  1/400",
    id: "long-shadow",
    kind: "Coast",
    place: "Algarve",
    place12: "md:col-span-4 md:mt-32",
    ratio: 3 / 4,
    src: "/images/motion/coast-white.webp",
    title: "Long Shadow",
    year: 2023,
  },
  {
    alt: "A man in a dark suit with his arms crossed",
    exposure: "f/2  1/60",
    id: "night-court",
    kind: "People",
    place: "Toronto",
    place12: "md:col-span-3",
    ratio: 1,
    src: "/images/stories/law.webp",
    title: "Night Court",
    year: 2023,
  },
];

const FILTERS = ["All", "Coast", "People"] as const;
type Filter = (typeof FILTERS)[number];

const WORK_WITH = [
  { detail: "Stories, covers, travel features", label: "Editorial" },
  { detail: "Coast, hotels, small towns", label: "Places" },
  { detail: "Founders, crews, families", label: "Portraits" },
  { detail: "Signed editions of 25", label: "Prints" },
];

const RECORD = [
  { detail: "Solo show, Harbour Hall", year: "2026" },
  { detail: "Book: Off Season, 144 pages", year: "2025" },
  { detail: "Residency, North Sea Station", year: "2024" },
  { detail: "Group show, Salt and Paper", year: "2022" },
];

const FOCUS =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

const VERTEX = `#version 300 es
in vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const createProgram = (gl: WebGL2RenderingContext, fragment: string) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  return program;
};

const MAX_RIPPLES = 10;

const WATER = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float ratio;
uniform float time;
uniform float level;
uniform float shore;
uniform sampler2D text;
uniform vec3 ripples[${MAX_RIPPLES}];
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float froth(vec2 p) {
  float sum = 0.0;
  float weight = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += weight * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
    weight *= 0.5;
  }
  return sum;
}
float caustics(vec2 p) {
  p += 0.6 * vec2(noise(p + time * 0.25), noise(p.yx - time * 0.2));
  float a = abs(noise(p * 1.1 + time * 0.12) - 0.5);
  float b = abs(noise(p * 1.7 - time * 0.16 + 9.0) - 0.5);
  return pow(1.0 - min(a + b, 0.5) * 2.0, 5.0);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  float swell = 9.0 * sin(p.x * 0.0072 + time * 0.9)
    + 5.0 * sin(p.x * 0.017 - time * 1.35)
    + 14.0 * (noise(vec2(p.x * 0.006 + time * 0.18, time * 0.22)) - 0.5);
  vec2 bend = vec2(0.0);
  float glint = 0.0;
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    float age = time - ripples[i].z;
    if (ripples[i].z < 0.0 || age > 2.4) continue;
    vec2 away = p - ripples[i].xy;
    float far = length(away) + 0.001;
    float ring = far - age * 150.0;
    float wave = sin(ring * 0.13) * exp(-ring * ring * 0.0009) * pow(1.0 - age / 2.4, 2.0);
    bend += away / far * wave * 13.0;
    glint += max(wave, 0.0);
    swell += wave * 7.0 * exp(-abs(ripples[i].y - level) * 0.012);
  }
  float depth = p.y - level - swell;
  float swash = 26.0 * sin(time * 0.55) + 46.0 * (noise(vec2(p.x * 0.008, time * 0.16)) - 0.5)
    + 12.0 * (noise(vec2(p.x * 0.035, time * 0.3)) - 0.5);
  float beach = mix(1e4, size.y - 74.0 + swash - p.y, shore);
  float inside = smoothstep(-0.8, 0.8, depth) * smoothstep(-1.0, 1.0, beach);
  if (inside <= 0.0) {
    color = vec4(0.0);
    return;
  }
  float under = clamp(depth / 60.0, 0.0, 1.0); bend *= smoothstep(0.0, 46.0, depth);
  bend += under * 9.0 * vec2(
    noise(p * 0.018 + time * 0.5) - 0.5,
    noise(p * 0.018 - time * 0.45 + 7.0) - 0.5
  ) * 2.0;
  vec3 shallow = vec3(0.30, 0.66, 0.70);
  vec3 deep = vec3(0.015, 0.17, 0.27);
  vec3 water = mix(shallow, deep, smoothstep(-20.0, size.y * 0.34, depth));
  float shoal = 1.0 - smoothstep(0.0, 150.0, beach);
  water = mix(water, vec3(0.55, 0.80, 0.78), shoal * 0.85);
  float light = caustics((p + bend) * 0.0125);
  water += light * mix(0.16, 0.42, shoal) * vec3(0.75, 1.0, 0.95);
  water += glint * 0.12;
  vec2 at = (p + bend) / size;
  vec2 split = vec2(1.6 * under / size.x, 0.0);
  vec3 ink = vec3(texture(text, at - split).a, texture(text, at).a, texture(text, at + split).a);
  water = mix(water, vec3(1.0), ink);
  float lace = froth(p * 0.045 + vec2(time * 0.12, -time * 0.1)); float web = 1.0 - abs(froth(p * 0.03 - time * 0.07 + 5.0) - 0.47) * 9.0;
  float crest = 1.0 - smoothstep(1.5, 5.0 + lace * 9.0, depth);
  float near = 1.0 - smoothstep(0.0, 92.0, beach);
  float foam = smoothstep(0.1, 0.9, web) * near * 0.85;
  foam = max(foam, smoothstep(0.58, 0.76, lace + near * near * 0.3) * smoothstep(0.0, 0.35, near));
  foam = max(foam, 1.0 - smoothstep(3.0, 12.0, beach + lace * 6.0));
  water = mix(water, vec3(1.0), max(crest * 0.9, foam * 0.92));
  color = vec4(water, 1.0) * inside;
}`;

/** Paints the text as it sits on the page, so the water can bend it. */
const drawText = (source: HTMLElement, host: DOMRect, ratio: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(host.width * ratio);
  canvas.height = Math.round(host.height * ratio);
  const context = canvas.getContext("2d");
  if (!context) {
    return canvas;
  }
  const style = getComputedStyle(source);
  context.scale(ratio, ratio);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.fillStyle = "white";
  const ascent = context.measureText("x").fontBoundingBoxAscent;
  const range = document.createRange();
  const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    for (let index = 0; index < text.length; index += 1) {
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const box = range.getBoundingClientRect();
      context.fillText(
        text[index],
        box.left - host.left,
        box.top - host.top + ascent
      );
    }
  }
  return canvas;
};

/**
 * A sea across the bottom of its parent. It rises with `rise`, ripples under
 * the pointer and bends the text in `textRef` where it covers it.
 */
const Tide = ({
  textRef,
  level,
  rise,
  shore = false,
}: {
  textRef?: React.RefObject<HTMLElement | null>;
  /** Resting waterline, from 0 (top of the parent) to 1 (bottom). */
  level: number;
  /** 0 keeps the waterline at rest, 1 lifts it to the top. */
  rise?: MotionValue<number>;
  /** End in a beach instead of running to the bottom edge. */
  shore?: boolean;
}) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const gl = canvas?.getContext("webgl2", { antialias: false });
    if (!canvas || !host) {
      return;
    }
    if (!gl) {
      if (!shore) {
        canvas.style.background = `linear-gradient(transparent ${level * 100}%, #4ba7b1 0, #042b45)`;
      }
      return;
    }
    const program = createProgram(gl, WATER);
    if (!program) {
      return;
    }
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = {
      level: uniform("level"),
      ratio: uniform("ratio"),
      ripples: uniform("ripples"),
      shore: uniform("shore"),
      size: uniform("size"),
      time: uniform("time"),
    };
    const ripples = new Float32Array(MAX_RIPPLES * 3).fill(-1);
    const ratio = Math.min(devicePixelRatio, 1.5);
    let box = host.getBoundingClientRect();
    let frame = 0;
    let next = 0;
    let start = 0;
    let last = { x: -1e3, y: -1e3 };

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const draw = (now: number) => {
      start ||= now;
      const time = reduced ? 4 : (now - start) / 1000;
      const lifted = Math.min(Math.max(rise?.get() ?? 0, 0), 1);
      const arrive = 1 - (1 - Math.min(time / 1.6, 1)) ** 3;
      const surge = Math.sin(Math.min(time / 3.4, 1) * Math.PI) * 0.16;
      const rest = 1.1 + (level - 1.1) * arrive - surge * arrive;
      const line = rest + (-0.08 - rest) * lifted;
      gl.uniform1f(uniforms.time, time);
      gl.uniform1f(uniforms.level, (reduced ? level : line) * box.height);
      gl.uniform3fv(uniforms.ripples, ripples);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced) {
        frame = requestAnimationFrame(draw);
      }
    };

    const resize = () => {
      box = host.getBoundingClientRect();
      canvas.width = Math.round(box.width * ratio);
      canvas.height = Math.round(box.height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.size, box.width, box.height);
      gl.uniform1f(uniforms.ratio, ratio);
      gl.uniform1f(uniforms.shore, shore ? 1 : 0);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        textRef?.current
          ? drawText(textRef.current, box, ratio)
          : new ImageData(1, 1)
      );
      if (reduced) {
        draw(0);
      }
    };

    const onMove = (event: PointerEvent) => {
      const area = host.getBoundingClientRect();
      const x = event.clientX - area.left;
      const y = event.clientY - area.top;
      if (!start || Math.hypot(x - last.x, y - last.y) < 46) {
        return;
      }
      last = { x, y };
      ripples.set([x, y, (performance.now() - start) / 1000], next * 3);
      next = (next + 1) % MAX_RIPPLES;
    };

    const sizes = new ResizeObserver(resize);
    const views = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !reduced) {
        frame = requestAnimationFrame(draw);
      }
    });
    let live = true;
    const begin = async () => {
      await document.fonts.ready;
      if (live) {
        sizes.observe(host);
        views.observe(host);
      }
    };
    begin();
    if (!reduced) {
      host.addEventListener("pointermove", onMove);
    }
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      host.removeEventListener("pointermove", onMove);
    };
  }, [level, reduced, rise, shore, textRef]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
};

const LocalTime = () => {
  const [time, setTime] = React.useState("");

  React.useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: PERSON.timeZone,
    });
    const tick = () => setTime(format.format(new Date()));
    tick();
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="tabular-nums">
      {PERSON.city} {time}
    </span>
  );
};

const Header = () => (
  <header className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 pt-5 text-sm leading-snug md:grid-cols-12 md:px-6">
    <a
      href="#top"
      className={cn("w-fit rounded-sm font-medium md:col-span-3", FOCUS)}
    >
      {PERSON.name}
    </a>
    <p className="order-last col-span-2 max-w-sm md:order-none md:col-span-4">
      {PERSON.intro}
    </p>
    <div className="text-muted-foreground hidden md:col-span-3 md:block">
      <LocalTime />
    </div>
    <nav
      aria-label="Page"
      className="flex justify-end gap-4 md:col-span-2 md:gap-5"
    >
      {["Work", "About", "Contact"].map((label) => (
        <a
          key={label}
          href={`#${label.toLowerCase()}`}
          className={cn(
            "text-muted-foreground hover:text-foreground rounded-sm transition-colors",
            FOCUS
          )}
        >
          {label}
        </a>
      ))}
    </nav>
  </header>
);

const Hero = () => {
  const ref = React.useRef<HTMLElement>(null);
  const textRef = React.useRef<HTMLHeadingElement>(null);
  const { scrollYProgress } = useScroll({
    offset: ["start start", "end start"],
    target: ref,
  });
  const rise = useTransform(scrollYProgress, [0, 0.75], [0, 1]);

  return (
    <section ref={ref} className="relative flex h-svh min-h-[36rem] flex-col">
      <Header />
      <h1
        ref={textRef}
        className="mt-auto px-4 pb-[30svh] text-[clamp(2.4rem,9.6vw,11rem)] leading-[0.96] font-medium tracking-[-0.055em] md:px-6 md:pb-[24svh]"
      >
        {HEADLINE.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h1>
      <Tide textRef={textRef} level={0.67} rise={rise} shore />
    </section>
  );
};

/** Corner marks that jump to the photo under the pointer and lock on. */
const Viewfinder = ({
  layoutId,
  exposure,
}: {
  layoutId: string;
  exposure: string;
}) => (
  <motion.span
    aria-hidden
    layoutId={layoutId}
    transition={{ bounce: 0.3, duration: 0.5, type: "spring" }}
    className="pointer-events-none absolute inset-3 z-10 text-white"
  >
    <motion.span
      className="absolute inset-0"
      initial={{ opacity: 0.4, scale: 1.05 }}
      animate={{ opacity: [0.4, 1, 0.5, 1], scale: 1 }}
      transition={{ delay: 0.12, duration: 0.45 }}
    >
      {[
        "top-0 left-0 border-t-2 border-l-2",
        "top-0 right-0 border-t-2 border-r-2",
        "bottom-0 left-0 border-b-2 border-l-2",
        "right-0 bottom-0 border-r-2 border-b-2",
      ].map((corner) => (
        <span key={corner} className={cn("absolute size-5", corner)} />
      ))}
      <span className="absolute inset-x-0 bottom-3 text-center font-mono text-xs whitespace-pre [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]">
        {exposure}
      </span>
    </motion.span>
  </motion.span>
);

const TextToggle = <T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) => (
  <div role="group" aria-label={label} className="flex gap-3.5">
    {options.map((option) => (
      <button
        key={option}
        type="button"
        aria-pressed={option === value}
        onClick={() => onChange(option)}
        className={cn(
          "text-muted-foreground hover:text-foreground aria-pressed:text-foreground cursor-pointer rounded-sm py-1 capitalize transition-colors",
          FOCUS
        )}
      >
        {option}
      </button>
    ))}
  </div>
);

const Work = ({
  layoutScope,
  onOpen,
  photos,
  filter,
  setFilter,
}: {
  layoutScope: string;
  onOpen: (id: string) => void;
  photos: Photo[];
  filter: Filter;
  setFilter: (filter: Filter) => void;
}) => {
  const [view, setView] = React.useState<View>("grid");
  const [touched, setTouched] = React.useState(false);
  const [hovered, setHovered] = React.useState(PHOTOS[0].id);
  const [aimed, setAimed] = React.useState<string | null>(null);
  const preview = photos.find((photo) => photo.id === hovered) ?? photos[0];

  return (
    <section id="work" aria-label="Work" className="scroll-mt-4">
      <div className="bg-background/90 sticky top-0 z-20 flex items-center justify-between px-4 py-3 text-sm backdrop-blur-md md:px-6">
        <TextToggle
          label="Filter"
          options={FILTERS}
          value={filter}
          onChange={(next) => {
            setTouched(true);
            setFilter(next);
          }}
        />
        <TextToggle
          label="View"
          options={["grid", "list"] as const}
          value={view}
          onChange={(next) => {
            setTouched(true);
            setView(next);
          }}
        />
      </div>
      <div className="relative px-4 pt-4 md:px-6">
        <ul
          className={cn(
            view === "grid"
              ? "grid grid-cols-2 items-start gap-x-4 gap-y-10 md:grid-cols-12 md:gap-x-6 md:gap-y-20"
              : "flex flex-col md:w-7/12"
          )}
        >
          {photos.map((photo, index) => (
            <motion.li
              key={photo.id}
              layout="position"
              initial={touched ? { opacity: 0, scale: 0.96 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...SPRING, delay: index * 0.015 }}
              className={cn(
                view === "grid"
                  ? cn(index % 3 === 0 && "max-md:col-span-2", photo.place12)
                  : "border-border border-t last:border-b"
              )}
            >
              <button
                type="button"
                aria-label={`Open ${photo.title}, ${photo.place}`}
                onClick={() => onOpen(photo.id)}
                onPointerEnter={(event) => {
                  setHovered(photo.id);
                  if (event.pointerType === "mouse") {
                    setAimed(photo.id);
                  }
                }}
                onPointerLeave={() => setAimed(null)}
                onFocus={() => {
                  setHovered(photo.id);
                  setAimed(photo.id);
                }}
                onBlur={() => setAimed(null)}
                className={cn(
                  "group w-full cursor-pointer text-left text-sm",
                  FOCUS,
                  view === "grid"
                    ? "flex flex-col gap-2.5"
                    : "flex items-center gap-4 py-2"
                )}
              >
                <span
                  className={cn(
                    "relative shrink-0",
                    view === "grid" ? "w-full" : "w-14"
                  )}
                >
                  <motion.span
                    layout
                    transition={SPRING}
                    className={cn(
                      "bg-muted block overflow-hidden",
                      view === "grid" ? "w-full" : "h-14"
                    )}
                    style={{ aspectRatio: photo.ratio }}
                  >
                    <motion.span
                      className="block size-full"
                      initial={{
                        filter: "brightness(2.4) contrast(0.5) grayscale(1)",
                      }}
                      whileInView={{
                        filter: "brightness(1) contrast(1) grayscale(0)",
                      }}
                      viewport={{ margin: "0px 0px -12% 0px", once: true }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                    >
                      <motion.img
                        layoutId={`${layoutScope}-${photo.id}`}
                        src={photo.src}
                        alt={photo.alt}
                        loading={index < 3 ? "eager" : "lazy"}
                        draggable={false}
                        className="size-full object-cover"
                      />
                    </motion.span>
                  </motion.span>
                  {view === "grid" && aimed === photo.id && (
                    <Viewfinder
                      layoutId={`${layoutScope}-viewfinder`}
                      exposure={photo.exposure}
                    />
                  )}
                </span>
                <motion.span
                  key={view}
                  initial={touched ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3, duration: 0.3 }}
                  className={cn(
                    "flex min-w-0 gap-x-4",
                    view === "grid"
                      ? "justify-between"
                      : "text-muted-foreground group-hover:text-foreground group-focus-visible:text-foreground flex-1 items-center transition-colors"
                  )}
                >
                  <span
                    className={cn(
                      "truncate",
                      view === "list" && "text-foreground flex-1 text-base"
                    )}
                  >
                    {photo.title}
                  </span>
                  <span
                    className={cn(
                      "text-muted-foreground truncate",
                      view === "list" ? "w-32 max-sm:hidden" : "max-md:hidden"
                    )}
                  >
                    {photo.place}
                  </span>
                  {view === "list" && (
                    <span className="tabular-nums">{photo.year}</span>
                  )}
                </motion.span>
              </button>
            </motion.li>
          ))}
        </ul>
        <AnimatePresence>
          {view === "list" && preview && (
            <motion.div
              key="preview"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.25 } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              className="pointer-events-none absolute inset-y-0 right-6 w-[32%] pt-4 max-md:hidden"
            >
              <div className="sticky top-16 grid">
                <AnimatePresence initial={false}>
                  <motion.img
                    key={preview.id}
                    src={preview.src}
                    alt=""
                    initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
                    animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                    exit={{ opacity: 0.99 }}
                    transition={{ duration: 0.55, ease: RISE.ease }}
                    style={{ aspectRatio: 4 / 5 }}
                    className="col-start-1 row-start-1 w-full object-cover"
                  />
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};

const Lightbox = ({
  layoutScope,
  photo,
  position,
  onClose,
  onStep,
}: {
  layoutScope: string;
  photo: Photo;
  position: string;
  onClose: () => void;
  onStep: (step: number) => void;
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const before = document.activeElement;
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    ref.current?.focus({ preventScroll: true });
    return () => {
      document.documentElement.style.overflow = overflow;
      if (before instanceof HTMLElement) {
        before.focus({ preventScroll: true });
      }
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      onClose();
    } else if (event.key === "ArrowRight") {
      onStep(1);
    } else if (event.key === "ArrowLeft") {
      onStep(-1);
    } else if (event.key === "Tab") {
      const buttons = [
        ...event.currentTarget.querySelectorAll<HTMLElement>("button"),
      ];
      const edge = event.shiftKey ? buttons[0] : buttons.at(-1);
      const { activeElement } = document;
      if (activeElement === edge || activeElement === event.currentTarget) {
        event.preventDefault();
        (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
      }
    }
  };

  const control = cn(
    "hover:bg-muted grid size-10 cursor-pointer place-items-center rounded-full transition-colors",
    FOCUS
  );

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={photo.title}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 flex flex-col text-sm outline-none"
    >
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
        className="bg-background absolute inset-0"
      />
      <div className="pointer-events-none relative flex min-h-0 flex-1 items-center justify-center p-4 pt-6 md:p-8">
        <motion.img
          key={photo.id}
          layoutId={reduced ? undefined : `${layoutScope}-${photo.id}`}
          transition={SPRING}
          src={photo.src}
          alt={photo.alt}
          draggable={false}
          className="object-cover"
          style={{
            aspectRatio: photo.ratio,
            width: `min(100%, calc((100svh - 8.5rem) * ${photo.ratio}))`,
          }}
        />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="relative flex items-center gap-4 px-4 pb-4 md:px-6"
      >
        <p aria-live="polite" className="min-w-0 flex-1 truncate">
          {photo.title}
          <span className="text-muted-foreground">
            {" "}
            {photo.place}, {photo.year}
          </span>
        </p>
        <span className="text-muted-foreground tabular-nums">{position}</span>
        <div className="flex">
          <button
            type="button"
            aria-label="Previous photo"
            onClick={() => onStep(-1)}
            className={control}
          >
            <ArrowLeftIcon aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={() => onStep(1)}
            className={control}
          >
            <ArrowRightIcon aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={control}
          >
            <XIcon aria-hidden className="size-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const About = () => (
  <section
    id="about"
    className="grid scroll-mt-10 gap-x-6 gap-y-14 px-4 pt-32 md:grid-cols-12 md:px-6 md:pt-52"
  >
    <h2 className="text-muted-foreground text-sm md:col-span-3">About</h2>
    <div className="md:col-span-9">
      <p className="max-w-4xl text-2xl leading-[1.15] font-medium tracking-[-0.03em] text-pretty md:text-[2.75rem]">
        I grew up above a boatyard. I still work the same way: arrive early,
        talk first, and wait for the light to do something worth keeping.
      </p>
      <div className="mt-14 grid gap-12 text-sm md:mt-24 md:grid-cols-2 md:gap-6">
        <dl>
          {WORK_WITH.map(({ label, detail }) => (
            <div
              key={label}
              className="flex justify-between gap-6 border-t py-3 last:border-b"
            >
              <dt>{label}</dt>
              <dd className="text-muted-foreground text-right">{detail}</dd>
            </div>
          ))}
        </dl>
        <dl>
          {RECORD.map(({ year, detail }) => (
            <div
              key={detail}
              className="flex justify-between gap-6 border-t py-3 last:border-b"
            >
              <dt>{detail}</dt>
              <dd className="text-muted-foreground tabular-nums">{year}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  </section>
);

const Contact = () => {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PERSON.email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${PERSON.email}`;
    }
  };

  return (
    <footer
      id="contact"
      className="relative flex min-h-svh flex-col px-4 pt-32 pb-24 md:px-6 md:pt-52"
    >
      <p className="text-muted-foreground text-sm">
        Booking from March. Press to copy.
      </p>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${PERSON.email}`}
        className={cn(
          "group mt-3 grid w-fit max-w-full cursor-pointer overflow-hidden rounded-md pb-[0.12em] text-left text-[clamp(2.1rem,9.4vw,10rem)] leading-none font-medium tracking-[-0.055em]",
          FOCUS
        )}
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={copied ? "copied" : "email"}
            initial={{ y: "105%" }}
            animate={{ y: "0%" }}
            exit={{ y: "-105%" }}
            transition={{ duration: 0.5, ease: RISE.ease }}
            className="col-start-1 row-start-1"
          >
            {copied ? "Copied" : PERSON.email}
          </motion.span>
        </AnimatePresence>
      </button>
      <span role="status" className="sr-only">
        {copied ? "Email address copied" : ""}
      </span>
      <Tide level={0.72} />
      <div className="relative z-10 mt-auto flex flex-wrap items-center justify-between gap-4 pt-20 text-sm text-white">
        <span>{PERSON.name}</span>
        <div className="flex gap-5">
          {["Instagram", "Prints", "Newsletter"].map((label) => (
            <a
              key={label}
              href="#contact"
              className={cn(
                "inline-flex items-center gap-0.5 rounded-sm underline-offset-4 hover:underline",
                FOCUS
              )}
            >
              {label}
              <ArrowUpRightIcon aria-hidden className="size-3.5" />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export const Portfolio = ({
  className,
  ...props
}: React.ComponentProps<"div">) => {
  const layoutScope = React.useId();
  const [filter, setFilter] = React.useState<Filter>("All");
  const [openId, setOpenId] = React.useState<string | null>(null);

  const photos = PHOTOS.filter(
    (photo) => filter === "All" || photo.kind === filter
  );
  const openIndex = photos.findIndex((photo) => photo.id === openId);

  const step = (delta: number) =>
    setOpenId(photos[(openIndex + delta + photos.length) % photos.length].id);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        id="top"
        data-slot="portfolio"
        className={cn(
          "bg-background text-foreground min-h-svh overflow-x-clip",
          className
        )}
        {...props}
      >
        <main>
          <Hero />
          <Work
            layoutScope={layoutScope}
            photos={photos}
            filter={filter}
            setFilter={setFilter}
            onOpen={setOpenId}
          />
          <About />
        </main>
        <Contact />
        <AnimatePresence>
          {openIndex !== -1 && (
            <Lightbox
              key="lightbox"
              layoutScope={layoutScope}
              photo={photos[openIndex]}
              position={`${openIndex + 1} / ${photos.length}`}
              onClose={() => setOpenId(null)}
              onStep={step}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};
