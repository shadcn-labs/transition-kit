"use client";

import {
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SIZE = 200;
const CENTER = { x: 100, y: 98 };
const RADIUS = 94;
const CELL = 1.6;
const COLUMNS = Math.ceil(SIZE / CELL);
const FLAKES = 860;
/** Flakes that fall in front of everything and bury the feet of the number. */
const FRONT_FLAKES = 190;
/** Up to here flakes can land on the number, and after it on the scenery. */
const NUMBER_FLAKES = 470;
const BASELINE = 163;
const NUMBER_WIDTH = 132;
const NUMBER_SIZE = 54;
const SWAP_DELAY = 480;
const SHAKEN = 0.55;
const STIR_REACH = 26;

interface SceneLayer {
  /** An SVG path on a 200 by 200 stage. */
  d: string;
  fill: string;
  /** Snow falls past it instead of landing on it. */
  airy?: boolean;
}

interface FlurryScene {
  /** Sky colours, from the top down. */
  sky: [string, string, ...string[]];
  number: { face: string; side: string };
  base: { face: string; edge: string };
  layers: SceneLayer[];
}

const box = (x: number, y: number, width: number, height: number) =>
  `M${x} ${y}h${width}v${height}h${-width}Z`;

const pine = (x: number, foot: number, tall: number) => {
  const wide = tall * 0.27;
  const top = foot - tall;
  return [0, 1, 2]
    .map((tier) => {
      const peak = top + tier * tall * 0.23;
      const half = wide * (0.56 + tier * 0.22);
      const hem = peak + tall * 0.42;
      return `M${x} ${peak}L${x + half} ${hem}Q${x} ${hem + 3} ${x - half} ${hem}Z`;
    })
    .join("");
};

const windows = (
  x: number,
  y: number,
  columns: number,
  rows: number,
  skip: number
) => {
  let path = "";
  for (let index = 0; index < columns * rows; index += 1) {
    if ((index * 7 + skip) % 5 > 1) {
      path += box(
        x + (index % columns) * 6,
        y + Math.floor(index / columns) * 8,
        3,
        4.4
      );
    }
  }
  return path;
};

const FLURRY_SCENES = {
  cabin: {
    base: { edge: "#4a2a20", face: "#74432f" },
    layers: [
      {
        airy: true,
        d: "M150 34a13 13 0 1 0 13 17 11 11 0 0 1-13-17Z",
        fill: "#fff0c2",
      },
      {
        d: "M0 122Q34 96 70 112T140 104T200 116V200H0Z",
        fill: "#3b7089",
      },
      {
        d: [pine(30, 146, 62), pine(170, 146, 70), pine(150, 142, 46)].join(""),
        fill: "#1d4c5e",
      },
      { d: pine(48, 150, 82), fill: "#153c4c" },
      { d: box(118, 72, 9, 24), fill: "#7a4636" },
      { d: "M78 104H136V150H78Z", fill: "#a8623f" },
      {
        airy: true,
        d: "M78 113H136V115H78ZM78 124H136V126H78Z",
        fill: "#8d4f33",
      },
      { d: "M107 72 145 106 140 111 107 82 74 111 69 106Z", fill: "#5b3028" },
      { airy: true, d: "M107 82 134 106H80Z", fill: "#a8623f" },
      {
        airy: true,
        d: "M107 89a5.5 5.5 0 1 0 .1 0Z",
        fill: "#ffd98a",
      },
      {
        d: "M0 152Q50 138 104 146T200 144V200H0Z",
        fill: "#dcecf5",
      },
    ],
    number: { face: "#ff7559", side: "#b83b32" },
    sky: ["#122a48", "#2b5b7c", "#7fb2c0"],
  },
  city: {
    base: { edge: "#231b3f", face: "#3c3066" },
    layers: [
      {
        airy: true,
        d: "M138 66a20 20 0 1 0 .1 0Z",
        fill: "#ffd9a0",
      },
      {
        d: [
          box(14, 98, 22, 60),
          box(40, 84, 18, 70),
          box(76, 90, 22, 60),
          box(128, 94, 20, 60),
          box(160, 86, 24, 70),
        ].join(""),
        fill: "#7d3f7c",
      },
      {
        d: `${box(26, 108, 24, 50)}${box(56, 62, 26, 90)}${box(66, 50, 6, 14)}${box(100, 78, 30, 74)}${box(144, 104, 30, 50)}`,
        fill: "#53336f",
      },
      { d: "M99 78 115 62 131 78Z", fill: "#53336f" },
      { airy: true, d: box(68.4, 34, 1.2, 18), fill: "#53336f" },
      {
        airy: true,
        d: [
          windows(60.5, 69, 3, 8, 1),
          windows(106, 85, 4, 6, 3),
          windows(30, 114, 3, 4, 2),
          windows(149, 110, 4, 4, 0),
        ].join(""),
        fill: "#ffd27a",
      },
      {
        d: "M0 148Q56 140 100 147T200 146V200H0Z",
        fill: "#eadff0",
      },
    ],
    number: { face: "#ffc53d", side: "#c97a14" },
    sky: ["#35235f", "#8e4a86", "#f19a83"],
  },
  peaks: {
    base: { edge: "#123b3d", face: "#1f5c5b" },
    layers: [
      {
        d: "M0 118 30 84 52 104 84 58 112 98 132 76 166 112 200 88V200H0Z",
        fill: "#6fb3ad",
      },
      {
        d: "M-4 150 40 92 62 116 104 48 142 104 158 88 206 148Z",
        fill: "#2c7a7b",
      },
      {
        airy: true,
        d: "M104 48 142 104 158 88 206 148H120L112 104 118 84Z",
        fill: "#216467",
      },
      {
        airy: true,
        d: "M104 48 122 75 114 72 108 80 102 71 94 77 88 74Z",
        fill: "#eef8f6",
      },
      {
        airy: true,
        d: `${box(103.4, 32, 1.3, 17)}M104.7 32 118 36.5 104.7 41Z`,
        fill: "#ff8a5c",
      },
      {
        d: [pine(24, 152, 40), pine(40, 154, 30), pine(178, 152, 46)].join(""),
        fill: "#124547",
      },
      {
        d: "M0 150Q46 138 96 147T200 145V200H0Z",
        fill: "#dceeea",
      },
    ],
    number: { face: "#ff8a4c", side: "#b9481f" },
    sky: ["#0f4f5c", "#3f978f", "#c4e3c6"],
  },
} as const satisfies Record<string, FlurryScene>;

type FlurrySceneName = keyof typeof FLURRY_SCENES;

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

interface Flake {
  /** Where it comes to rest if nothing catches it on the way down. */
  floor: number;
  /** What it can land on, or null if it falls in front of everything. */
  layer: "number" | "scenery" | null;
  /** The grid cell it lies in, or -1 while it is in the air. */
  cell: number;
  resting: boolean;
  phase: number;
  size: number;
  speedX: number;
  speedY: number;
  x: number;
  y: number;
}

const layerOf = (index: number) => {
  if (index < FRONT_FLAKES) {
    return null;
  }
  return index < NUMBER_FLAKES ? "number" : "scenery";
};

const createFlakes = (): Flake[] =>
  Array.from({ length: FLAKES }, (_, index) => {
    const angle = Math.random() * Math.PI * 2;
    const reach = Math.sqrt(Math.random()) * (RADIUS - 4);
    return {
      cell: -1,
      floor: (index < NUMBER_FLAKES ? 164 : 151) + Math.random() * 13,
      layer: layerOf(index),
      phase: Math.random() * Math.PI * 2,
      resting: false,
      size: 0.8 + Math.random() * 0.85,
      speedX: 0,
      speedY: 0,
      x: CENTER.x + Math.cos(angle) * reach,
      y: CENTER.y + Math.sin(angle) * reach - 24,
    };
  });

interface Globe {
  backdrop: HTMLCanvasElement | null;
  energy: number;
  fade: number;
  fired: boolean;
  flakes: Flake[];
  held: boolean;
  last: { speedX: number; speedY: number; x: number; y: number };
  /** The pointer moving across the glass. */
  stir: { speedX: number; speedY: number; x: number; y: number } | null;
  /** For each layer, 1 where something stands and 2 where a flake lies. */
  solid: { number: Uint8Array; scenery: Uint8Array };
  spin: number;
  still: boolean;
  visible: boolean;
}

const createGlobe = (): Globe => ({
  backdrop: null,
  energy: 0.25,
  fade: 0,
  fired: false,
  flakes: createFlakes(),
  held: false,
  last: { speedX: 0, speedY: 0, x: 0, y: 0 },
  solid: {
    number: new Uint8Array(COLUMNS * COLUMNS),
    scenery: new Uint8Array(COLUMNS * COLUMNS),
  },
  spin: 1,
  still: false,
  stir: null,
  visible: false,
});

const loosen = (globe: Globe, flake: Flake) => {
  if (flake.layer && flake.cell !== -1) {
    globe.solid[flake.layer][flake.cell] = 0;
  }
  flake.cell = -1;
  flake.resting = false;
};

const fitNumber = (
  pen: CanvasRenderingContext2D,
  text: string,
  font: string
) => {
  pen.font = `800 ${NUMBER_SIZE}px ${font}`;
  const { width } = pen.measureText(text);
  const size = NUMBER_SIZE * Math.min(1, NUMBER_WIDTH / Math.max(width, 1));
  pen.font = `800 ${size}px ${font}`;
  pen.textAlign = "center";
};

/** Marks everything snow can land on: the scenery and the number itself. */
const buildSolid = (
  globe: Globe,
  scene: FlurryScene,
  text: string,
  font: string
) => {
  const canvas = document.createElement("canvas");
  canvas.width = COLUMNS;
  canvas.height = COLUMNS;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) {
    return;
  }
  pen.scale(1 / CELL, 1 / CELL);
  for (const flake of globe.flakes) {
    loosen(globe, flake);
  }
  const record = (cells: Uint8Array) => {
    const { data } = pen.getImageData(0, 0, COLUMNS, COLUMNS);
    for (let cell = 0; cell < cells.length; cell += 1) {
      cells[cell] = data[cell * 4 + 3] > 110 ? 1 : 0;
    }
  };
  fitNumber(pen, text, font);
  pen.fillText(text, CENTER.x, BASELINE);
  record(globe.solid.number);
  pen.clearRect(0, 0, SIZE, SIZE);
  for (const { airy, d } of scene.layers) {
    if (!airy) {
      pen.fill(new Path2D(d));
    }
  }
  record(globe.solid.scenery);
};

