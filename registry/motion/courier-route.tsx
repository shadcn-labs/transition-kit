"use client";

import { Plane, Ship, Truck } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  motionValue,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.18, duration: 0.5, type: "spring" } as const;
const ICONS = { air: Plane, road: Truck, sea: Ship };
const TRIPS = {
  air: { length: 170, seconds: 5.2 },
  road: { length: 150, seconds: 4.2 },
  sea: { length: 130, seconds: 5 },
};
const LOADING = 0.6;
const RELEASE = 0.76;
const HOP = 0.85;
/** Where the parcel rides, from the middle of each vehicle. */
const SEATS = {
  air: [1.4, 0.62, 0],
  road: [-2.1, 1.95, 0.55],
  sea: [9.4, 2.35, 0],
} as const;
const SIGN = 64;

type CourierMode = keyof typeof TRIPS;

interface CourierOption {
  id: string;
  label: string;
  mode: CourierMode;
  /** Days in transit. */
  days: number;
  /** 0 is shown as "Free". */
  price: number;
  /** One short line, such as "Signature on delivery". */
  note?: string;
}

interface Trip {
  id: number;
  mode: CourierMode;
  progress: MotionValue<number>;
}

type Vec3 = readonly [number, number, number];
type Look = readonly [number, number, number, number];
type Warp = (point: Vec3) => Vec3;

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const random = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43_758.5453;
  return x - Math.floor(x);
};

const linear = (channel: number) =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const MATERIAL = {
  brick: 9,
  cardboard: 11,
  cloth: 13,
  cloud: 14,
  corrugated: 12,
  foliage: 5,
  glass: 2,
  grass: 6,
  headlight: 16,
  homeWindow: 4,
  lamp: 15,
  matte: 0,
  metal: 17,
  paint: 1,
  road: 7,
  text: 18,
  tiles: 10,
  water: 8,
  window: 3,
  wood: 19,
} as const;

const look = (hex: string, material: keyof typeof MATERIAL = "matte"): Look => {
  const at = (index: number) =>
    linear(Number.parseInt(hex.slice(index, index + 2), 16) / 255);
  return [at(1), at(3), at(5), MATERIAL[material]];
};
/** A negative red stands for the accent colour, which the shader fills in. */
const accent = (material: keyof typeof MATERIAL = "paint"): Look => [
  -1,
  1,
  1,
  MATERIAL[material],
];