const paintBackdrop = (scene: FlurryScene, pixels: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = pixels;
  const pen = canvas.getContext("2d");
  if (!pen) {
    return canvas;
  }
  pen.scale(pixels / SIZE, pixels / SIZE);
  const sky = pen.createLinearGradient(0, 4, 0, 150);
  for (const [index, color] of scene.sky.entries()) {
    sky.addColorStop(index / (scene.sky.length - 1), color);
  }
  pen.fillStyle = sky;
  pen.fillRect(0, 0, SIZE, SIZE);
  for (const { d, fill } of scene.layers) {
    pen.fillStyle = fill;
    pen.fill(new Path2D(d));
  }
  return canvas;
};

const cellAt = (x: number, y: number) =>
  Math.floor(y / CELL) * COLUMNS + Math.floor(x / CELL);

const rest = (cells: Uint8Array, flake: Flake, cell: number) => {
  cells[cell] = 2;
  flake.cell = cell;
  flake.resting = true;
  flake.speedX = 0;
  flake.speedY = 0;
  flake.x = ((cell % COLUMNS) + 0.5) * CELL + Math.sin(flake.phase) * 0.6;
  flake.y = (Math.floor(cell / COLUMNS) + 0.7) * CELL;
};

/** Lets a flake lie down where it is, roll to one side, or fall on. */
const land = (solid: Uint8Array, flake: Flake) => {
  const cell = cellAt(flake.x, flake.y);
  if (solid[cell] !== 0 || solid[cell + COLUMNS] === 0) {
    return;
  }
  const side = Math.sin(flake.phase * 9) > 0 ? 1 : -1;
  const sticks = Math.sin(flake.phase * 31) > 0.1;
  for (const step of sticks ? [] : [side, -side]) {
    if (solid[cell + step] === 0 && solid[cell + COLUMNS + step] === 0) {
      flake.x += step * CELL;
      flake.y += CELL * 0.5;
      return;
    }
  }
  rest(solid, flake, cell);
};

const keepInside = (flake: Flake) => {
  const across = flake.x - CENTER.x;
  const down = flake.y - CENTER.y;
  const distance = Math.hypot(across, down);
  const limit = RADIUS - 2;
  if (distance > limit) {
    const outward = (flake.speedX * across + flake.speedY * down) / distance;
    flake.x = CENTER.x + (across / distance) * limit;
    flake.y = CENTER.y + (down / distance) * limit;
    if (outward > 0) {
      flake.speedX -= (across / distance) * outward * 1.4;
      flake.speedY -= (down / distance) * outward * 1.4;
    }
  }
};

const drift = (globe: Globe, flake: Flake, seconds: number, time: number) => {
  const { energy, spin } = globe;
  const across = (flake.x - CENTER.x) / RADIUS;
  const down = (flake.y - CENTER.y) / RADIUS;
  const gust = energy * 150;
  const wave = flake.phase + time * (1.4 + energy * 4);
  const windX =
    -down * spin * gust + Math.sin(flake.y * 0.06 + wave) * (6 + gust * 0.55);
  const windY =
    across * spin * gust +
    Math.cos(flake.x * 0.07 + wave * 1.3) * (3 + gust * 0.55) +
    (24 + flake.size * 15) * (1 - energy * 1.5);
  const grip = Math.min(1, 3.6 * seconds);
  flake.speedX += (windX - flake.speedX) * grip;
  flake.speedY += (windY - flake.speedY) * grip;
  flake.x += flake.speedX * seconds;
  flake.y += flake.speedY * seconds;
  keepInside(flake);
  if (energy > 0.3) {
    return;
  }
  if (flake.y >= flake.floor) {
    flake.y = flake.floor;
    flake.resting = true;
  } else if (flake.layer) {
    land(globe.solid[flake.layer], flake);
  }
};