const WHITE = look("#f6f1e7", "paint");
const CREAM = look("#f3e6cf");
const INK = look("#2b2a2e", "paint");
const RUBBER = look("#26262a");
const STEEL = look("#c9ccd1", "metal");
const WOOD = look("#b98350", "wood");
const DARK_WOOD = look("#7d5433", "wood");
const GLASS = look("#9fc4d6", "glass");
const CARDBOARD = look("#c8925a", "cardboard");
const STONE = look("#b9b2a6");
const LEAVES = [
  look("#5f9a3c", "foliage"),
  look("#78ac42", "foliage"),
  look("#4c8a45", "foliage"),
  look("#d99a35", "foliage"),
];

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const minus = (a: Vec3, b: Vec3): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const unit = (a: Vec3): Vec3 => {
  const size = Math.hypot(...a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

type Matrix = number[];
const multiply = (a: Matrix, b: Matrix): Matrix =>
  Array.from({ length: 16 }, (_, index) => {
    const row = index % 4;
    const column = index - row;
    return (
      a[row] * b[column] +
      a[row + 4] * b[column + 1] +
      a[row + 8] * b[column + 2] +
      a[row + 12] * b[column + 3]
    );
  });

const compose = (
  at: Vec3,
  turn: Vec3 = [0, 0, 0],
  size: Vec3 = [1, 1, 1]
): Matrix => {
  const [sx, sy, sz] = turn.map(Math.sin);
  const [cx, cy, cz] = turn.map(Math.cos);
  return [
    cz * cy * size[0],
    sz * cy * size[0],
    -sy * size[0],
    0,
    (cz * sy * sx - sz * cx) * size[1],
    (sz * sy * sx + cz * cx) * size[1],
    cy * sx * size[1],
    0,
    (cz * sy * cx + sz * sx) * size[2],
    (sz * sy * cx - cz * sx) * size[2],
    cy * cx * size[2],
    0,
    at[0],
    at[1],
    at[2],
    1,
  ];
};
const IDENTITY = compose([0, 0, 0]);

const carry = (m: Matrix, [x, y, z]: Vec3, w = 1): Vec3 => [
  m[0] * x + m[4] * y + m[8] * z + m[12] * w,
  m[1] * x + m[5] * y + m[9] * z + m[13] * w,
  m[2] * x + m[6] * y + m[10] * z + m[14] * w,
];

const perspective = (
  fov: number,
  aspect: number,
  near: number,
  far: number
) => {
  const f = 1 / Math.tan(fov / 2);
  return [
    f / aspect,
    0,
    0,
    0,
    0,
    f,
    0,
    0,
    0,
    0,
    (far + near) / (near - far),
    -1,
    0,
    0,
    (2 * far * near) / (near - far),
    0,
  ];
};

const view = (eye: Vec3, target: Vec3, up: Vec3 = [0, 1, 0]) => {
  const z = unit(minus(eye, target));
  const x = unit(cross(up, z));
  const y = cross(z, x);
  return {
    matrix: [
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -dot(x, eye),
      -dot(y, eye),
      -dot(z, eye),
      1,
    ],
    x,
    y,
    z,
  };
};

const flat = (width: number, height: number, depth: number): Matrix => [
  1 / width,
  0,
  0,
  0,
  0,
  1 / height,
  0,
  0,
  0,
  0,
  -1 / depth,
  0,
  0,
  0,
  0,
  1,
];

interface Placing {
  turn?: Vec3;
  size?: Vec3;
  warp?: Warp;
}

const BOX_GRID = [-1, -0.45, -0, 0, 0.45, 1];
const SMALL_GRID = [-1, -0, 0, 1];

interface Stamp {
  data: number[];
  faces: number[];
}

/** Collects shapes into one vertex list. */
const createModel = () => {
  const data: number[] = [];
  const faces: number[] = [];
  let origin: Matrix = IDENTITY;

  const place = (
    points: { at: Vec3; normal: Vec3 }[],
    corners: number[],
    at: Vec3,
    paint: Look,
    { turn, size = [1, 1, 1], warp }: Placing
  ) => {
    const first = data.length / 10;
    const matrix = multiply(origin, compose(at, turn, size));
    const lean = multiply(
      origin,
      compose([0, 0, 0], turn, [1 / size[0], 1 / size[1], 1 / size[2]])
    );
    for (const point of points) {
      let { at: spot, normal } = point;
      if (warp) {
        const side = unit(
          cross(normal, Math.abs(normal[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])
        );
        const other = cross(normal, side);
        const e = 0.004;
        const near = (way: Vec3): Vec3 =>
          warp([
            spot[0] + way[0] * e,
            spot[1] + way[1] * e,
            spot[2] + way[2] * e,
          ]);
        const moved = warp(spot);
        normal = unit(
          cross(minus(near(side), moved), minus(near(other), moved))
        );
        spot = moved;
      }
      data.push(
        ...carry(matrix, spot),
        ...unit(carry(lean, normal, 0)),
        ...paint
      );
    }
    for (const corner of corners) {
      faces.push(first + corner);
    }
  };

  const box = (
    [width, height, depth]: Vec3,
    round: number,
    at: Vec3,
    paint: Look,
    placing: Placing = {}
  ) => {
    const half: Vec3 = [width / 2, height / 2, depth / 2];
    const r = Math.min(round, ...half);
    const grid = r > 0.24 ? BOX_GRID : SMALL_GRID;
    const points: { at: Vec3; normal: Vec3 }[] = [];
    const corners: number[] = [];
    const count = grid.length;
    for (let face = 0; face < 6; face += 1) {
      const axis = face % 3;
      const way = face < 3 ? 1 : -1;
      const first = points.length;
      for (const u of grid) {
        for (const v of grid) {
          const q = [0, 0, 0];
          q[axis] = way;
          q[(axis + 1) % 3] = u;
          q[(axis + 2) % 3] = v;
          const normal = unit(q as unknown as Vec3);
          const spot = q.map((value, index) => {
            const side = value < 0 || Object.is(value, -0) ? -1 : 1;
            return side * (half[index] - r) + normal[index] * r;
          }) as unknown as Vec3;
          points.push({ at: spot, normal });
        }
      }
      for (let u = 0; u < count - 1; u += 1) {
        for (let v = 0; v < count - 1; v += 1) {
          const a = first + u * count + v;
          corners.push(a, a + 1, a + count, a + 1, a + count + 1, a + count);
        }
      }
    }
    place(points, corners, at, paint, placing);
  };

  /** Turns a profile of [radius, height] pairs, bottom to top, round the y axis. */
  const lathe = (
    profile: readonly (readonly [number, number])[],
    at: Vec3,
    paint: Look,
    {
      segments = 20,
      arc = [0, Math.PI * 2],
      ...placing
    }: Placing & { segments?: number; arc?: readonly [number, number] } = {}
  ) => {
    const points: { at: Vec3; normal: Vec3 }[] = [];
    const corners: number[] = [];
    const slopes = profile.slice(1).map(([r, y], index) => {
      const [before, low] = profile[index];
      return unit([y - low, before - r, 0]);
    });
    const round = (index: number, other: number) => {
      const own = slopes[index];
      const next = slopes[other];
      return next && dot(own, next) > 0.55
        ? unit([own[0] + next[0], own[1] + next[1], 0])
        : own;
    };
    for (const [index] of slopes.entries()) {
      const first = points.length;
      for (const [end, normal] of [
        [index, round(index, index - 1)],
        [index + 1, round(index, index + 1)],
      ] as const) {
        const [r, y] = profile[end];
        for (let step = 0; step <= segments; step += 1) {
          const angle = mix(arc[0], arc[1], step / segments);
          const c = Math.cos(angle);
          const s = Math.sin(angle);
          points.push({
            at: [r * c, y, r * s],
            normal: [normal[0] * c, normal[1], normal[0] * s],
          });
        }
      }
      for (let step = 0; step < segments; step += 1) {
        const a = first + step;
        const b = a + segments + 1;
        corners.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    place(points, corners, at, paint, placing);
  };

  const ball = (
    radius: number,
    at: Vec3,
    paint: Look,
    {
      lumps = 0,
      seed = 0,
      rows = 8,
      ...placing
    }: Placing & { lumps?: number; seed?: number; rows?: number } = {}
  ) => {
    const profile = Array.from({ length: rows + 1 }, (_, row) => {
      const angle = (row / rows - 0.5) * Math.PI;
      return [radius * Math.cos(angle), radius * Math.sin(angle)] as const;
    });
    lathe(profile, at, paint, {
      segments: rows + 5,
      warp: lumps
        ? ([x, y, z]) => {
            const k = 3.4 / radius;
            const swell =
              1 +
              lumps *
                Math.sin(x * k + seed) *
                Math.sin(y * k + seed * 1.7) *
                Math.cos(z * k - seed);
            return [x * swell, y * swell, z * swell];
          }
        : undefined,
      ...placing,
    });
  };

  const sheet = (
    columns: number[],
    rows: number[],
    height: (x: number, z: number) => number,
    paint: Look
  ) => {
    const points = rows.flatMap((z) =>
      columns.map((x) => ({
        at: [x, height(x, z), z] as Vec3,
        normal: unit([
          height(x - 0.4, z) - height(x + 0.4, z),
          0.8,
          height(x, z - 0.4) - height(x, z + 0.4),
        ]),
      }))
    );
    const corners: number[] = [];
    for (let row = 0; row < rows.length - 1; row += 1) {
      for (let column = 0; column < columns.length - 1; column += 1) {
        const a = row * columns.length + column;
        const b = a + columns.length;
        corners.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    place(points, corners, [0, 0, 0], paint, {});
  };

  const gable = (
    width: number,
    height: number,
    depth: number,
    at: Vec3,
    paint: Look
  ) => {
    for (const side of [1, -1]) {
      const z = (depth / 2) * side;
      place(
        [
          { at: [-width / 2, 0, z], normal: [0, 0, side] },
          { at: [width / 2, 0, z], normal: [0, 0, side] },
          { at: [0, height, z], normal: [0, 0, side] },
        ],
        [0, 1, 2],
        at,
        paint,
        {}
      );
    }
  };

  /** The text itself is a texture: red and green hold the place to read it. */
  const text = (at: Vec3, row: number, height = 2) => {
    const first = data.length / 10;
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      data.push(
        at[0] + x * height * 4,
        at[1] + (y * height) / 2,
        at[2],
        0,
        0,
        1,
        (x + 1) / 2,
        (row + (1 - y) / 2) / 2,
        0,
        MATERIAL.text
      );
    }
    faces.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };

  /** Copies a finished shape in, which is far quicker than building it again. */
  const stamp = (source: Stamp, at: Vec3, spin: number, size: number) => {
    const first = data.length / 10;
    const c = Math.cos(spin);
    const s = Math.sin(spin);
    for (let i = 0; i < source.data.length; i += 10) {
      const [x, y, z, nx, ny, nz, red, green, blue, what] = source.data.slice(
        i,
        i + 10
      );
      data.push(
        at[0] + (x * c + z * s) * size,
        at[1] + y * size,
        at[2] + (z * c - x * s) * size,
        nx * c + nz * s,
        ny,
        nz * c - nx * s,
        red,
        green,
        blue,
        what
      );
    }
    for (const corner of source.faces) {
      faces.push(first + corner);
    }
  };

  return {
    ball,
    box,
    data,
    faces,
    gable,
    group: (at: Vec3, build: () => void, turn?: Vec3, size?: Vec3) => {
      const before = origin;
      origin = multiply(origin, compose(at, turn, size));
      build();
      origin = before;
    },
    lathe,
    sheet,
    stamp,
    text,
  };
};

type Model = ReturnType<typeof createModel>;

const disc = (radius: number, thick: number, round = 0.12) =>
  [
    [0, -thick / 2],
    [radius - round, -thick / 2],
    [radius - round * 0.3, -thick / 2 + round * 0.3],
    [radius, -thick / 2 + round],
    [radius, thick / 2 - round],
    [radius - round * 0.3, thick / 2 - round * 0.3],
    [radius - round, thick / 2],
    [0, thick / 2],
  ] as const;

const growTree = (m: Model, seed: number) => {
  m.lathe(
    [
      [0.42, -0.4],
      [0.26, 0.5],
      [0.2, 2.6],
    ],
    [0, 0, 0],
    DARK_WOOD,
    { segments: 8 }
  );
  const paint = LEAVES[Math.floor(random(seed + 3) * 3.35)] ?? LEAVES[0];
  m.ball(1.55, [0, 3.7, 0], paint, { lumps: 0.13, seed });
  for (let index = 0; index < 4; index += 1) {
    const angle = index * 1.57 + random(seed + index) * 1.2;
    m.ball(
      0.85 + random(seed + index * 5) * 0.4,
      [
        Math.cos(angle) * 1.15,
        3 + random(seed + index * 9) * 1.7,
        Math.sin(angle) * 1.05,
      ],
      paint,
      { lumps: 0.13, rows: 7, seed: seed + index }
    );
  }
};

const growPine = (m: Model, seed: number) => {
  m.lathe(
    [
      [0.3, -0.5],
      [0.24, 1.2],
    ],
    [0, 0, 0],
    DARK_WOOD,
    { segments: 7 }
  );
  for (let tier = 0; tier < 4; tier += 1) {
    const r = 1.75 - tier * 0.38;
    m.lathe(
      [
        [0, 0.16],
        [r * 0.93, -0.12],
        [r, 0.02],
        [r * 0.55, 0.85],
        [0.03, 1.75],
      ],
      [0, 1.1 + tier * 1.05, 0],
      look(tier % 2 ? "#3f7d55" : "#37704c", "foliage"),
      {
        segments: 14,
        turn: [0, tier * 1.3, 0],
        warp: ([px, py, pz]) => {
          const wave =
            1 + 0.07 * Math.sin(Math.atan2(pz, px) * 7 + seed) * (1 - py / 2);
          return [px * wave, py, pz * wave];
        },
      }
    );
  }
};

const growBush = (m: Model, seed: number) => {
  const paint = LEAVES[Math.floor(random(seed) * 3)] ?? LEAVES[0];
  for (let index = 0; index < 3; index += 1) {
    m.ball(
      0.55 + random(seed + index) * 0.35,
      [(index - 1) * 0.75, 0.4, random(seed + index * 3) * 0.5],
      paint,
      { lumps: 0.14, rows: 7, seed: seed + index }
    );
  }
  for (let index = 0; index < 3; index += 1) {
    m.ball(
      0.15,
      [
        (random(seed + index * 7) - 0.5) * 2,
        0.95 + random(seed + index) * 0.25,
        0.55,
      ],
      index % 2 ? look("#f5c94b") : look("#f4efe6"),
      { rows: 5 }
    );
  }
};

const PLANTS = { bush: growBush, pine: growPine, tree: growTree };
const grown = new Map<string, Stamp>();

const plant = (m: Model, kind: keyof typeof PLANTS, at: Vec3, seed: number) => {
  const variant = Math.floor(random(seed + 0.5) * 5);
  const key = `${kind}${variant}`;
  let source = grown.get(key);
  if (!source) {
    const model = createModel();
    PLANTS[kind](model, variant + 1);
    source = model;
    grown.set(key, model);
  }
  m.stamp(source, at, seed, 0.78 + random(seed) * 0.5);
};

const addCrate = (m: Model, at: Vec3, size: Vec3, turn = 0) => {
  m.group(at, () => {
    m.box(size, 0.09, [0, size[1] / 2, 0], CARDBOARD);
    m.box(
      [0.42, size[1] + 0.03, size[2] + 0.03],
      0.08,
      [0, size[1] / 2, 0],
      look("#ecd3a4", "paint")
    );
  }, [0, turn, 0]);
};

const addWindow = (
  m: Model,
  at: Vec3,
  width: number,
  height: number,
  pane: "window" | "homeWindow"
) => {
  m.box([width + 0.34, height + 0.34, 0.3], 0.07, at, WHITE);
  m.box(
    [width, height, 0.12],
    0.03,
    [at[0], at[1], at[2] + 0.14],
    look("#8fb9cc", pane)
  );
  m.box([0.11, height, 0.12], 0.03, [at[0], at[1], at[2] + 0.2], WHITE);
  m.box([width, 0.11, 0.12], 0.03, [at[0], at[1], at[2] + 0.2], WHITE);
  m.box(
    [width + 0.6, 0.2, 0.62],
    0.06,
    [at[0], at[1] - height / 2 - 0.22, at[2] + 0.12],
    STONE
  );
};

const addStudio = (m: Model) => {
  m.box([11, 7.6, 7], 0.12, [0, 3.7, 0], look("#c9694b", "brick"));
  m.box([11.5, 0.5, 7.5], 0.14, [0, 0.2, 0], STONE);
  m.box([11.7, 0.55, 7.7], 0.16, [0, 7.65, 0], CREAM);
  m.box([11, 0.2, 7], 0.05, [0, 7.9, 0], look("#6d6a6a"));
  for (const x of [-3.6, 0, 3.6]) {
    addWindow(m, [x, 5.6, 3.5], 1.7, 1.7, "window");
  }
  m.box([4.6, 3.7, 0.3], 0.08, [-2.6, 2, 3.5], CREAM);
  for (let row = 0; row < 8; row += 1) {
    m.box(
      [4, 0.38, 0.2],
      0.09,
      [-2.6, 0.55 + row * 0.41, 3.66],
      look("#d9d6cd", "metal")
    );
  }
  addWindow(m, [2.7, 2, 3.5], 3.6, 2, "window");
  for (let index = 0; index < 8; index += 1) {
    const x = 0.55 + index * 0.62;
    const paint = index % 2 ? WHITE : accent("cloth");
    m.box([0.62, 0.13, 2], 0.05, [x, 3.55, 4.35], paint, {
      turn: [0.42, 0, 0],
    });
    m.lathe(
      [
        [0, -0.31],
        [0.31, 0],
        [0.31, 0.12],
      ],
      [x, 3.08, 5.24],
      paint,
      { segments: 10, size: [1, 1, 0.22] }
    );
  }
  for (const x of [-4.2, 4.2]) {
    m.box([0.24, 1.6, 0.24], 0.05, [x, 8.5, 2.4], DARK_WOOD);
  }
  m.box([1.5, 1, 1.4], 0.1, [-3.4, 8.4, -1.6], look("#aeb3b5", "metal"));
  addCrate(m, [-5.9, 0.05, 4.9], [1.5, 1.2, 1.4], 0.2);
  addCrate(m, [-5.7, 1.25, 4.8], [1.1, 0.8, 1], -0.25);
  addCrate(m, [-7.5, 0.05, 4.6], [1.2, 1, 1.2], -0.15);
};

const HOUSE_DOOR: Vec3 = [1.9, 0.62, 3.12];

const addHouse = (m: Model) => {
  m.box([9, 5.2, 6], 0.12, [0, 2.6, 0], CREAM);
  m.box([9.4, 0.6, 6.4], 0.12, [0, 0.2, 0], STONE);
  m.gable(9, 3.7, 6, [0, 5.1, 0], CREAM);
  const slope = Math.atan2(3.7, 4.5);
  for (const side of [-1, 1]) {
    m.box(
      [6.7, 0.42, 7.4],
      0.14,
      [side * 2.55, 6.92, 0],
      look("#59606e", "tiles"),
      { turn: [0, 0, -side * slope] }
    );
    m.box([6.75, 0.5, 0.26], 0.07, [side * 2.55, 6.86, 3.74], WHITE, {
      turn: [0, 0, -side * slope],
    });
  }
  m.lathe(
    [
      [0.1, -3.6],
      [0.24, -3.6],
      [0.24, 3.8],
      [0.1, 3.8],
    ],
    [0, 8.95, 0],
    look("#4a505c"),
    { segments: 8, turn: [Math.PI / 2, 0, 0] }
  );
  m.box([1.4, 3.2, 1.4], 0.08, [2.7, 8, -0.9], look("#b9654a", "brick"));
  m.box([1.7, 0.36, 1.7], 0.1, [2.7, 9.6, -0.9], STONE);
  m.lathe(
    [
      [0.36, 0],
      [0.4, 0.55],
      [0.28, 0.55],
    ],
    [2.7, 9.75, -0.9],
    look("#8d4b36"),
    { segments: 12 }
  );
  m.lathe(disc(0.8, 0.26, 0.08), [0, 6.7, 3.04], WHITE, {
    turn: [Math.PI / 2, 0, 0],
  });
  m.lathe(disc(0.6, 0.2, 0.04), [0, 6.7, 3.14], look("#8fb9cc", "homeWindow"), {
    turn: [Math.PI / 2, 0, 0],
  });
  addWindow(m, [-2.2, 2.9, 3], 2.4, 1.9, "homeWindow");
  m.box([3, 0.5, 0.7], 0.1, [-2.2, 1.45, 3.4], WOOD);
  for (let index = 0; index < 7; index += 1) {
    const x = -3.4 + index * 0.4;
    m.ball(0.26, [x, 1.8, 3.42], LEAVES[index % 3], { lumps: 0.1, rows: 5 });
    m.ball(
      0.14,
      [x, 2.02, 3.55],
      index % 2 ? look("#f2a7b5") : look("#f8f1e4"),
      { rows: 5 }
    );
  }
  m.box([2.6, 4.1, 0.3], 0.08, [HOUSE_DOOR[0] + 0.9, 2.55, 3], WHITE);
  m.box(
    [1.9, 3.7, 0.1],
    0.02,
    [HOUSE_DOOR[0] + 0.9, 2.45, 3.13],
    look("#ffd98a", "homeWindow")
  );
  m.box([4.6, 0.42, 2.3], 0.12, [1.9, 0.2, 4.3], STONE);
  m.box([5.2, 0.2, 1.3], 0.08, [1.9, 0.08, 5.8], STONE);
  m.box([0.2, 0.2, 0.7], 0.05, [4.45, 4, 3.3], INK);
  m.lathe(
    [
      [0.05, 0],
      [0.26, 0.05],
      [0.3, 0.55],
      [0.08, 0.72],
    ],
    [4.45, 3.35, 3.65],
    look("#ffdf9c", "lamp"),
    { segments: 10 }
  );
  m.box([0.22, 2, 0.22], 0.05, [-6.4, 1, 5.6], DARK_WOOD);
  m.box([0.95, 0.85, 1.35], 0.4, [-6.4, 2.3, 5.6], accent());
};

const addDoor = (m: Model) => {
  m.box([1.8, 3.6, 0.2], 0.07, [0.9, 1.8, 0], accent());
  for (const y of [0.95, 2.6]) {
    m.box([1.2, 1.15, 0.12], 0.05, [0.9, y, 0.09], accent());
  }
  m.ball(0.13, [1.52, 1.75, 0.2], look("#e9c46a", "metal"), { rows: 6 });
};

const addBarn = (m: Model, x: number, z: number) => {
  m.group([x, 0, z], () => {
    const red = look("#b23a2e", "wood");
    m.box([9, 5, 8], 0.1, [0, 2.5, 0], red);
    m.gable(9, 3.4, 8, [0, 4.95, 0], red);
    for (const side of [-1, 1]) {
      m.box(
        [5.9, 0.36, 9],
        0.12,
        [side * 2.45, 6.75, 0],
        look("#e8e2d6", "corrugated"),
        { turn: [0, 0, -side * Math.atan2(3.4, 4.5)] }
      );
    }
    m.box([3.9, 3.9, 0.2], 0.05, [0, 1.95, 4.02], WHITE);
    m.box([3.4, 3.5, 0.2], 0.05, [0, 1.8, 4.1], red);
    for (const turn of [-1, 1]) {
      m.box([4.6, 0.3, 0.14], 0.04, [0, 1.8, 4.24], WHITE, {
        turn: [0, 0, turn * 0.8],
      });
    }
    m.lathe(
      [
        [1.8, 0],
        [1.8, 8],
        [1.5, 9],
        [0.8, 9.7],
        [0, 9.9],
      ],
      [7.2, 0, -0.5],
      look("#c7cbcc", "corrugated")
    );
    for (const [bx, bz] of [
      [-6.4, 4.2],
      [-8.8, 3.6],
      [9.8, 4.4],
    ]) {
      m.lathe(disc(1.1, 1.8, 0.2), [bx, 1.05, bz], look("#dcb457", "wood"), {
        turn: [Math.PI / 2, 0, bx * 0.1],
      });
    }
  });
};

const shade = (x: number, z: number, sea: boolean, length: number) => {
  const roll =
    5.2 +
    3.4 * Math.sin(x * 0.05 + 1) +
    1.9 * Math.sin(x * 0.11 + z * 0.09) +
    1.2 * Math.sin(z * 0.17 + x * 0.03);
  const far = smooth(-70, -120, z) * (9 + 7 * Math.sin(x * 0.034 + 2));
  if (!sea) {
    return roll * smooth(-19, -52, z) + far - 0.02;
  }
  const coast = Math.max(smooth(16, 6, x), smooth(length - 16, length - 6, x));
  const land = coast * smooth(-4.6, -6, z);
  return mix(
    -4 + 8 * smooth(-82, -100, z) + far,
    roll * smooth(-22, -56, z) + far - 0.02,
    land
  );
};

const span = (from: number, to: number, step: number) =>
  Array.from(
    { length: Math.floor((to - from) / step) + 1 },
    (_, index) => from + index * step
  );

const buildWorld = (mode: CourierMode) => {
  const m = createModel();
  const { length } = TRIPS[mode];
  const sea = mode === "sea";
  const height = (x: number, z: number) => shade(x, z, sea, length);
  m.sheet(
    span(-130, length + 130, sea ? 2 : 3),
    [
      ...span(-130, -64, 6),
      ...span(-60, -8, 2.6),
      ...span(-6.6, -4, 0.4),
      0,
      8,
      16,
      26,
    ],
    height,
    look("#669f3e", "grass")
  );
  m.group([-16, 0, -13], () => addStudio(m));
  m.group([length + 17, 0, -13], () => addHouse(m));
  plant(m, "bush", [length + 12.2, 0, -8.6], 21);
  plant(m, "bush", [length + 22.6, 0, -9], 34);

  for (let index = 0; index < 9; index += 1) {
    const x = -64 + index * ((length + 130) / 8) + random(index + 30) * 9;
    const size = 0.75 + random(index) * 0.6;
    for (let puff = 0; puff < 5; puff += 1) {
      m.ball(
        (2.9 - Math.abs(puff - 2) * 0.75 + random(index * 7 + puff)) * size,
        [
          x + (puff - 2) * 2.5 * size,
          19 + random(index + 4) * 8 + (puff % 2) * 1.2,
          -78 - random(index + 9) * 14,
        ],
        look("#ffffff", "cloud"),
        { lumps: 0.1, seed: index + puff, size: [1, 0.72, 0.8] }
      );
    }
  }

  const clear = (x: number, room = 12) =>
    Math.abs(x + 16) > room && Math.abs(x - length - 17) > room;
  for (let index = 0; index < (sea ? 90 : 52); index += 1) {
    const x = -70 + random(index + 50) * (length + 140);
    const z = -18 - random(index + 80) * 42;
    const y = height(x, z);
    if (y > -0.5) {
      plant(m, random(index) > 0.45 ? "pine" : "tree", [x, y - 0.2, z], index);
    }
  }

  if (sea) {
    for (const [from, to] of [
      [-79, 11],
      [length - 11, length + 79],
    ]) {
      for (const x of span(from + 4.5, to - 4.5, 9)) {
        m.box([9, 3.4, 4.6], 0.12, [x, -1.6, -6.4], look("#c0b8a8", "brick"));
        m.box([8.97, 0.36, 4.9], 0.1, [x, 0.02, -6.4], look("#d8d0c1"));
      }
      for (const x of span(from + 5, to - 3, 7)) {
        m.lathe(
          [
            [0.32, 0],
            [0.26, 0.6],
            [0.46, 0.7],
            [0.4, 0.95],
            [0, 1],
          ],
          [x, 0.15, -4.5],
          INK,
          { segments: 10 }
        );
        m.lathe(
          Array.from({ length: 9 }, (_, step) => {
            const angle = (step / 8) * Math.PI * 2;
            return [
              0.7 - 0.22 * Math.cos(angle),
              0.22 * Math.sin(angle),
            ] as const;
          }),
          [x + 3.5, -1.1, -4],
          RUBBER,
          { segments: 14, turn: [Math.PI / 2, 0, 0] }
        );
      }
    }
    m.group([length * 0.42, -1.4, -36], () => {
      for (let index = 0; index < 9; index += 1) {
        m.ball(
          2.4 + random(index) * 2,
          [(index - 4) * 2.1, -0.6, random(index + 3) * 3],
          index % 3 ? look("#8a877f") : look("#6f9a48", "foliage"),
          { lumps: 0.16, seed: index }
        );
      }
      for (let band = 0; band < 5; band += 1) {
        const r = 2 - band * 0.2;
        m.lathe(
          [
            [r, 0],
            [r - 0.2, 2.5],
          ],
          [0, 1.8 + band * 2.5, 0],
          band % 2 ? look("#d23b32", "paint") : WHITE
        );
      }
      m.lathe(disc(1.8, 0.35), [0, 14.4, 0], INK);
      m.lathe(disc(0.85, 1.7), [0, 15.3, 0], look("#ffe3a1", "lamp"));
      m.lathe(
        [
          [1.3, 0],
          [1.2, 0.2],
          [0, 1.4],
        ],
        [0, 16.1, 0],
        look("#d23b32", "paint")
      );
    });
    return m;
  }

  m.sheet(
    span(-130, length + 130, 8),
    [-5.42, -5.3, 3.7, 3.82],
    (_, z) => (z < -5.35 || z > 3.75 ? -0.1 : 0.12),
    look("#5c5b60", "road")
  );
  if (mode === "road") {
    addBarn(m, 66, -22);
  } else {
    addBarn(m, 92, -24);
    m.lathe(
      [
        [0.1, 0],
        [0.1, 4.4],
      ],
      [10, 0, -8],
      WHITE,
      { segments: 8 }
    );
    m.lathe(
      [
        [0.55, 0],
        [0.5, 1],
        [0.28, 2.6],
      ],
      [10.1, 4.1, -8],
      look("#ee7a30", "cloth"),
      { segments: 12, turn: [0, 0, -1.4] }
    );
  }
  for (const x of span(-58, length + 60, 3.4)) {
    if (clear(x, 13)) {
      m.box([0.3, 1.7, 0.3], 0.07, [x, 0.75, -7.4], WOOD, {
        turn: [0, 0, (random(x) - 0.5) * 0.12],
      });
      for (const y of [0.72, 1.3]) {
        m.box([3.4, 0.2, 0.13], 0.05, [x + 1.7, y, -7.25], WOOD, {
          turn: [0, 0, (random(x + y) - 0.5) * 0.04],
        });
      }
    }
  }
  for (let index = 0; index < 16; index += 1) {
    const x = -50 + (index * (length + 100)) / 15 + random(index) * 4;
    if (clear(x, 11)) {
      plant(m, "tree", [x, -0.1, -11.5 - random(index + 5) * 3], index + 200);
    }
    plant(m, "bush", [x + 5, 0, 6.6 + random(index + 2) * 1.4], index + 60);
  }
  return m;
};

const cab: Warp = ([x, y, z]) => {
  const up = clamp((y - 0.1) / 1.9);
  return [x - (x > 0 ? up * 0.75 : 0), y, z * (1 - up * 0.1)];
};

const buildTruck = (m: Model) => {
  const paint = accent();
  m.box([11, 0.5, 2.6], 0.12, [0, 1.25, 0], INK);
  m.box([7, 0.4, 4.1], 0.1, [-2.1, 1.75, 0], WOOD);
  for (const side of [-1, 1]) {
    for (const y of [2.35, 2.95]) {
      m.box([6.9, 0.36, 0.2], 0.07, [-2.1, y, side * 1.98], WOOD);
    }
    for (const x of [-5.3, -3.2, -1.1, 1.1]) {
      m.box([0.3, 1.75, 0.22], 0.06, [x, 2.45, side * 2.12], paint);
    }
  }
  for (const y of [2.35, 2.95]) {
    m.box([0.2, 0.36, 3.9], 0.07, [-5.5, y, 0], WOOD);
    m.box([0.2, 0.36, 3.9], 0.07, [1.32, y, 0], WOOD);
  }
  m.box([3.5, 3.9, 4], 0.55, [3.35, 3.15, 0], paint, { warp: cab });
  m.box([1.5, 1.75, 3.9], 0.5, [5.3, 2.05, 0], paint);
  m.box([0.24, 1.35, 3.2], 0.1, [4.86, 3.85, 0], GLASS, {
    turn: [0, 0, 0.36],
  });
  for (const side of [-1, 1]) {
    m.box([1.7, 1.3, 0.2], 0.12, [3.2, 3.85, side * 1.87], GLASS);
    m.box([0.5, 0.12, 0.16], 0.05, [2.7, 2.75, side * 2.02], STEEL);
    m.box([0.16, 0.7, 0.42], 0.08, [4.55, 3.7, side * 2.35], INK);
    m.lathe(disc(0.4, 0.26, 0.1), [6.04, 2.15, side * 1.35], STEEL, {
      turn: [0, 0, -Math.PI / 2],
    });
    m.lathe(
      disc(0.3, 0.2, 0.08),
      [6.16, 2.15, side * 1.35],
      look("#fff1c9", "headlight"),
      { turn: [0, 0, -Math.PI / 2] }
    );
    m.box([0.14, 0.34, 0.5], 0.05, [-5.62, 1.75, side * 1.6], look("#d8262c"));
    for (const x of [-3.4, 4.2]) {
      m.lathe(
        [
          [1.32, -0.5],
          [1.45, -0.42],
          [1.45, 0.42],
          [1.32, 0.5],
        ],
        [x, 1.18, side * 1.78],
        x > 0 ? paint : INK,
        { arc: [Math.PI, Math.PI * 2], turn: [Math.PI / 2, 0, 0] }
      );
    }
  }
  m.box([0.16, 0.85, 2], 0.06, [6.03, 1.95, 0], STEEL);
  for (const y of [1.75, 1.95, 2.15]) {
    m.box([0.1, 0.07, 1.8], 0.03, [6.12, y, 0], INK);
  }
  m.box([0.45, 0.5, 4.2], 0.18, [6.15, 1.15, 0], STEEL);
  m.lathe(
    [
      [0.17, 0],
      [0.17, 3.6],
      [0.11, 3.6],
    ],
    [1.72, 1.9, -1.75],
    STEEL,
    { segments: 10 }
  );
  addCrate(m, [-4.3, 1.95, -0.7], [1.5, 1.3, 1.6], 0.08);
  addCrate(m, [0.2, 1.95, -0.8], [1.4, 1, 1.5], -0.1);
};

const buildWheel = (m: Model) => {
  m.lathe(
    [
      [0.62, -0.42],
      [0.98, -0.42],
      [1.12, -0.3],
      [1.14, 0],
      [1.12, 0.3],
      [0.98, 0.42],
      [0.62, 0.42],
    ],
    [0, 0, 0],
    RUBBER,
    { segments: 26, turn: [Math.PI / 2, 0, 0] }
  );
  m.lathe(disc(0.66, 0.7, 0.1), [0, 0, 0], STEEL, {
    turn: [Math.PI / 2, 0, 0],
  });
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2;
    m.lathe(
      disc(0.12, 0.8, 0.03),
      [Math.cos(angle) * 0.38, Math.sin(angle) * 0.38, 0],
      INK,
      { segments: 8, turn: [Math.PI / 2, 0, 0] }
    );
  }
  m.lathe(disc(0.2, 0.92, 0.08), [0, 0, 0], accent(), {
    segments: 12,
    turn: [Math.PI / 2, 0, 0],
  });
  for (let index = 0; index < 18; index += 1) {
    const angle = (index / 18) * Math.PI * 2;
    m.box(
      [0.14, 0.12, 0.72],
      0.03,
      [Math.cos(angle) * 1.13, Math.sin(angle) * 1.13, 0],
      RUBBER,
      { turn: [0, 0, angle + Math.PI / 2] }
    );
  }
};

const wing: Warp = ([x, y, z]) => {
  const out = Math.abs(z) / 8.5;
  return [
    x * (1 - out * out * 0.35) - out * 0.3,
    y * (1 - Math.max(0, -x) * 0.28) + out * 0.75,
    z,
  ];
};

const belly: Warp = ([x, y, z]) => [x - (y < 0 ? y * y * 0.022 : 0), y, z];

const buildPlane = (m: Model) => {
  const along: Vec3 = [0, 0, -Math.PI / 2];
  m.lathe(
    [
      [0, -7.4],
      [0.3, -7.2],
      [0.75, -5],
      [1.35, -2],
      [1.62, 0.6],
      [1.62, 2.8],
    ],
    [0, 4.3, 0],
    WHITE,
    { segments: 28, turn: along, warp: belly }
  );
  m.lathe(
    [
      [1.63, 2.3],
      [1.68, 2.35],
      [1.68, 3.1],
      [1.63, 3.15],
    ],
    [0, 4.3, 0],
    WHITE,
    { segments: 28, turn: along }
  );
  m.lathe(
    [
      [1.63, 2.8],
      [1.7, 3.2],
      [1.55, 4.7],
      [1.25, 5.1],
      [0.5, 5.15],
    ],
    [0, 4.3, 0],
    accent(),
    { segments: 28, turn: along }
  );
  for (let index = 0; index < 7; index += 1) {
    const angle = (index / 7) * Math.PI * 2;
    m.lathe(
      disc(0.24, 0.5, 0.06),
      [5, 4.3 + Math.sin(angle) * 0.85, Math.cos(angle) * 0.85],
      INK,
      { segments: 9, turn: along }
    );
  }
  m.ball(1.2, [0.9, 5.65, 0], GLASS, { rows: 12, size: [1.75, 0.85, 0.85] });
  for (const x of [-0.2, 1.1, 2.2]) {
    m.lathe(
      Array.from({ length: 7 }, (_, step) => {
        const angle = (step / 6) * Math.PI * 2;
        return [
          (x === 1.1 ? 1.05 : 0.88) - 0.06 * Math.cos(angle),
          0.06 * Math.sin(angle),
        ] as const;
      }),
      [x, 5.62, 0],
      WHITE,
      { segments: 20, turn: along }
    );
  }
  m.box([3.2, 0.5, 17], 0.24, [1, 3.55, 0], accent(), { warp: wing });
  for (const side of [-1, 1]) {
    m.box([3.3, 0.54, 1], 0.24, [0.98, 3.56, side * 6.2], WHITE, {
      warp: ([x, y, z]) => {
        const [wx, wy] = wing([x, y, z + side * 6.2]);
        return [wx, wy, z];
      },
    });
    m.lathe(disc(0.82, 0.7, 0.12), [1.9, 0.85, side * 1.9], RUBBER, {
      turn: [Math.PI / 2, 0, 0],
    });
    m.lathe(disc(0.4, 0.8, 0.08), [1.9, 0.85, side * 1.9], STEEL, {
      turn: [Math.PI / 2, 0, 0],
    });
    m.box([0.3, 2.9, 0.24], 0.1, [1.6, 2.2, side * 1.65], STEEL, {
      turn: [-side * 0.16, 0, -0.2],
    });
    m.lathe(disc(0.32, 0.12, 0.04), [-3.2, 4.35, side * 1.08], GLASS, {
      segments: 14,
      turn: [Math.PI / 2, 0, 0],
    });
    m.lathe(disc(0.32, 0.12, 0.04), [-1.9, 4.4, side * 1.33], GLASS, {
      segments: 14,
      turn: [Math.PI / 2, 0, 0],
    });
  }
  m.box([1.9, 0.3, 6], 0.14, [-6.4, 4.35, 0], accent(), {
    warp: ([x, y, z]) => [x - Math.abs(z) * 0.16, y, z],
  });
  m.box([2, 3, 0.32], 0.15, [-6.5, 5.7, 0], accent(), {
    warp: ([x, y, z]) => [
      (x + (y > 0 ? 0 : 0.1)) * (1 - (y + 1.5) * 0.12) - (y + 1.5) * 0.3,
      y,
      z,
    ],
  });
  m.lathe(disc(0.36, 0.4, 0.08), [-6.6, 2.9, 0], RUBBER, {
    segments: 14,
    turn: [Math.PI / 2, 0, 0],
  });
  m.box([0.18, 1.2, 0.18], 0.05, [-6.5, 3.4, 0], STEEL);
};

const buildPropeller = (m: Model) => {
  m.lathe(
    [
      [0.5, -0.1],
      [0.46, 0.3],
      [0.26, 0.75],
      [0, 0.95],
    ],
    [0, 0, 0],
    WHITE,
    { turn: [0, 0, -Math.PI / 2] }
  );
  for (const angle of [0, 2.094, 4.189]) {
    m.group(
      [0.12, 0, 0],
      () =>
        m.box([0.14, 2.5, 0.5], 0.06, [0, 1.35, 0], DARK_WOOD, {
          warp: ([x, y, z]) => [x + z * 0.4, y, z * (1 - y * y * 0.12)],
        }),
      [angle, 0, 0]
    );
  }
};

const hull: Warp = ([x, y, z]) => {
  const bow = clamp((x - 1) / 9.4);
  const stern = clamp((-x - 7) / 3.2);
  const deep = clamp((1.6 - y) / 4.2);
  return [
    x + bow * (y + 1) * 0.5,
    y + bow * bow * 1.4 * clamp((y + 2) / 3),
    z *
      (1 - bow ** 2.1 * 0.97) *
      (1 - stern * stern * 0.3) *
      (1 - deep * deep * 0.34),
  ];
};

const buildShip = (m: Model) => {
  const slab = (y: number, tall: number, paint: Look, wide = 6.2) => {
    for (let index = 0; index < 11; index += 1) {
      const x = -9.5 + index * 1.9;
      m.box([1.94, tall, wide], 0.02, [0, 0, 0], paint, {
        warp: ([px, py, pz]) => hull([px + x, py + y, pz]),
      });
    }
  };
  slab(-1.6, 1.5, look("#b5352c", "paint"));
  slab(0.15, 2.05, INK);
  slab(1.32, 0.34, accent(), 6.5);
  slab(1.3, 0.2, look("#c98f5c", "wood"), 5.7);
  const boxes = [
    accent("corrugated"),
    look("#2f79b5", "corrugated"),
    look("#eeb03c", "corrugated"),
    look("#3b9a78", "corrugated"),
  ];
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 2; row += 1) {
      const tall = column === 3 ? 1 : 2;
      for (let level = 0; level < tall; level += 1) {
        const pick = Math.floor(random(column * 5 + row * 3 + level * 11) * 4);
        m.box(
          [2.75, 1.6, 2.2],
          0.08,
          [-3.4 + column * 2.95, 2.35 + level * 1.65, row * 2.35 - 1.18],
          boxes[pick] ?? boxes[0]
        );
      }
    }
  }
  m.box([3.4, 4.4, 4.6], 0.24, [-7.4, 3.6, 0], WHITE);
  m.box([3.9, 1.7, 5.4], 0.26, [-7.2, 6.3, 0], WHITE);
  m.box([0.2, 0.85, 4.6], 0.08, [-5.25, 6.4, 0], GLASS);
  m.box([3, 0.85, 0.2], 0.08, [-7.2, 6.4, 2.68], look("#8fb9cc", "window"));
  m.box([4.1, 0.24, 5.7], 0.1, [-7.2, 7.25, 0], accent());
  for (const x of [-8.3, -7.3, -6.3]) {
    for (const y of [2.6, 4.3]) {
      m.lathe(disc(0.36, 0.16, 0.06), [x, y, 2.3], STEEL, {
        segments: 14,
        turn: [Math.PI / 2, 0, 0],
      });
      m.lathe(disc(0.25, 0.16, 0.03), [x, y, 2.36], look("#8fb9cc", "window"), {
        segments: 14,
        turn: [Math.PI / 2, 0, 0],
      });
    }
  }
  m.lathe(
    [
      [0.8, 0],
      [0.72, 2.2],
      [0.5, 2.2],
    ],
    [-8.2, 7.3, 0],
    accent(),
    { size: [1.2, 1, 0.9] }
  );
  m.lathe(
    [
      [0.79, 0],
      [0.77, 0.5],
    ],
    [-8.2, 8.35, 0],
    WHITE,
    { size: [1.2, 1, 0.9] }
  );
  m.lathe(
    [
      [0.1, 0],
      [0.06, 3],
    ],
    [-6.2, 7.3, 0],
    STEEL,
    { segments: 8 }
  );
  m.box([0.1, 0.1, 1.9], 0.04, [-6.2, 9.3, 0], STEEL);
  for (const x of [-4.6, 9.6]) {
    m.lathe(
      Array.from({ length: 9 }, (_, step) => {
        const angle = (step / 8) * Math.PI * 2;
        return [0.5 - 0.17 * Math.cos(angle), 0.17 * Math.sin(angle)] as const;
      }),
      [x > 0 ? -5.6 : -9, 3.4, 2.42],
      look("#ee6a35", "paint"),
      { segments: 16, turn: [Math.PI / 2, 0, 0] }
    );
  }
  for (let index = 0; index < 7; index += 1) {
    const x = 8 + index * 0.62;
    const width = hull([x, 1.4, 2.7]).at(-1) ?? 0;
    const [, rise] = hull([x, 1.4, 0]);
    for (const side of [-1, 1]) {
      m.lathe(
        [
          [0.05, 0],
          [0.05, 0.9],
        ],
        [x + 0.6, rise, side * width],
        WHITE,
        { segments: 6 }
      );
    }
  }
};

const buildParcel = (m: Model) => {
  m.box([2.3, 1.9, 2.1], 0.1, [0, 0.95, 0], CARDBOARD);
  m.box([0.5, 1.94, 2.14], 0.1, [0, 0.95, 0], look("#f0dcb2", "paint"));
  m.box([2.34, 0.1, 0.1], 0.03, [0, 1.87, 0], look("#a87443"));
  m.box([0.75, 0.55, 0.06], 0.02, [0.68, 1.2, 1.06], WHITE);
  m.box([0.45, 0.07, 0.07], 0.02, [0.68, 1.28, 1.09], INK);
  m.box([0.3, 0.07, 0.07], 0.02, [0.6, 1.13, 1.09], INK);
  m.box([0.42, 0.42, 0.06], 0.02, [-0.75, 0.55, 1.06], accent());
};

const buildChute = (m: Model) => {
  const gores = 10;
  const wide = (Math.PI * 2) / gores;
  for (let index = 0; index < gores; index += 1) {
    m.lathe(
      Array.from({ length: 9 }, (_, step) => {
        const angle = (step / 8) * (Math.PI / 2);
        return [3.6 * Math.cos(angle), 2.6 * Math.sin(angle)] as const;
      }),
      [0, 6.2, 0],
      index % 2 ? WHITE : accent("cloth"),
      {
        arc: [index * wide, (index + 1) * wide],
        segments: 6,
        warp: ([x, y, z]) => {
          const part = (Math.atan2(z, x) / wide + gores) % 1;
          const puff = Math.sin(part * Math.PI);
          const lift = (1 - y / 2.6) * 0.35 * puff;
          return [x * (1 + 0.07 * puff), y + lift, z * (1 + 0.07 * puff)];
        },
      }
    );
  }
  for (let index = 0; index < gores; index += 2) {
    const angle = (index / gores) * Math.PI * 2;
    const top: Vec3 = [Math.cos(angle) * 3.55, 6.2, Math.sin(angle) * 3.55];
    const foot: Vec3 = [Math.cos(angle) * 0.9, 1.9, Math.sin(angle) * 0.9];
    const way = minus(top, foot);
    const long = Math.hypot(...way);
    m.lathe(
      [
        [0.035, 0],
        [0.035, 1],
      ],
      foot,
      WHITE,
      {
        segments: 5,
        size: [1, long, 1],
        turn: [Math.asin(way[2] / long), 0, -Math.atan2(way[0], way[1])],
      }
    );
  }
};

const buildSail = (m: Model) => {
  m.box([5, 1.1, 1.9], 0.4, [0, 0, 0], look("#d23b32", "paint"), {
    warp: ([x, y, z]) => {
      const bow = clamp(x / 2.6);
      return [x, y + bow * 0.3, z * (1 - bow * bow * 0.9)];
    },
  });
  m.lathe(
    [
      [0.08, 0],
      [0.06, 7],
    ],
    [0.2, 0.4, 0],
    DARK_WOOD,
    { segments: 7 }
  );
  for (const [reach, tall, paint] of [
    [-2.4, 6.3, WHITE],
    [2, 5, look("#f3c65b", "cloth")],
  ] as const) {
    m.box([1, 1, 0.08], 0.03, [0.2, 1.1, 0], paint, {
      warp: ([x, y, z]) => {
        const up = y + 0.5;
        const out = (x + 0.5) * (1 - up);
        return [
          0.12 * Math.sign(reach) + out * reach,
          up * tall,
          z + Math.sin(out * Math.PI) * 0.55 * (1 - up * 0.6),
        ];
      },
    });
  }
};

const buildBuoy = (m: Model) => {
  m.lathe(
    [
      [0, -1],
      [1.1, -0.6],
      [1.2, 0.2],
      [0.95, 0.5],
      [0.5, 0.6],
      [0.32, 2.4],
      [0, 2.5],
    ],
    [0, 0, 0],
    look("#e0402f", "paint")
  );
  m.lathe(
    [
      [0.48, 0],
      [0.4, 0.6],
    ],
    [0, 1.2, 0],
    WHITE
  );
  m.ball(0.34, [0, 2.75, 0], look("#ffdf9c", "lamp"));
};

const buildMill = (m: Model) => {
  m.lathe(
    [
      [0.75, -1],
      [0.42, 15],
      [0, 15.2],
    ],
    [0, 0, 0],
    WHITE
  );
  m.box([1.1, 1.1, 2.4], 0.45, [0, 15.2, 0.2], WHITE);
};

const buildRotor = (m: Model) => {
  m.ball(0.62, [0, 0, 0], WHITE);
  for (const angle of [0, 2.094, 4.189]) {
    m.group(
      [0, 0, 0],
      () =>
        m.box([0.95, 6.6, 0.16], 0.07, [0, 3.6, 0], WHITE, {
          warp: ([x, y, z]) => [
            x * (1.05 - ((y + 3.3) / 6.6) * 0.8) - 0.1,
            y,
            z + x * 0.3,
          ],
        }),
      [0, 0, angle]
    );
  }
};

const MODELS = {
  buoy: buildBuoy,
  chute: buildChute,
  door: addDoor,
  mill: buildMill,
  parcel: buildParcel,
  plane: buildPlane,
  propeller: buildPropeller,
  puff: (m: Model) =>
    m.ball(1, [0, 0, 0], look("#f7f4ee", "cloud"), { lumps: 0.12, seed: 2 }),
  rotor: buildRotor,
  sail: buildSail,
  ship: buildShip,
  truck: buildTruck,
  wheel: buildWheel,
};

type ModelName =
  | keyof typeof MODELS
  | "studioSign"
  | "homeSign"
  | `world-${CourierMode}`
  | "water";

const LATER: ModelName[] = [
  "world-road",
  "world-air",
  "world-sea",
  "water",
  "truck",
  "wheel",
  "plane",
  "propeller",
  "chute",
  "ship",
  "sail",
  "buoy",
];

const waveHeight = (x: number, z: number, time: number) =>
  0.24 * Math.sin(x * 0.34 + time * 1.3) +
  0.17 * Math.sin(z * 0.52 + x * 0.2 - time * 1.05) +
  0.09 * Math.sin(x * 0.8 - z * 0.45 + time * 2);
const SEA = -1.25;

const VERTEX = `#version 300 es
layout(location=0) in vec3 aAt;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aPaint;
uniform mat4 uCamera, uModel;
uniform float uTime;
out vec3 vAt, vLocal, vNormal, vPaint, vShape;
flat out int vWhat;
void main() {
  vec4 at = uModel * vec4(aAt, 1);
  vWhat = int(aPaint.a + .5);
  if (vWhat == ${MATERIAL.water}) {
    at.y += .24 * sin(at.x * .34 + uTime * 1.3) + .17 * sin(at.z * .52 + at.x * .2 - uTime * 1.05) + .09 * sin(at.x * .8 - at.z * .45 + uTime * 2.);
  }
  vAt = at.xyz;
  vLocal = aAt;
  vShape = aNormal;
  vNormal = mat3(uModel) * aNormal;
  vPaint = aPaint.rgb;
  gl_Position = uCamera * at;
}`;

const DEPTH = `#version 300 es
precision mediump float;
void main() {}`;

const SKY_COLORS = `
uniform float uNight;
uniform vec3 uSun;
vec3 skyColor(vec3 d) {
  float up = clamp(d.y * 3.4, 0., 1.);
  vec3 day = mix(vec3(.62, .82, .94), vec3(.13, .42, .80), pow(up, .75));
  vec3 night = mix(vec3(.085, .12, .22), vec3(.012, .02, .06), pow(up, .7));
  return mix(day, night, uNight);
}
vec3 screen(vec3 c) {
  c = c / (1. + max(c - .72, 0.) * .85);
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
}`;

const SKY_VERTEX = `#version 300 es
out vec2 vSpot;
void main() {
  vSpot = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1.;
  gl_Position = vec4(vSpot, 1, 1);
}`;

const SKY = `#version 300 es
precision highp float;
in vec2 vSpot;
out vec4 color;
uniform vec3 uRight, uUp, uBack, uOrb;
uniform vec2 uLens;
${SKY_COLORS}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec3 d = normalize(uRight * vSpot.x * uLens.x + uUp * vSpot.y * uLens.y - uBack);
  vec3 c = skyColor(d);
  float away = acos(clamp(dot(d, uOrb), -1., 1.)), size = mix(.030, .024, uNight), e = fwidth(away);
  float orb = smoothstep(size + e, size - e, away);
  if (uNight > .5) {
    vec2 p = vec2(atan(d.x, -d.z), d.y) * 74., cell = floor(p);
    float luck = hash(cell);
    vec2 star = p - cell - vec2(hash(cell + 7.), hash(cell + 13.)) * .7 - .15;
    c += step(.80, luck) * vec3(.9, .95, 1.) * smoothstep(.085, .0, length(star)) * (luck - .72) * 3.6 * smoothstep(.01, .09, d.y);
    vec3 side = normalize(cross(uOrb, vec3(0, 1, 0)));
    vec2 on = vec2(dot(d, side), dot(d, cross(side, uOrb))) / size;
    float crater = smoothstep(.3, .22, length(on - vec2(.3, .25))) + smoothstep(.2, .13, length(on - vec2(-.35, -.2))) + smoothstep(.15, .09, length(on - vec2(.1, -.5)));
    c = mix(c, vec3(.93, .92, .84) * (1. - .16 * crater) * (.72 + .28 * smoothstep(1., -.8, on.x + on.y * .3)), orb);
    c += vec3(.3, .36, .5) * .22 * exp(-away * 15.);
  } else {
    c += vec3(1., .86, .56) * (.38 * exp(-away * 13.) + .10 * exp(-away * 4.));
    c = mix(c, vec3(1.5, 1.28, .80), orb);
  }
  color = vec4(screen(c), 1);
}`;

const PICTURE = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vAt, vLocal, vNormal, vPaint, vShape;
flat in int vWhat;
out vec4 color;
uniform sampler2DShadow uShade, uAbove;
uniform sampler2D uText;
uniform mat4 uLampView, uTopView;
uniform vec3 uEye, uAccent, uTruck, uPorch, uShip;
uniform float uHome, uTime, uWake;
${SKY_COLORS}
float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + 1.), f.x), f.y), f.z);
}
vec3 slope(vec3 p) {
  float n = noise(p);
  return vec3(noise(p + vec3(.2, 0, 0)) - n, noise(p + vec3(0, .2, 0)) - n, noise(p + vec3(0, 0, .2)) - n) * 5.;
}
float inside(vec3 q) { vec3 s = step(vec3(0), q) * step(q, vec3(1)); return s.x * s.y * s.z; }
float sunlight(vec3 at) {
  vec3 q = (uLampView * vec4(at, 1)).xyz * .5 + .5;
  if (inside(q) < .5) return 1.;
  vec2 e = 1.25 / vec2(textureSize(uShade, 0));
  float turn = 6.2832 * hash(vec3(gl_FragCoord.xy, 1.)), c = cos(turn), s = sin(turn), sum = 0.;
  for (int i = 0; i < 7; i++) {
    float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 7.);
    vec2 o = r * vec2(cos(a), sin(a));
    sum += texture(uShade, vec3(q.xy + vec2(c * o.x - s * o.y, s * o.x + c * o.y) * e * 1.8, q.z - .0012));
  }
  return sum / 7.;
}
/** How much sky a point sees: the same scene, looked at from straight above. */
float openness(vec3 at) {
  if (inside((uTopView * vec4(at, 1)).xyz * .5 + .5) < .5) return 1.;
  float turn = 6.2832 * hash(vec3(gl_FragCoord.yx, 4.)), sum = 0.;
  for (int i = 0; i < 9; i++) {
    float a = float(i) * 2.39996 + turn, r = .25 + 2.6 * (float(i) + .5) / 9.;
    vec3 q = (uTopView * vec4(at + vec3(cos(a) * r, .22 + r * .55, sin(a) * r), 1)).xyz * .5 + .5;
    sum += inside(q) < .5 ? 1. : texture(uAbove, vec3(q.xy, q.z));
  }
  return sum / 9.;
}
void main() {
  int what = vWhat;
  vec3 n = normalize(vNormal), eye = normalize(uEye - vAt), paint = vPaint.r < 0. ? uAccent : vPaint, p = vLocal;
  if (dot(n, eye) < 0. && what == ${MATERIAL.cloth}) n = -n;
  vec3 shape = abs(vShape), wide = fwidth(p);
  float px = max(wide.x, max(wide.y, wide.z)), gloss = 0., glow = 0., thin = 0.;
  vec2 q = shape.z > .6 ? p.xy : shape.x > .6 ? p.zy : p.xz;
  vec3 emit = vec3(0);

  if (what == ${MATERIAL.text}) {
    float ink = texture(uText, vPaint.rg).a;
    if (ink < .02) discard;
    paint = mix(vec3(.96, .91, .80), vec3(.03, .026, .03), ink);
  } else if (what == ${MATERIAL.paint}) {
    gloss = 1.;
  } else if (what == ${MATERIAL.metal}) {
    gloss = 2.;
  } else if (what == ${MATERIAL.brick}) {
    vec2 b = q / vec2(1.05, .46);
    b.x += mod(floor(b.y), 2.) * .5;
    vec2 f = fract(b), id = floor(b), e = vec2(px) / vec2(1.05, .46);
    float joint = smoothstep(0., .07 + e.x, f.x) * smoothstep(1., .93 - e.x, f.x) * smoothstep(0., .14 + e.y, f.y) * smoothstep(1., .86 - e.y, f.y);
    float fade = smoothstep(.4, .12, px);
    paint *= mix(1., .74 + .5 * hash(vec3(id, 3.)), fade);
    paint = mix(paint, mix(paint, vec3(.62, .55, .47), .75 * (1. - joint)), fade);
    n = normalize(n - (slope(p * 6.)) * .05 * fade);
  } else if (what == ${MATERIAL.tiles}) {
    vec2 b = vec2(p.z, p.x) / vec2(.78, .62);
    b.x += mod(floor(b.y), 2.) * .5;
    vec2 f = fract(b);
    float lip = smoothstep(.0, .55, f.y + .32 * cos((f.x - .5) * 6.2832) - .1), fade = smoothstep(.36, .1, px);
    paint *= mix(1., (.6 + .5 * lip) * (.8 + .4 * hash(vec3(floor(b), 9.))), fade);
  } else if (what == ${MATERIAL.wood}) {
    vec2 g = shape.y > .6 ? p.xz : q;
    float vein = abs(g.x) > 0. ? noise(vec3(g.x * .9, g.y * 11., p.z * 3.)) : .5, plank = abs(fract(g.x / 1.02) - .5);
    paint *= .74 + .48 * vein;
    if (paint.r > paint.g * 2.4) paint *= mix(1., .55, smoothstep(.455, .49, plank) * smoothstep(.4, .1, px));
    gloss = .25;
  } else if (what == ${MATERIAL.cardboard}) {
    paint *= .9 + .2 * noise(vec3(q * vec2(2., 14.), 1.));
  } else if (what == ${MATERIAL.corrugated}) {
    float fade = smoothstep(.34, .08, px), wave = sin((shape.x > .6 ? p.z : p.x) * 13.);
    paint *= 1. - .24 * fade * (.5 - .5 * wave);
    n = normalize(n + (shape.x > .6 ? vec3(0, 0, 1) : vec3(1, 0, 0)) * .32 * fade * cos((shape.x > .6 ? p.z : p.x) * 13.));
    gloss = .6;
  } else if (what == ${MATERIAL.foliage}) {
    vec3 leaf = slope(p * 5.5) * smoothstep(.3, .05, px);
    n = normalize(n - leaf * .42);
    paint *= .72 + .56 * noise(p * 6.) * (.75 + .5 * noise(p * 1.3));
    thin = .5;
  } else if (what == ${MATERIAL.cloth}) {
    paint *= .93 + .14 * noise(p * 9.);
    thin = .35;
  } else if (what == ${MATERIAL.cloud}) {
    thin = .8;
  } else if (what == ${MATERIAL.road}) {
    float edge = abs(p.z + .8), speck = noise(p * 13.) * smoothstep(.2, .04, px);
    paint *= .82 + .3 * speck + .14 * noise(p * .5) - .16 * smoothstep(.9, .0, abs(abs(p.z - 1.2) - 1.75));
    float worn = .55 + .5 * noise(p * 3.);
    float dash = smoothstep(.13 + px, .13, abs(p.z + 1.7)) * smoothstep(1.5 + px, 1.5, abs(mod(p.x, 6.) - 3.));
    float line = smoothstep(.10 + px, .10, abs(edge - 4.05));
    paint = mix(paint, vec3(.82, .80, .72), clamp((dash + line) * worn, 0., 1.));
    n = normalize(n - slope(p * 13.) * .05);
  } else if (what == ${MATERIAL.grass}) {
    float back = smoothstep(-19., -27., p.z), soft = noise(p * vec3(.16, .16, .22));
    vec2 field = vec2(p.x + p.z * .35 + 5. * soft, p.z + 4. * noise(vec3(p.x * .06, 2., 1.))) / vec2(21., 13.), id = floor(field);
    float kind = hash(vec3(id, 5.)), rows = sin((kind > .5 ? p.x + p.z * .4 : p.z * 1.6 + p.x * .2) * 4.);
    vec3 crop = kind < .3 ? vec3(.20, .36, .07) : kind < .55 ? vec3(.60, .42, .11) : kind < .78 ? vec3(.12, .27, .07) : vec3(.33, .44, .10);
    crop *= 1. + .16 * rows * smoothstep(.6, .15, px);
    vec2 f = abs(fract(field) - .5);
    crop *= 1. - .42 * smoothstep(.465, .495, max(f.x, f.y));
    paint = mix(paint * (.78 + .44 * soft), crop, back * .92);
    paint = mix(paint, vec3(.34, .33, .33), smoothstep(-76., -112., p.z) * .55);
    float blade = noise(p * vec3(9., 9., 3.4));
    paint *= mix(1., .66 + .68 * blade, smoothstep(.22, .05, px));
    n = normalize(n - slope(p * vec3(6., 6., 3.)) * .26 * smoothstep(.3, .06, px));
    if (vAt.y < ${SEA}. + .9) paint = mix(vec3(.72, .62, .42), paint, smoothstep(${SEA}. + .1, ${SEA}. + .9, vAt.y));
    thin = .15;
  }

  vec3 bounce = reflect(-eye, n);
  float fresnel = pow(1. - clamp(dot(n, eye), 0., 1.), 5.);

  if (what == ${MATERIAL.water}) {
    float t = uTime;
    vec2 d = vec2(
      .24 * .34 * cos(p.x * .34 + t * 1.3) + .17 * .2 * cos(p.z * .52 + p.x * .2 - t * 1.05) + .09 * .8 * cos(p.x * .8 - p.z * .45 + t * 2.),
      .17 * .52 * cos(p.z * .52 + p.x * .2 - t * 1.05) - .09 * .45 * cos(p.x * .8 - p.z * .45 + t * 2.));
    float calm = smoothstep(.6, .1, px);
    vec3 ripple = slope(vec3(p.x * .9 + t * .5, t * .7, p.z * 1.7)) + .6 * slope(vec3(p.x * 2.3 - t * .4, t, p.z * 3.6));
    n = normalize(vec3(-d.x - ripple.x * .10 * calm, 1., -d.y - ripple.z * .12 * calm));
    float f = .03 + .97 * pow(1. - clamp(dot(n, eye), 0., 1.), 5.);
    float lit = sunlight(vAt + n * .1);
    vec3 r = reflect(-eye, n);
    r.y = abs(r.y);
    vec3 deep = mix(vec3(.015, .17, .27), vec3(.006, .018, .042), uNight), shallow = mix(vec3(.05, .36, .42), vec3(.012, .045, .08), uNight);
    vec3 c = mix(deep, shallow, .45 + 1.4 * (vAt.y - ${SEA}.)) * (.62 + .38 * lit);
    c = mix(c, skyColor(r), clamp(f * 1.1, 0., .85) * (.55 + .45 * lit));
    c += mix(vec3(1.5, 1.35, 1.), vec3(.3, .36, .5), uNight) * pow(max(dot(r, uSun), 0.), 160.) * lit * 1.4;
    vec2 s = vAt.xz - uShip.xz;
    float speck = noise(vec3(p.x * 1.5, t * .8, p.z * 2.2)) * .65 + noise(vec3(p.x * 4., t * 1.3, p.z * 5.)) * .35;
    float bow = clamp((s.x - 1.) / 9.4, 0., 1.), hullSide = 3.1 * (1. - pow(bow, 2.1));
    float along = step(-10.6, s.x) * step(s.x, 11.), foam = along * smoothstep(1. + 1.1 * uWake * bow, .0, abs(s.y) - hullSide) * (.35 + .65 * uWake);
    float back = -s.x - 9.;
    if (back > 0.) {
      float trail = exp(-back / 26.) * uWake;
      foam = max(foam, trail * smoothstep(3. + back * .06, 1., abs(s.y)) * .95);
      foam = max(foam, trail * .8 * smoothstep(1.1, .1, abs(abs(s.y) - 3. - back * .24)));
    }
    float crest = smoothstep(.34, .46, vAt.y - ${SEA}. + .22 * (speck - .5)) * .5;
    foam = smoothstep(.34, .56, max(foam, crest) * (.45 + speck));
    c = mix(c, mix(vec3(.92, .97, .98), vec3(.17, .22, .32), uNight) * (.6 + .4 * lit), foam * .9);
    float haze = smoothstep(95., 235., length(uEye - vAt));
    color = vec4(screen(mix(c, skyColor(vec3(0, .02, -1)), haze)), 1);
    return;
  }

  float facing = dot(n, uSun), lit = facing > -.35 ? sunlight(vAt + normalize(vNormal) * .13) : 0.;
  float open_ = what == ${MATERIAL.cloud} ? 1. : mix(.34, 1., openness(vAt + n * .12));
  float sun = mix(max(facing, 0.), max(facing * .6 + .4, 0.), thin) * mix(lit, 1., thin * .25);
  vec3 lamp = mix(vec3(1.86, 1.62, 1.22), vec3(.20, .27, .46), uNight);
  vec3 above = mix(vec3(.36, .50, .72), vec3(.060, .085, .17), uNight), below = mix(vec3(.24, .25, .15), vec3(.018, .024, .035), uNight);
  vec3 c = paint * (lamp * sun + mix(below, above, n.y * .5 + .5) * open_);

  if (uNight > .01 && uTruck.x > -900.) {
    vec3 way = vAt - uTruck;
    float far = length(way);
    way /= far;
    float cone = smoothstep(.90, .985, dot(way, normalize(vec3(1., -.13, 0.))));
    c += paint * vec3(1.9, 1.55, .95) * cone * uNight * (.4 + .6 * max(dot(n, -way), 0.)) * 11. / (3. + far * .42) * smoothstep(52., 22., far);
  }
  if (uHome > .01) {
    vec3 way = uPorch - vAt;
    float far = length(way);
    c += paint * vec3(1., .64, .28) * uHome * mix(.22, 1.5, uNight) * max(dot(n, way / far), 0.) * 9. / (3. + far * far * .34);
  }

  if (what == ${MATERIAL.glass} || what == ${MATERIAL.window} || what == ${MATERIAL.homeWindow}) {
    float streak = smoothstep(.05, .0, abs(fract((q.x + q.y * .6) * .28) - .4) - .07);
    vec3 pane = mix(vec3(.10, .19, .25), vec3(.02, .03, .05), uNight) + skyColor(vec3(bounce.x, abs(bounce.y) + .12, bounce.z)) * (.42 + .3 * streak);
    float on = what == ${MATERIAL.window} ? uNight : what == ${MATERIAL.homeWindow} ? uHome : 0.;
    vec3 warm = mix(vec3(1.18, .80, .36), vec3(1.25, .74, .27), uNight) * (.82 + .3 * noise(p * 2.));
    c = mix(pane * mix(.55, 1., open_), warm, on * mix(.5, 1., uNight));
    gloss = 1.;
  } else if (what == ${MATERIAL.lamp}) {
    c = paint * mix(.85, 1.5, uNight);
  } else if (what == ${MATERIAL.headlight}) {
    c = mix(paint * .8, vec3(1.7, 1.5, 1.1), uNight);
  } else if (what == ${MATERIAL.metal}) {
    c = mix(c, paint * (skyColor(vec3(bounce.x, abs(bounce.y), bounce.z)) * smoothstep(-.35, .25, bounce.y) * 1.15 + below * .5) * mix(.5, 1., open_), .62);
  }
  if (gloss > 0.) {
    float shine = min(gloss, 1.);
    vec3 half_ = normalize(uSun + eye);
    c += lamp * shine * lit * (.75 * pow(max(dot(n, half_), 0.), 90.) + .10 * pow(max(dot(n, half_), 0.), 14.));
    c += skyColor(vec3(bounce.x, abs(bounce.y), bounce.z)) * shine * (.035 + .55 * fresnel) * open_ * smoothstep(-.3, .3, bounce.y);
  }
  c += above * fresnel * .10 * open_;

  float haze = smoothstep(88., 290., length(uEye - vAt));
  if (what == ${MATERIAL.cloud}) haze *= .55;
  color = vec4(screen(mix(c, skyColor(vec3(0, .02, -1)), haze)), 1);
}`.replaceAll(`${SEA}.`, `(${SEA})`);

const createProgram = (
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string
) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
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
  const known = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!known.has(name)) {
      known.set(name, gl.getUniformLocation(program, name));
    }
    return known.get(name) ?? null;
  };
  return { at, program };
};

const readColor = (css: string): Vec3 => {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const paint = canvas.getContext("2d");
  if (!paint) {
    return [0.8, 0.2, 0.05];
  }
  paint.fillStyle = css;
  paint.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = paint.getImageData(0, 0, 1, 1).data;
  return [linear(r / 255), linear(g / 255), linear(b / 255)];
};

const SUN = unit([-0.5, 0.78, 0.62]);
const ORB = unit([0.26, 0.088, -1]);
const SHADE_SIZE = [1536, 960] as const;
const ABOVE_SIZE = [768, 480] as const;
const CELL = 12;
const CELLS = 48;
const WEST = -180;

/** Sorts faces into a far and a near band, each by x, so a view draws only its slice. */
const sortFaces = ({ data, faces }: Stamp) => {
  const cells: number[][] = Array.from({ length: CELLS * 2 }, () => []);
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [faces[i], faces[i + 1], faces[i + 2]];
    const x = (data[a * 10] + data[b * 10] + data[c * 10]) / 3;
    const z = data[a * 10 + 2];
    const cell = clamp(Math.floor((x - WEST) / CELL), 0, CELLS - 1);
    cells[cell + (z < -46 ? 0 : CELLS)].push(a, b, c);
  }
  const sorted: number[] = [];
  const starts: number[] = [];
  for (const cell of cells) {
    starts.push(sorted.length);
    for (const corner of cell) {
      sorted.push(corner);
    }
  }
  starts.push(sorted.length);
  return {
    bands: [starts.slice(0, CELLS + 1), starts.slice(CELLS)],
    faces: sorted,
  };
};

interface Part {
  model: ModelName;
  matrix: Matrix;
}
interface Puff {
  at: [number, number, number];
  drift: Vec3;
  age: number;
  life: number;
  size: number;
}

const squash = (since: number) =>
  since > 0 && since < 0.5
    ? 0.24 * Math.exp(-since * 9) * Math.cos(since * 26)
    : 0;

const cruise = (progress: number) =>
  12 * smooth(0.07, 0.32, progress) + 7 * smooth(0.8, 1, progress);

const createScene = (
  host: HTMLElement,
  first: { trip: Trip; from: string; to: string; onLost: () => void }
) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: false });
  if (!context) {
    return null;
  }
  const gl = context;
  const picture = createProgram(gl, VERTEX, PICTURE);
  const depth = createProgram(gl, VERTEX, DEPTH);
  const sky = createProgram(gl, SKY_VERTEX, SKY);
  if (!(picture && depth && sky)) {
    return null;
  }
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  host.replaceChildren(canvas);

  const meshes = new Map<
    ModelName,
    { vertices: WebGLVertexArrayObject; count: number; bands?: number[][] }
  >();
  const upload = (name: ModelName, model: Model) => {
    const vertices = gl.createVertexArray();
    gl.bindVertexArray(vertices);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array(model.data),
      gl.STATIC_DRAW
    );
    const large = name === "water" || name.startsWith("world-");
    const { bands, faces } = large
      ? sortFaces(model)
      : { bands: undefined, faces: model.faces };
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint32Array(faces),
      gl.STATIC_DRAW
    );
    for (const [slot, size, offset] of [
      [0, 3, 0],
      [1, 3, 12],
      [2, 4, 24],
    ]) {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 40, offset);
    }
    gl.bindVertexArray(null);
    const mesh = { bands, count: faces.length, vertices };
    meshes.set(name, mesh);
    return mesh;
  };

  const signs = { home: 6, studio: 9 };
  const build = (name: ModelName): Model => {
    if (name.startsWith("world-")) {
      return buildWorld(name.slice(6) as CourierMode);
    }
    const m = createModel();
    if (name === "water") {
      m.sheet(
        span(-130, TRIPS.sea.length + 130, 1.6),
        [...span(-104, -34, 5), ...span(-32, 24, 1.6)],
        () => 0,
        look("#2b7f9c", "water")
      );
    } else if (name === "studioSign" || name === "homeSign") {
      const isHome = name === "homeSign";
      const width = isHome ? signs.home : signs.studio;
      m.box([width + 0.3, 2.3, 0.3], 0.14, [0, 0, 0], DARK_WOOD);
      m.box([width, 2, 0.3], 0.1, [0, 0, 0.08], look("#fbf5e8", "paint"));
      m.text([0, 0, 0.25], isHome ? 1 : 0);
      if (isHome) {
        for (const side of [-1, 1]) {
          m.box(
            [0.26, 4, 0.26],
            0.06,
            [side * (width / 2 - 0.5), -1.4, -0.14],
            DARK_WOOD
          );
        }
      }
    } else {
      MODELS[name as keyof typeof MODELS](m);
    }
    return m;
  };

  const ink = gl.createTexture();
  const writeSigns = (from: string, to: string) => {
    const page = document.createElement("canvas");
    page.width = SIGN * 16;
    page.height = SIGN * 4;
    const pen = page.getContext("2d");
    if (pen) {
      const { fontFamily } = getComputedStyle(host);
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      for (const [row, words, most] of [
        [0, from, 13],
        [1, to, 8],
      ] as const) {
        pen.font = `600 ${SIGN * 1.32}px ${fontFamily}`;
        const long = pen.measureText(words).width / SIGN;
        const fit = Math.min(1, (most - 1) / long);
        pen.font = `600 ${SIGN * 1.32 * fit}px ${fontFamily}`;
        pen.fillText(words, page.width / 2, SIGN * (1 + row * 2.02));
        signs[row ? "home" : "studio"] = Math.max(3.4, long * fit + 1.1);
      }
    }
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, ink);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    meshes.delete("studioSign");
    meshes.delete("homeSign");
  };

  const shadeTarget = (unitIndex: number, size: readonly [number, number]) => {
    gl.activeTexture(gl.TEXTURE0 + unitIndex);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, ...size);
    for (const [key, setting] of [
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const) {
      gl.texParameteri(gl.TEXTURE_2D, key, setting);
    }
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.DEPTH_ATTACHMENT,
      gl.TEXTURE_2D,
      gl.getParameter(gl.TEXTURE_BINDING_2D),
      0
    );
    gl.drawBuffers([gl.NONE]);
    return buffer;
  };
  const shadeBuffer = shadeTarget(0, SHADE_SIZE);
  const aboveBuffer = shadeTarget(1, ABOVE_SIZE);

  let { trip } = first;
  let still = false;
  let night = 0;
  let accentColor: Vec3 = [0.8, 0.2, 0.05];
  let aspect = 2.4;
  let quality = 1;
  let topView: Matrix = [];
  let refresh = false;
  let slow = 0;
  let raises = 3;
  let later: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  let before = 0;
  let visible = true;
  let time = 3;
  let pace = 1;
  let load = -1;
  let ended = -1;
  let awake = 0;
  let distance = 0;
  let speed = 0;
  let pushed = 0;
  let pitch = 0;
  let pitchSpeed = 0;
  let bob = 0;
  let bobSpeed = 0;
  let hop = 0;
  let hopSpeed = 0;
  let bump = 0;
  let blades = 0;
  let turnTo = 0;
  let turn = 0;
  let wait = 0;
  let puffs: Puff[] = [];

  const puff = (at: Vec3, drift: Vec3, size: number, life: number) => {
    if (puffs.length < 22) {
      puffs.push({ age: 0, at: [...at], drift, life, size });
    }
  };

  const doorstep = (): Vec3 => [TRIPS[trip.mode].length + 17.7, 0.42, -8.4];

  const carrier = () => {
    const progress = trip.progress.get();
    const { length } = TRIPS[trip.mode];
    if (trip.mode === "air") {
      return {
        x:
          progress * length +
          110 * clamp((progress - RELEASE) / (1 - RELEASE)) ** 1.4,
        y: cruise(progress),
        z: 1.2 - 4 * smooth(0.5, RELEASE, progress),
      };
    }
    if (trip.mode === "sea") {
      const x = progress * length;
      return {
        x,
        y:
          SEA +
          0.9 +
          (waveHeight(x + 5, 2, time) + waveHeight(x - 5, 2, time)) * 0.5,
        z: 1.4,
      };
    }
    return { x: progress * length, y: 0.1, z: 1.2 };
  };

  /** Springs and bumps. */
  const ride = (dt: number) => {
    pitchSpeed +=
      (-130 * pitch - 9 * pitchSpeed + clamp(pushed, -90, 90) * 0.055) * dt;
    pitch += pitchSpeed * dt;
    bobSpeed += (-190 * bob - 11 * bobSpeed) * dt;
    bob += bobSpeed * dt;
    hopSpeed -= 42 * dt;
    hop += hopSpeed * dt;
    if (hop < 0) {
      hop = 0;
      hopSpeed = hopSpeed < -3 ? -hopSpeed * 0.32 : 0;
    }
    if (trip.mode === "road" && Math.floor((distance + 9) / 27) !== bump) {
      bump = Math.floor((distance + 9) / 27);
      if (speed > 14) {
        bobSpeed += 3.4;
        hopSpeed += 9;
        pitchSpeed += 0.7;
      }
    }
    if (load > 0.34 && load - dt <= 0.34) {
      bobSpeed -= 4;
      pitchSpeed += trip.mode === "road" ? 0.55 : 0.25;
    }
    blades += dt * (load < 0 || still ? 0 : 26 * smooth(0, 0.5, load));
  };

  const smoke = (dt: number) => {
    wait -= dt;
    if (wait <= 0) {
      const { x, y, z } = carrier();
      if (trip.mode === "road" && load > LOADING * 0.6 && ended < 0) {
        wait = speed > 4 ? 0.11 : 0.2;
        puff([x + 1.7, y + 5.4, z - 1.75], [-1.2, 2.6, 0], 0.5, 0.9);
      } else if (trip.mode === "sea" && ended < 0.4 && load > 0.2) {
        wait = 0.2;
        puff([x - 8.2, y + 9.8, z], [-1.6, 2.2, 0], 0.85, 1.7);
      } else if (ended > 1.1) {
        wait = 0.42;
        const { length } = TRIPS[trip.mode];
        puff([length + 19.7, 10.5, -13.9], [0.7, 1.7, 0], 0.6, 2.4);
      }
    }
    for (const one of puffs) {
      one.age += dt * pace;
      for (const axis of [0, 1, 2] as const) {
        one.at[axis] += one.drift[axis] * dt * pace;
      }
    }
    puffs = puffs.filter(({ age, life }) => age < life);
  };

  const step = (dt: number) => {
    time += dt * pace;
    awake += dt;
    turn += (turnTo - turn) * (1 - Math.exp(-6 * dt));
    if (load >= 0) {
      load += dt;
    }
    if (ended >= 0) {
      ended += dt;
    }
    ride(dt);
    smoke(dt);

    // Once delivered the world slows to a stop, so an idle checkout costs nothing.
    const calm = ended > 5.5 || load < 0;
    pace += ((calm ? 0 : 1) - pace) * (1 - Math.exp(-(calm ? 1.4 : 8) * dt));
  };

  const parcelAt = (spot: Vec3, turn_: Vec3, press: number): Part => ({
    matrix: compose(spot, turn_, [1 + press * 0.6, 1 - press, 1 + press * 0.6]),
    model: "parcel",
  });

  const floating = (progress: number): Part[] => {
    const at = clamp((progress - RELEASE) / (1 - RELEASE));
    const door = doorstep();
    const open = smooth(0.16, 0.36, at);
    const sway = Math.sin(time * 2.6) * 0.2 * (1 - smooth(0.85, 1, at));
    const spot: Vec3 = [
      mix(RELEASE * TRIPS.air.length + SEATS.air[0], door[0], at),
      mix(cruise(RELEASE) + SEATS.air[1], door[1], 1 - (1 - at) ** 1.6) +
        open * 0.6 * (1 - at),
      mix(-2.8, door[2], smooth(0, 0.9, at)),
    ];
    const parts_ = [parcelAt(spot, [0, 0.5 * (1 - at), sway], squash(ended))];
    const fold = 1 - smooth(0.1, 0.65, ended);
    if (open > 0 && fold > 0.02) {
      parts_.push({
        matrix: compose(
          [spot[0], spot[1] + (1 - fold) * 0.4, spot[2]],
          [0, 0, sway * 0.8 + (1 - fold) * 0.7],
          [
            mix(0.2, 1, open) * (1 + (1 - fold) * 0.25),
            mix(0.45, 1, open) * fold,
            mix(0.2, 1, open),
          ]
        ),
        model: "chute",
      });
    }
    return parts_;
  };

  /** Where the parcel is, from the drop into the vehicle to the doorstep. */
  const parcelPart = (): Part[] => {
    if (load < 0) {
      return [];
    }
    const { x, y, z } = carrier();
    const flight = trip.mode === "air";
    const progress = trip.progress.get();
    if (flight && progress >= RELEASE) {
      return floating(progress);
    }
    const seat = SEATS[trip.mode];
    const from: Vec3 = [
      x + seat[0],
      y + seat[1] + bob + hop * 0.7,
      z + seat[2],
    ];
    if (ended > 0.25) {
      const at = clamp((ended - 0.25) / HOP);
      const door = doorstep();
      return [
        parcelAt(
          [
            mix(from[0], door[0], at),
            mix(from[1], door[1], at) + 4 * 6.4 * at * (1 - at),
            mix(from[2], door[2], at),
          ],
          [0, 0, -Math.PI * 2 * smooth(0.05, 0.95, at)],
          squash(ended - 0.25 - HOP)
        ),
      ];
    }
    const falling = 9 * (1 - clamp(load / 0.34) ** 2);
    const crouch = 0.18 * smooth(0, 0.25, ended);
    return [
      parcelAt(
        [from[0], from[1] + falling, from[2]],
        flight ? [0, 0, 0] : [0, 0.12, pitch - hop * 0.12],
        squash(load - 0.34) + crouch
      ),
    ];
  };

  const vehicleParts = (): Part[] => {
    const { x, y, z } = carrier();
    const progress = trip.progress.get();
    if (trip.mode === "road") {
      const spin = -x / 1.14;
      return [
        {
          matrix: compose([x, y + bob, z], [0, 0, pitch]),
          model: "truck",
        },
        ...[-3.4, 4.2].flatMap((wx) =>
          [-1.75, 1.75].map(
            (wz): Part => ({
              matrix: compose(
                [x + wx, y + 1.14, z + wz],
                [0, 0, spin + (wz > 0 ? 0 : 1)]
              ),
              model: "wheel",
            })
          )
        ),
      ];
    }
    if (trip.mode === "air") {
      const climb =
        (cruise(progress + 0.015) - cruise(progress - 0.015)) * 0.16;
      const bank =
        0.16 * smooth(0.45, 0.6, progress) * (1 - smooth(0.8, 0.95, progress));
      const body = multiply(
        compose([x, y + bob * 0.6, z], [0, bank * 0.8, 0]),
        compose(
          [0, 0, 0],
          [
            bank + Math.sin(time * 1.7) * 0.03 * smooth(0.1, 0.3, progress),
            0,
            climb + pitch * 0.5,
          ]
        )
      );
      return [
        { matrix: body, model: "plane" },
        {
          matrix: multiply(body, compose([5.2, 4.3, 0], [blades, 0, 0])),
          model: "propeller",
        },
      ];
    }
    const roll =
      (waveHeight(x + 7, 2, time) - waveHeight(x - 7, 2, time)) * 0.075;
    return [
      {
        matrix: compose(
          [x, y + bob * 0.25, z],
          [Math.sin(time * 1.05) * 0.028, 0, roll + pitch * 0.25]
        ),
        model: "ship",
      },
    ];
  };

  const opened = () => {
    const from = trip.mode === "air" ? 0.35 : 0.25 + HOP * 0.7;
    return ended < 0 ? 0 : smooth(from, from + 0.7, ended);
  };

  const parts = (): Part[] => {
    const { length } = TRIPS[trip.mode];
    const all: Part[] = [
      { matrix: IDENTITY, model: `world-${trip.mode}` },
      { matrix: compose([-16, 9.5, -10.4]), model: "studioSign" },
      {
        matrix: compose(
          [length + 25.6 + signs.home / 2 - 3, 3.2, -8.2],
          [0, -0.08, 0]
        ),
        model: "homeSign",
      },
      {
        matrix: compose(
          [
            length + 17 + HOUSE_DOOR[0] - 0.02,
            HOUSE_DOOR[1],
            -13 + HOUSE_DOOR[2] + 0.12,
          ],
          [0, -1.25 * opened(), 0]
        ),
        model: "door",
      },
      ...vehicleParts(),
      ...parcelPart(),
      ...puffs.map(({ at, age, life, size }): Part => {
        const wide =
          size * (0.4 + (age / life) * 1.1) * (1 - smooth(0.55, 1, age / life));
        return {
          matrix: compose(at, [age, age * 1.3, 0], [wide, wide, wide]),
          model: "puff",
        };
      }),
    ];
    if (trip.mode === "sea") {
      all.push({ matrix: compose([0, SEA, 0]), model: "water" });
      for (const [x, z, size] of [
        [34, -20, 1],
        [78, -27, 1.2],
        [104, -17, 0.85],
      ]) {
        const at = x - time * 0.35;
        all.push({
          matrix: compose(
            [at, SEA + 0.35 + waveHeight(at, z, time), z],
            [
              Math.sin(time * 0.9 + x) * 0.07,
              0.3,
              Math.sin(time * 1.2 + x) * 0.05,
            ],
            [size, size, size]
          ),
          model: "sail",
        });
      }
      for (const [x, z] of [
        [24, -8.5],
        [60, 9.5],
        [96, -8],
      ]) {
        all.push({
          matrix: compose(
            [x, SEA + 0.25 + waveHeight(x, z, time), z],
            [
              Math.sin(time * 1.5 + x) * 0.13,
              0,
              Math.cos(time * 1.3 + x) * 0.15,
            ]
          ),
          model: "buoy",
        });
      }
    } else {
      for (const [x, z] of [
        [28, -44],
        [43, -52],
        [118, -46],
      ]) {
        const y = shade(x, z, false, length) - 0.5;
        all.push(
          { matrix: compose([x, y, z]), model: "mill" },
          {
            matrix: compose([x, y + 15.2, z + 1.6], [0, 0, -time * 0.75 - x]),
            model: "rotor",
          }
        );
      }
    }
    return all;
  };

  /** The view from above only softens contacts, so it can lag a frame behind. */
  const draw = (fresh = true) => {
    const { x, y } = carrier();
    const { length } = TRIPS[trip.mode];
    const progress = trip.progress.get();
    const fov = 0.42;
    const far = Math.max(56, 21.5 / (Math.tan(fov / 2) * aspect));
    const chase = trip.mode === "air" ? progress * length : x;
    const lead = mix(-5.5, 9.5, smooth(0.12, 0.92, progress));
    const lift =
      trip.mode === "air"
        ? 8.6 * (smooth(0.06, 0.34, progress) - smooth(0.74, 0.99, progress))
        : 0;
    const target: Vec3 = [chase + lead, 6 + lift, -3];
    const yaw = 0.13 + turn * 0.2;
    const eye: Vec3 = [
      target[0] + Math.sin(yaw) * far,
      target[1] + far * (0.095 - lift * 0.003),
      target[2] + Math.cos(yaw) * far,
    ];
    const seen = view(eye, target);
    const camera = multiply(perspective(fov, aspect, 8, 420), seen.matrix);

    const snap = 96 / SHADE_SIZE[0];
    const middle: Vec3 = [Math.round(target[0] / snap) * snap, 4, -9];
    const sunView = multiply(
      flat(48, 30, 90),
      view([middle[0] + SUN[0], middle[1] + SUN[1], middle[2] + SUN[2]], middle)
        .matrix
    );
    if (fresh) {
      topView = multiply(
        flat(48, 24, 60),
        view(
          [middle[0], 5, middle[2] - 1],
          [middle[0], 4, middle[2] - 1],
          [0, 0, -1]
        ).matrix
      );
    }

    const all = parts();
    for (const { model } of all) {
      if (!meshes.has(model)) {
        upload(model, build(model));
      }
    }
    const paint = (
      { at, program }: NonNullable<typeof picture>,
      matrix: Matrix,
      reach: readonly [number, number],
      skip?: ModelName
    ) => {
      gl.useProgram(program);
      gl.uniformMatrix4fv(at("uCamera"), false, matrix);
      gl.uniform1f(at("uTime"), time);
      for (const part of all) {
        const mesh = meshes.get(part.model);
        if (mesh && part.model !== skip) {
          gl.uniformMatrix4fv(at("uModel"), false, part.matrix);
          gl.bindVertexArray(mesh.vertices);
          if (mesh.bands) {
            for (const [band, starts] of mesh.bands.entries()) {
              const cell = (at_: number) =>
                clamp(Math.floor((at_ - WEST) / CELL), 0, CELLS);
              const from = starts[cell(target[0] - reach[band])];
              const until = starts[cell(target[0] + reach[band] + CELL)];
              gl.drawElements(
                gl.TRIANGLES,
                until - from,
                gl.UNSIGNED_INT,
                from * 4
              );
            }
          } else {
            gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
          }
        }
      }
    };

    gl.enable(gl.DEPTH_TEST);
    gl.viewport(0, 0, ...SHADE_SIZE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    paint(depth, sunView, [0, 50], "water");
    if (fresh) {
      gl.viewport(0, 0, ...ABOVE_SIZE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, aboveBuffer);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      paint(depth, topView, [0, 50], "water");
    }

    const paintSky = () => {
      gl.bindVertexArray(null);
      gl.depthFunc(gl.LEQUAL);
      gl.useProgram(sky.program);
      gl.uniform3f(sky.at("uRight"), ...seen.x);
      gl.uniform3f(sky.at("uUp"), ...seen.y);
      gl.uniform3f(sky.at("uBack"), ...seen.z);
      gl.uniform3f(sky.at("uOrb"), ...ORB);
      gl.uniform1f(sky.at("uNight"), night);
      gl.uniform2f(
        sky.at("uLens"),
        Math.tan(fov / 2) * aspect,
        Math.tan(fov / 2)
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    const { at, program } = picture;
    gl.useProgram(program);
    gl.uniform1i(at("uShade"), 0);
    gl.uniform1i(at("uAbove"), 1);
    gl.uniform1i(at("uText"), 2);
    gl.uniformMatrix4fv(at("uLampView"), false, sunView);
    gl.uniformMatrix4fv(at("uTopView"), false, topView);
    gl.uniform3f(at("uEye"), ...eye);
    gl.uniform3f(at("uSun"), ...SUN);
    gl.uniform3f(at("uAccent"), ...accentColor);
    gl.uniform3f(at("uTruck"), trip.mode === "road" ? x + 6.2 : -999, 2.3, 1.2);
    gl.uniform3f(at("uShip"), trip.mode === "sea" ? x : -999, y, 1.4);
    gl.uniform3f(at("uPorch"), length + 21.4, 3.6, -8.6);
    gl.uniform1f(at("uHome"), opened());
    gl.uniform1f(at("uNight"), night);
    gl.uniform1f(at("uWake"), clamp(speed / 26));
    paint(picture, camera, [122, 66]);
    paintSky();
  };

  /** Builds the other trips once this one is delivered, so switching is instant. */
  const prepare = () => {
    const name = LATER.find((model) => !meshes.has(model));
    if (name) {
      upload(name, build(name));
      later = setTimeout(prepare, 160);
    }
  };

  const isResting = () =>
    pace < 0.02 && (load < 0 || ended > 5.5) && Math.abs(turn - turnTo) < 0.002;

  const measure = () => {
    const { clientHeight, clientWidth } = host;
    if (!(clientHeight && clientWidth)) {
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2) * quality;
    canvas.width = Math.round(clientWidth * ratio);
    canvas.height = Math.round(clientHeight * ratio);
    aspect = clientWidth / clientHeight;
    draw();
  };

  const loop = (now: number) => {
    frame = 0;
    const passed = Math.min((now - before) / 1000, 0.05);
    slow = clamp(slow + (now - before > 27 ? 1 : -1), -240, 26);
    before = now;
    if (passed > 0) {
      const { length } = TRIPS[trip.mode];
      const along = trip.progress.get() * length;
      const next = clamp((along - distance) / passed, -80, 80);
      pushed = mix(pushed, (next - speed) / passed, Math.min(1, passed * 14));
      speed = next;
      distance = along;
    }
    const steps = Math.max(1, Math.ceil(passed * 120));
    for (let index = 0; index < steps; index += 1) {
      step(passed / steps);
    }
    if (slow === 26 && quality > 0.55) {
      slow = 0;
      quality *= 0.8;
      measure();
    } else if (slow === -240 && quality < 1 && raises > 0) {
      slow = 0;
      raises -= 1;
      quality = Math.min(1, quality / 0.8);
      measure();
    } else {
      refresh = !refresh;
      draw(refresh);
    }
    if (visible && !isResting()) {
      frame = requestAnimationFrame(loop);
    }
  };

  const wake = () => {
    if (!frame && visible && !still) {
      before = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };

  const recolor = () => {
    const style = getComputedStyle(host);
    accentColor = readColor(style.color);
    night = Number(style.getPropertyValue("--courier-route-night")) || 0;
  };
  const repaint = () => {
    recolor();
    draw();
  };

  recolor();
  writeSigns(first.from, first.to);
  measure();

  const resizes = new ResizeObserver(measure);
  resizes.observe(host);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    wake();
  });
  sight.observe(host);
  const themes = new MutationObserver(repaint);
  themes.observe(document.documentElement, {
    attributeFilter: ["class", "data-theme", "style"],
  });
  host.addEventListener("transitionend", repaint);
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === "touch") {
      return;
    }
    const { left, width } = host.getBoundingClientRect();
    turnTo =
      event.type === "pointerleave"
        ? 0
        : ((event.clientX - left) / width) * 2 - 1;
    wake();
  };
  host.addEventListener("pointermove", onPointer);
  host.addEventListener("pointerleave", onPointer);
  const onLost = (event: Event) => {
    event.preventDefault();
    first.onLost();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    arrive: () => {
      ended = 0;
      clearTimeout(later);
      later = setTimeout(prepare, 2600);
      wake();
    },
    destroy: () => {
      clearTimeout(later);
      cancelAnimationFrame(frame);
      resizes.disconnect();
      sight.disconnect();
      themes.disconnect();
      host.removeEventListener("transitionend", repaint);
      host.removeEventListener("pointermove", onPointer);
      host.removeEventListener("pointerleave", onPointer);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
    /** Drops the parcel in and wakes the world up. */
    leave: () => {
      load = 0;
      hop = 0;
      wake();
    },
    rename: (from: string, to: string) => {
      writeSigns(from, to);
      draw();
    },
    /** Shows the end of the trip straight away. */
    settle: () => {
      still = true;
      cancelAnimationFrame(frame);
      frame = 0;
      load = 9;
      ended = 9;
      speed = 0;
      pitch = 0;
      draw();
    },
    /** Moves to another trip, with the old view fading out over the new one. */
    show: (next: Trip) => {
      if (next.id === trip.id) {
        return;
      }
      draw();
      const old = document.createElement("canvas");
      old.width = canvas.width;
      old.height = canvas.height;
      old.getContext("2d")?.drawImage(canvas, 0, 0);
      old.style.cssText = `${canvas.style.cssText};pointer-events:none`;
      host.replaceChildren(canvas, old);
      const fade = old.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: still ? 1 : 420,
        easing: "ease-out",
      });
      fade.addEventListener("finish", () => old.remove());
      trip = next;
      still = false;
      load = -1;
      ended = -1;
      distance = 0;
      speed = 0;
      pushed = 0;
      pitch = 0;
      pitchSpeed = 0;
      bump = 0;
      puffs = [];
      pace = 1;
      draw();
      wake();
    },
  };
};

const Fallback = ({ trip }: { trip: Trip }) => {
  const Icon = ICONS[trip.mode];
  const left = useTransform(trip.progress, [0, 1], ["12%", "88%"]);
  return (
    <div className="absolute inset-0">
      <div className="border-foreground/30 absolute inset-x-[12%] top-1/2 border-t-2 border-dashed" />
      <motion.span
        className="bg-background text-(--courier-route-accent) absolute top-1/2 grid size-12 -translate-1/2 place-items-center rounded-full shadow-md"
        style={{ left }}
      >
        <Icon className="size-6" strokeWidth={1.75} />
      </motion.span>
    </div>
  );
};

const Scene = ({
  trip,
  from,
  to,
  arrived,
  started,
}: {
  trip: Trip;
  from: string;
  to: string;
  arrived: boolean;
  started: boolean;
}) => {
  const reduced = useReducedMotion();
  const host = React.useRef<HTMLDivElement>(null);
  const scene = React.useRef<ReturnType<typeof createScene>>(null);
  const [plain, setPlain] = React.useState(false);
  const opening = React.useRef({ from, to, trip });

  React.useEffect(() => {
    if (plain || !host.current) {
      return;
    }
    const made = createScene(host.current, {
      ...opening.current,
      onLost: () => setPlain(true),
    });
    if (!made) {
      setPlain(true);
      return;
    }
    scene.current = made;
    return () => {
      scene.current = null;
      made.destroy();
    };
  }, [plain]);

  React.useEffect(() => {
    let live = true;
    const write = async () => {
      scene.current?.rename(from, to);
      await document.fonts.ready;
      if (live) {
        scene.current?.rename(from, to);
      }
    };
    void write();
    return () => {
      live = false;
    };
  }, [from, to]);

  React.useEffect(() => {
    scene.current?.show(trip);
    if (reduced) {
      scene.current?.settle();
    } else if (started) {
      scene.current?.leave();
    }
  }, [reduced, started, trip]);

  React.useEffect(() => {
    if (arrived && !reduced) {
      scene.current?.arrive();
    }
  }, [arrived, reduced]);

  return (
    <div
      ref={host}
      aria-hidden
      className="absolute inset-0 text-(--courier-route-accent) [--courier-route-night:0] dark:[--courier-route-night:1]"
    >
      {plain ? <Fallback trip={trip} /> : null}
    </div>
  );
};

const Roll = ({ value, className }: { value: string; className?: string }) => (
  <span className={cn("inline-grid", className)}>
    <AnimatePresence initial={false}>
      <motion.span
        key={value}
        className="[grid-area:1/1] whitespace-pre"
        initial={{ opacity: 0, y: "0.5em" }}
        animate={{ opacity: 1, y: 0 }}
        exit={{
          opacity: 0,
          transition: { duration: 0.12 },
          y: "-0.5em",
        }}
        transition={{ duration: 0.2 }}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  </span>
);

const Digit = ({ digit }: { digit: number }) => (
  <span className="inline-block h-[1.2em] overflow-hidden leading-[1.2]">
    <motion.span
      className="flex flex-col"
      initial={false}
      animate={{ y: `${digit * -10}%` }}
    >
      {Array.from({ length: 10 }, (_, value) => (
        <span key={value}>{value}</span>
      ))}
    </motion.span>
  </span>
);

const Price = ({ text }: { text: string }) => (
  <span className="inline-flex items-center leading-[1.2]">
    {[...text].map((letter, index) => {
      const key = text.length - index;
      return /\d/.test(letter) ? (
        <Digit key={key} digit={Number(letter)} />
      ) : (
        <span key={key} className="whitespace-pre">
          {letter}
        </span>
      );
    })}
  </span>
);

const inDays = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

const unsubscribe = () => null;
const subscribeNever = () => unsubscribe;
let today = 0;
const readToday = () => {
  today ||= Date.now();
  return today;
};

const addDays = (time: number, days: number) => {
  const date = new Date(time);
  date.setDate(date.getDate() + days);
  return date;
};

type CourierRouteProps = Omit<
  React.ComponentProps<"div">,
  "children" | "defaultValue"
> & {
  options: CourierOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Written on the sign of the building the parcel leaves. */
  from?: string;
  /** Written on the sign by the house it reaches. */
  to?: string;
  /** The day the parcel leaves. Defaults to today. */
  start?: Date;
  locale?: string;
  currency?: string;
  /** Submits the chosen id with a form. */
  name?: string;
};

const CourierRoute = ({
  options,
  value,
  defaultValue,
  onValueChange,
  from = "Our studio",
  to = "Your door",
  start,
  locale = "en-US",
  currency = "USD",
  name,
  className,
  "aria-label": label = "Delivery",
  ...props
}: CourierRouteProps) => {
  const id = React.useId();
  const reduced = useReducedMotion();
  const scene = React.useRef<HTMLDivElement>(null);
  const inView = useInView(scene, { amount: 0.4, once: true });
  const now = React.useSyncExternalStore(subscribeNever, readToday, () => 0);
  const leaves = start?.getTime() ?? now;

  const [inner, setInner] = React.useState(defaultValue ?? options[0]?.id);
  const selected = value ?? inner;
  const option = options.find((entry) => entry.id === selected) ?? options[0];
  const { days, mode } = option;

  const [trip, setTrip] = React.useState<Trip>(() => ({
    id: 0,
    mode,
    progress: motionValue(0),
  }));
  const [tripOption, setTripOption] = React.useState(option.id);
  const [day, setDay] = React.useState(0);
  const [arrived, setArrived] = React.useState(false);
  if (tripOption !== option.id) {
    setTripOption(option.id);
    setTrip({ id: trip.id + 1, mode, progress: motionValue(0) });
    setDay(0);
    setArrived(false);
  }

  React.useEffect(() => {
    if (reduced) {
      trip.progress.jump(1);
      setDay(days);
      setArrived(true);
      return;
    }
    if (!inView) {
      return;
    }
    const controls = animate(trip.progress, 1, {
      delay: LOADING,
      duration: TRIPS[trip.mode].seconds,
      ease: [0.45, 0.02, 0.35, 1],
      onComplete: () => setArrived(true),
    });
    return () => controls.stop();
  }, [days, inView, reduced, trip]);

  useMotionValueEvent(trip.progress, "change", (progress) =>
    setDay(Math.min(days, Math.floor(progress * days + 0.02)))
  );

  const money = (price: number) =>
    price === 0
      ? "Free"
      : new Intl.NumberFormat(locale, {
          currency,
          minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
          style: "currency",
        }).format(price);
  const date = addDays(leaves, arrived ? days : day);
  const part = (format: Intl.DateTimeFormatOptions) =>
    leaves ? date.toLocaleDateString(locale, format) : "\u00A0";
  const lands = leaves
    ? addDays(leaves, days).toLocaleDateString(locale, {
        day: "numeric",
        month: "long",
        weekday: "long",
      })
    : "";

  const choose = (next: string) => {
    if (next !== option.id) {
      setInner(next);
      onValueChange?.(next);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const index = options.findIndex((entry) => entry.id === option.id);
    const target = {
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index - 1,
      End: options.length - 1,
      Home: 0,
    }[event.key];
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    const next = (target + options.length) % options.length;
    choose(options[next].id);
    const radios =
      event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
    radios[next]?.focus();
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        data-slot="courier-route"
        className={cn(
          "border-border/60 bg-muted/50 dark:bg-card @container w-full rounded-2xl border p-1 [--courier-route-accent:var(--color-orange-600)]",
          className
        )}
        {...props}
      >
        <div className="bg-card dark:bg-background overflow-hidden rounded-xl shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:shadow-none">
          <div
            ref={scene}
            data-slot="courier-route-scene"
            className="relative aspect-[5/3] overflow-hidden bg-linear-to-b from-sky-200 to-sky-50 @lg:aspect-[12/5] dark:from-slate-950 dark:to-slate-800"
          >
            <Scene
              trip={trip}
              from={from}
              to={to}
              arrived={arrived}
              started={inView}
            />
          </div>
          <div
            data-slot="courier-route-summary"
            className="flex items-end justify-between gap-4 px-4 py-3.5"
          >
            <div className="min-w-0" aria-hidden>
              <p className="text-muted-foreground text-sm">
                <Roll value={arrived ? "Arrives" : "On its way"} />
              </p>
              <p className="mt-0.5 flex gap-[0.3em] text-2xl font-semibold tracking-tight tabular-nums">
                <Roll value={part({ day: "numeric", month: "short" })} />
                <Roll
                  className="text-muted-foreground font-medium"
                  value={part({ weekday: "short" })}
                />
              </p>
            </div>
            <div className="shrink-0 text-right" aria-hidden>
              <p className="text-muted-foreground text-sm">
                <Roll
                  className="justify-items-end"
                  value={option.note ?? inDays(days)}
                />
              </p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums">
                {option.price === 0 ? (
                  "Free"
                ) : (
                  <Price text={money(option.price)} />
                )}
              </p>
            </div>
            <p role="status" className="sr-only">
              {`${option.label}, arrives ${lands}, ${money(option.price)}.`}
            </p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label={label}
          tabIndex={-1}
          className="mt-1 grid gap-1 outline-none @lg:auto-cols-fr @lg:grid-flow-col"
          onKeyDown={onKeyDown}
        >
          {options.map((entry) => {
            const Icon = ICONS[entry.mode];
            const checked = entry.id === option.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                data-slot="courier-route-option"
                className={cn(
                  "focus-visible:ring-ring/50 relative flex min-h-13 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors focus-visible:ring-[3px]",
                  checked
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => choose(entry.id)}
              >
                {checked ? (
                  <motion.span
                    layoutId={`${id}-chosen`}
                    aria-hidden
                    className="bg-card absolute inset-0 rounded-xl shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-neutral-800"
                  />
                ) : null}
                <Icon
                  aria-hidden
                  className={cn(
                    "relative size-5 shrink-0 transition-colors",
                    checked && "text-(--courier-route-accent)"
                  )}
                  strokeWidth={1.75}
                />
                <span className="relative min-w-0 flex-1">
                  <span className="text-foreground block truncate font-medium">
                    {entry.label}
                  </span>
                  <span className="text-muted-foreground block text-xs">
                    {inDays(entry.days)}
                  </span>
                </span>
                <span className="relative tabular-nums">
                  {money(entry.price)}
                </span>
              </button>
            );
          })}
        </div>
        {name ? <input type="hidden" name={name} value={option.id} /> : null}
      </div>
    </MotionConfig>
  );
};

export { CourierRoute };
export type { CourierMode, CourierOption, CourierRouteProps };