const isHeldUp = ({ solid }: Globe, { cell, layer }: Flake) => {
  if (!layer || cell === -1) {
    return true;
  }
  const below = cell + COLUMNS;
  return [below, below - 1, below + 1].some((at) => solid[layer][at] !== 0);
};

/** Snow near a passing pointer is swept up, as if the glass were touched. */
const stirSnow = (globe: Globe) => {
  const { stir } = globe;
  if (!stir) {
    return;
  }
  globe.stir = null;
  for (const flake of globe.flakes) {
    const across = flake.x - stir.x;
    const down = flake.y - stir.y;
    const near = 1 - Math.hypot(across, down) / STIR_REACH;
    if (near > 0) {
      loosen(globe, flake);
      flake.speedX += (stir.speedX * 0.5 + across * 2) * near;
      flake.speedY += (stir.speedY * 0.5 - 60) * near;
    }
  }
};

/** Moves all the snow on by one step and says whether any is still falling. */
const stepSnow = (globe: Globe, seconds: number, time: number) => {
  let falling = false;
  const lift = clamp((globe.energy - 0.3) * 14 * seconds);
  for (const flake of globe.flakes) {
    if (flake.resting) {
      if ((lift && Math.random() < lift) || !isHeldUp(globe, flake)) {
        loosen(globe, flake);
      }
    } else {
      drift(globe, flake, seconds, time);
    }
    falling ||= !flake.resting;
  }
  globe.energy *= Math.exp(-1.15 * seconds);
  return falling;
};

const settleSnow = (globe: Globe) => {
  globe.energy = 0;
  for (let step = 0; step < 700; step += 1) {
    if (!stepSnow(globe, 1 / 40, step / 40)) {
      return;
    }
  }
};

const drawFlakes = (
  pen: CanvasRenderingContext2D,
  flakes: Flake[],
  from: number,
  to: number
) => {
  for (const [color, lower] of [
    ["#a9bddb", 0.9],
    ["#ffffff", 0],
  ] as const) {
    pen.beginPath();
    for (let index = from; index < to; index += 1) {
      const { resting, size, x, y } = flakes[index];
      const radius = resting ? size * 1.5 : size;
      if (resting || !lower) {
        pen.moveTo(x + radius, y + lower);
        pen.arc(x, y + lower, radius, 0, Math.PI * 2);
      }
    }
    pen.fillStyle = color;
    pen.fill();
  }
};

const drawNumber = (
  pen: CanvasRenderingContext2D,
  { number }: FlurryScene,
  text: string,
  font: string
) => {
  fitNumber(pen, text, font);
  pen.fillStyle = number.side;
  for (let depth = 5; depth > 0; depth -= 1) {
    pen.fillText(text, CENTER.x + depth * 0.55, BASELINE + depth * 0.35);
  }
  pen.fillStyle = number.face;
  pen.fillText(text, CENTER.x, BASELINE);
};

const drawGlobe = (
  canvas: HTMLCanvasElement,
  globe: Globe,
  scene: FlurryScene,
  text: string,
  font: string
) => {
  const pen = canvas.getContext("2d");
  if (!pen || !globe.backdrop) {
    return;
  }
  const scale = canvas.width / SIZE;
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  pen.clearRect(0, 0, SIZE, SIZE);
  pen.save();
  pen.beginPath();
  pen.arc(CENTER.x, CENTER.y, RADIUS, 0, Math.PI * 2);
  pen.clip();
  pen.drawImage(globe.backdrop, 0, 0, SIZE, SIZE);
  drawFlakes(pen, globe.flakes, NUMBER_FLAKES, FLAKES);
  pen.globalAlpha = globe.fade;
  drawNumber(pen, scene, text, font);
  pen.globalAlpha = 1;
  drawFlakes(pen, globe.flakes, FRONT_FLAKES, NUMBER_FLAKES);
  const haze = clamp((globe.energy - 0.3) * 1.1, 0, 0.62);
  if (haze) {
    pen.fillStyle = `rgb(238 245 252 / ${haze})`;
    pen.fillRect(0, 0, SIZE, SIZE);
  }
  drawFlakes(pen, globe.flakes, 0, FRONT_FLAKES);
  pen.restore();
};

const FlurryCard = ({
  className,
  ...props
}: React.ComponentProps<"article">) => (
  <article
    data-slot="flurry-card"
    {...props}
    className={cn(
      "bg-card text-card-foreground flex min-w-0 flex-col rounded-3xl border p-6",
      className
    )}
  />
);

type FlurryCardGlobeProps = Omit<
  React.ComponentProps<typeof motion.button>,
  "children" | "value"
> & {
  scene: FlurrySceneName | FlurryScene;
  /** Stands inside the globe. Up to six characters read best. */
  value: string;
  /** Engraved on the base. */
  label: string;
  /** Called once for every shake, by hand, click or keyboard. */
  onShake?: () => void;
};

const FlurryCardGlobe = ({
  scene: sceneProp,
  value,
  label,
  onShake,
  onClick,
  onDragEnd,
  onDragStart,
  onPointerDown,
  onPointerMove,
  className,
  style,
  ...props
}: FlurryCardGlobeProps) => {
  const scene: FlurryScene =
    typeof sceneProp === "string" ? FLURRY_SCENES[sceneProp] : sceneProp;
  const reduced = useReducedMotion() ?? false;
  const shineId = React.useId();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const globeRef = React.useRef<Globe | null>(null);
  const fontRef = React.useRef("sans-serif");
  const draggedRef = React.useRef(false);
  const [shown, setShown] = React.useState({ label, value });
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const tilt = useSpring(
    useTransform(x, (left) => clamp(left * 0.22, -16, 16)),
    { damping: 14, stiffness: 260 }
  );

  const getGlobe = React.useCallback(() => {
    globeRef.current ??= createGlobe();
    return globeRef.current;
  }, []);

  React.useEffect(() => {
    if (shown.value === value && shown.label === label) {
      return;
    }
    const globe = getGlobe();
    globe.still = false;
    if (!reduced) {
      globe.energy = Math.max(globe.energy, 1);
    }
    const timer = window.setTimeout(
      () => setShown({ label, value }),
      reduced ? 0 : SWAP_DELAY
    );
    return () => window.clearTimeout(timer);
  }, [getGlobe, label, reduced, shown, value]);

  React.useEffect(() => {
    const { current: canvas } = canvasRef;
    if (!canvas) {
      return;
    }
    const globe = getGlobe();
    fontRef.current = getComputedStyle(canvas).fontFamily;
    let gone = false;
    const build = () => {
      if (gone) {
        return;
      }
      buildSolid(globe, scene, shown.value, fontRef.current);
      if (reduced) {
        settleSnow(globe);
        globe.fade = 1;
      }
      globe.still = false;
    };
    build();
    const face = `800 40px ${fontRef.current}`;
    const load = async () => {
      if (!document.fonts.check(face)) {
        await document.fonts.load(face);
        build();
      }
    };
    void load();
    return () => {
      gone = true;
    };
  }, [getGlobe, reduced, scene, shown.value]);

  React.useEffect(() => {
    const { current: canvas } = canvasRef;
    if (!canvas) {
      return;
    }
    const globe = getGlobe();
    const measure = () => {
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const pixels = Math.round(canvas.clientWidth * density);
      if (pixels) {
        canvas.width = pixels;
        canvas.height = pixels;
        globe.backdrop = paintBackdrop(scene, pixels);
        globe.still = false;
      }
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(canvas);
    const sight = new IntersectionObserver(([entry]) => {
      globe.visible = entry?.isIntersecting ?? true;
    });
    sight.observe(canvas);
    return () => {
      resize.disconnect();
      sight.disconnect();
    };
  }, [getGlobe, scene]);

  /** The snow is left behind when the glass around it speeds up or stops. */
  const feelShake = (globe: Globe, seconds: number) => {
    const { last } = globe;
    const speedX = (x.get() - last.x) / seconds;
    const speedY = (y.get() - last.y) / seconds;
    const jerkX = clamp(speedX - last.speedX, -900, 900);
    const jerkY = clamp(speedY - last.speedY, -900, 900);
    globe.last = { speedX, speedY, x: x.get(), y: y.get() };
    const jerk = Math.hypot(jerkX, jerkY);
    if (jerk < 40) {
      return;
    }
    globe.energy = Math.min(1.15, globe.energy + jerk * 0.00032);
    globe.spin = clamp(globe.spin + jerkX * 0.002, -1, 1);
    for (const flake of globe.flakes) {
      if (!flake.resting) {
        flake.speedX -= jerkX * 0.16;
        flake.speedY -= jerkY * 0.16;
      }
    }
    if (globe.held && !globe.fired && globe.energy > SHAKEN) {
      globe.fired = true;
      onShake?.();
    }
  };

  useAnimationFrame((time, delta) => {
    const globe = getGlobe();
    const { current: canvas } = canvasRef;
    const seconds = clamp(delta / 1000, 0.001, 0.034);
    if (!canvas || !globe.visible) {
      return;
    }
    if (!reduced) {
      feelShake(globe, seconds);
    }
    if (globe.still && globe.energy < 0.3) {
      return;
    }
    stirSnow(globe);
    const falling = !reduced && stepSnow(globe, seconds, time / 1000);
    const target = shown.value === value ? 1 : 0;
    globe.fade = reduced
      ? 1
      : clamp(globe.fade + Math.sign(target - globe.fade) * seconds * 3.2);
    drawGlobe(canvas, globe, scene, shown.value, fontRef.current);
    globe.still = !falling && globe.fade === target;
  });

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const globe = getGlobe();
    if (reduced || globe.held || event.pointerType !== "mouse") {
      return;
    }
    const area = event.currentTarget.getBoundingClientRect();
    const scale = SIZE / area.width;
    globe.stir = {
      speedX: clamp(event.movementX * scale * 22, -240, 240),
      speedY: clamp(event.movementY * scale * 22, -240, 240),
      x: (event.clientX - area.left) * scale,
      y: (event.clientY - area.top) * scale,
    };
    globe.still = false;
  };

  const shake = () => {
    if (!reduced) {
      const globe = getGlobe();
      globe.still = false;
      globe.energy = 1;
      globe.spin = globe.spin > 0 ? -1 : 1;
      const side = globe.spin * 16;
      animate(x, [null, side, -side, side * 0.7, -side * 0.4, 0], {
        duration: 0.62,
        ease: "easeInOut",
      });
      animate(y, [null, -10, -4, -8, 0], { duration: 0.62, ease: "easeInOut" });
    }
    onShake?.();
  };

  return (
    <motion.button
      type="button"
      data-slot="flurry-card-globe"
      aria-label={`Shake the snow globe: ${shown.value} ${shown.label}`}
      drag={!reduced}
      dragConstraints={{ bottom: 0, left: 0, right: 0, top: 0 }}
      dragElastic={0.5}
      dragTransition={{ bounceDamping: 13, bounceStiffness: 320 }}
      {...props}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        draggedRef.current = false;
      }}
      onDragStart={(event, info) => {
        const globe = getGlobe();
        draggedRef.current = true;
        globe.held = true;
        globe.fired = false;
        onDragStart?.(event, info);
      }}
      onDragEnd={(event, info) => {
        getGlobe().held = false;
        onDragEnd?.(event, info);
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        handlePointerMove(event);
      }}
      onClick={(event) => {
        onClick?.(event);
        if (event.detail > 0 && draggedRef.current) {
          return;
        }
        shake();
      }}
      style={{ originY: 0.9, rotate: tilt, x, y, ...style }}
      className={cn(
        "group relative mx-auto block aspect-[200/226] w-full max-w-64 cursor-grab touch-pan-y rounded-[45%_45%_12%_12%] outline-none select-none active:cursor-grabbing",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-x-0 top-0 aspect-square w-full"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 200 226"
        className="absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <radialGradient id={`${shineId}-ball`} cx="0.42" cy="0.36" r="0.64">
            <stop offset="0.66" stopColor="#0b1530" stopOpacity="0" />
            <stop offset="1" stopColor="#0b1530" stopOpacity="0.42" />
          </radialGradient>
          <linearGradient id={`${shineId}-gloss`} x1="0" y1="0" x2="0.6" y2="1">
            <stop stopColor="#fff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${shineId}-turn`}>
            <stop stopColor="#000" stopOpacity="0.28" />
            <stop offset="0.24" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.38" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="98" r="94" fill={`url(#${shineId}-ball)`} />
        <circle
          cx="100"
          cy="98"
          r="93.2"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.35"
          strokeWidth="1.6"
        />
        <path
          d="M22 88C24 52 48 25 82 18c6-1 7 5 1 7C55 34 38 56 33 88c-1 7-11 7-11 0Z"
          fill={`url(#${shineId}-gloss)`}
        />
        <path
          d="M176 122c-5 17-14 29-26 38"
          fill="none"
          stroke="#fff"
          strokeLinecap="round"
          strokeOpacity="0.4"
          strokeWidth="3"
        />
        <circle
          cx="100"
          cy="98"
          r="97.5"
          fill="none"
          strokeWidth="4"
          className="stroke-ring/60 opacity-0 transition-opacity group-focus-visible:opacity-100"
        />
        <ellipse cx="100" cy="220" rx="76" ry="7" fill="#000" opacity="0.14" />
        {["face", "turn"].map((coat) => (
          <g
            key={coat}
            fill={coat === "face" ? scene.base.face : `url(#${shineId}-turn)`}
          >
            <path d="M42 176Q100 190 158 176L164 186V213Q100 230 36 213V186Z" />
          </g>
        ))}
        <path
          d="M42 176Q100 190 158 176L164 186Q100 201 36 186Z"
          fill={scene.base.edge}
        />
        <path
          d="M42 176Q100 190 158 176"
          fill="none"
          stroke="#fff"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
        <path
          d="M41 177.5Q100 192 159 177.5"
          fill="none"
          stroke="#e8c177"
          strokeLinecap="round"
          strokeWidth="3.5"
        />
        <path
          d="M47 199Q100 208 153 199V211.5Q100 220.5 47 211.5Z"
          fill="#e8c177"
          stroke="#8a6225"
          strokeOpacity="0.5"
          strokeWidth="0.8"
        />
        <text
          x="100"
          y="212.9"
          textAnchor="middle"
          fill="#33240c"
          fontSize="9.4"
          fontWeight="700"
        >
          {shown.label}
        </text>
      </svg>
    </motion.button>
  );
};

const FlurryCardTitle = ({
  children,
  className,
  ...props
}: React.ComponentProps<"h3">) => (
  <h3
    data-slot="flurry-card-title"
    {...props}
    className={cn("mt-7 text-lg font-semibold tracking-tight", className)}
  >
    {children}
  </h3>
);

const FlurryCardText = ({ className, ...props }: React.ComponentProps<"p">) => (
  <p
    data-slot="flurry-card-text"
    {...props}
    className={cn("text-muted-foreground mt-1 text-sm text-pretty", className)}
  />
);

export { FlurryCard, FlurryCardGlobe, FlurryCardText, FlurryCardTitle };
export type { FlurryCardGlobeProps, FlurryScene, FlurrySceneName, SceneLayer };
