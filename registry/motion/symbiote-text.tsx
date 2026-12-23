"use client";

import { cancelFrame, frame, useReducedMotion } from "motion/react";
import type { FrameData } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const PAD = 0.5;
const MAX_TENDRILS = 6;
const FAR = 1e10;

const VERTEX = `#version 300 es
in vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D letters;
uniform vec2 size;
uniform float pixels;
uniform float time;
uniform float radius;
uniform float rim;
uniform vec4 body;
uniform vec4 strands[${MAX_TENDRILS}];
uniform vec2 shapes[${MAX_TENDRILS}];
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

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

float toSegment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
  return length(p - a - ab * t);
}

float toStrand(vec2 p, vec4 ends, vec2 shape) {
  vec2 ab = ends.zw - ends.xy;
  float len = max(length(ab), 1e-4);
  vec2 along = ab / len;
  vec2 q = p - ends.xy;
  float t = clamp(dot(q, along) / len, 0.0, 1.0);
  float side = dot(q, vec2(-along.y, along.x)) - shape.x * 4.0 * t * (1.0 - t);
  float ahead = dot(q, along) - t * len;
  float root = 0.022 * pow(1.0 - t, 6.0);
  float thread = mix(0.013, 0.006, t) / (1.0 + len * 0.6);
  return length(vec2(ahead, side)) - max(root + thread, 0.7 / pixels) * shape.y;
}

float surface(vec2 p) {
  float letter = texture(letters, p / size).r;
  float drift = noise(p * 2.6 + time * 0.12) * 0.65 + noise(p * 7.0 - time * 0.09) * 0.35;
  float front = radius - toSegment(p, body.xy, body.zw) + (drift - 0.5) * 0.6;
  float sinew = 1.0 - abs(2.0 * noise(p * vec2(8.0, 5.0) + vec2(drift * 2.5, time * 0.16)) - 1.0);
  float swell = 0.015 + 0.03 * sinew * sinew * sinew * smoothstep(0.0, 0.45, front);
  float d = smax(letter - swell, -front, 0.06);
  for (int i = 0; i < ${MAX_TENDRILS}; i++) {
    if (shapes[i].y > 0.0) {
      d = smin(d, toStrand(p, strands[i], shapes[i]), 0.05);
    }
  }
  return d;
}

float relief(vec2 p, float d) {
  float depth = clamp(-d / 0.08, 0.0, 1.0);
  float ripple = noise(p * vec2(11.0, 7.0) + vec2(time * 0.1, -time * 0.14));
  return 0.08 * sqrt(depth * (2.0 - depth)) + 0.014 * ripple * depth;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / pixels, size.y - gl_FragCoord.y / pixels);
  float d = surface(p);
  float edge = 0.75 / pixels;
  if (d > edge) {
    color = vec4(0.0);
    return;
  }

  float e = max(0.012, 1.0 / pixels);
  vec2 dx = vec2(e, 0.0);
  vec2 dy = vec2(0.0, e);
  vec2 slope = vec2(
    relief(p + dx, surface(p + dx)) - relief(p - dx, surface(p - dx)),
    relief(p + dy, surface(p + dy)) - relief(p - dy, surface(p - dy))
  ) / (2.0 * e);
  vec3 n = normalize(vec3(-slope.x, slope.y, 1.0));
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);

  float key = smoothstep(0.86, 0.985, dot(r, normalize(vec3(-0.5, 0.72, 0.48))));
  float mass = smoothstep(0.004, 0.03, -d);
  float strip = smoothstep(0.16, 0.0, abs(r.y + r.x * 0.35 + 0.42)) * smoothstep(-0.1, 0.6, r.z);
  float sky = smoothstep(-0.1, 1.0, r.y) * 0.11;
  float fresnel = pow(1.0 - n.z, 2.5);

  vec3 ink = vec3(0.016, 0.018, 0.022);
  ink += vec3(0.92, 0.96, 1.0) * key * mix(0.25, 0.9, mass);
  ink += vec3(0.42, 0.5, 0.62) * strip * 0.32;
  ink += vec3(0.5, 0.58, 0.7) * (sky + fresnel * rim);

  float alpha = smoothstep(edge, -edge, d);
  color = vec4(min(ink, 1.0) * alpha, alpha);
}`;

interface Point {
  x: number;
  y: number;
}

interface EdgePoint extends Point {
  glyph: number;
}

interface Host {
  edges: EdgePoint[];
  em: number;
  field: Float32Array;
  fieldHeight: number;
  fieldWidth: number;
  height: number;
  lightText: boolean;
  width: number;
}

interface Tendril {
  age: number;
  from: EdgePoint | null;
  life: number;
  slack: number;
  state: "hold" | "recoil" | "strike" | "wait";
  tip: Point;
  to: EdgePoint | null;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** One pass of the exact distance transform by Felzenszwalb and Huttenlocher. */
const sweep = (
  grid: Float64Array,
  offset: number,
  stride: number,
  length: number
) => {
  const line = new Float64Array(length);
  const hull = new Int32Array(length);
  const bounds = new Float64Array(length + 1);
  for (let q = 0; q < length; q += 1) {
    line[q] = grid[offset + q * stride];
  }
  let k = 0;
  bounds[0] = -FAR;
  bounds[1] = FAR;
  for (let q = 1; q < length; q += 1) {
    let cross = 0;
    do {
      const r = hull[k];
      cross = (line[q] - line[r] + q * q - r * r) / (q - r) / 2;
      k -= 1;
    } while (cross <= bounds[k + 1] && k > -1);
    k += 2;
    hull[k] = q;
    bounds[k] = cross;
    bounds[k + 1] = FAR;
  }
  k = 0;
  for (let q = 0; q < length; q += 1) {
    while (bounds[k + 1] < q) {
      k += 1;
    }
    grid[offset + q * stride] = line[hull[k]] + (q - hull[k]) ** 2;
  }
};

const measure = (grid: Float64Array, width: number, height: number) => {
  for (let x = 0; x < width; x += 1) {
    sweep(grid, x, width, height);
  }
  for (let y = 0; y < height; y += 1) {
    sweep(grid, y * width, 1, width);
  }
};

const soften = (
  field: Float32Array,
  stride: number,
  width: number,
  height: number
) => {
  const source = [...field];
  for (let y = 2; y < height - 2; y += 1) {
    for (let x = 2; x < width - 2; x += 1) {
      const i = y * width + x;
      field[i] =
        (source[i - stride * 2] +
          source[i + stride * 2] +
          4 * (source[i - stride] + source[i + stride]) +
          6 * source[i]) /
        16;
    }
  }
};

/** Rasterises the real letters into a signed distance field, in em. */
const readHost = (root: HTMLElement, label: HTMLElement): Host | null => {
  const style = getComputedStyle(label);
  const em = Number.parseFloat(style.fontSize);
  const bounds = root.getBoundingClientRect();
  const width = bounds.width / em + PAD * 2;
  const height = bounds.height / em + PAD * 2;
  const scale = Math.min(2, Math.max(0.5, 96 / em));
  const fieldWidth = Math.ceil(width * em * scale);
  const fieldHeight = Math.ceil(height * em * scale);
  const canvas = document.createElement("canvas");
  canvas.width = fieldWidth;
  canvas.height = fieldHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const node = label.firstChild;
  if (!context || !node) {
    return null;
  }

  context.fillStyle = style.color;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  context.clearRect(0, 0, 1, 1);

  context.scale(scale, scale);
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.fillStyle = "#000";
  const ascent = context.measureText("x").fontBoundingBoxAscent;
  const range = document.createRange();
  const glyphs: DOMRect[] = [];
  let offset = 0;
  for (const letter of node.textContent ?? "") {
    range.setStart(node, offset);
    offset += letter.length;
    range.setEnd(node, offset);
    const rect = range.getBoundingClientRect();
    if (letter.trim() && rect.width > 0) {
      const left = rect.left - bounds.left + em * PAD;
      const top = rect.top - bounds.top + em * PAD;
      context.fillText(
        style.textTransform === "uppercase" ? letter.toUpperCase() : letter,
        left,
        top + ascent
      );
      glyphs.push(
        new DOMRect(left / em, top / em, rect.width / em, rect.height / em)
      );
    }
  }

  const { data } = context.getImageData(0, 0, fieldWidth, fieldHeight);
  const count = fieldWidth * fieldHeight;
  const outside = new Float64Array(count);
  const inside = new Float64Array(count);
  for (let i = 0; i < count; i += 1) {
    const alpha = data[i * 4 + 3] / 255;
    outside[i] = alpha === 0 ? FAR : Math.max(0, 0.5 - alpha) ** 2;
    inside[i] = alpha === 1 ? FAR : Math.max(0, alpha - 0.5) ** 2;
  }
  measure(outside, fieldWidth, fieldHeight);
  measure(inside, fieldWidth, fieldHeight);

  const field = new Float32Array(count);
  const edges: EdgePoint[] = [];
  const taken = new Set<string>();
  const unit = 1 / (em * scale);
  for (let i = 0; i < count; i += 1) {
    const texels = Math.sqrt(outside[i]) - Math.sqrt(inside[i]);
    field[i] = texels * unit;
    if (Math.abs(texels) < 0.75) {
      const x = ((i % fieldWidth) + 0.5) * unit;
      const y = (Math.floor(i / fieldWidth) + 0.5) * unit;
      const key = `${Math.floor(x / 0.06)}:${Math.floor(y / 0.06)}`;
      if (!taken.has(key)) {
        taken.add(key);
        edges.push({
          glyph: glyphs.findIndex(
            (box) =>
              x >= box.left && x < box.right && y >= box.top && y < box.bottom
          ),
          x,
          y,
        });
      }
    }
  }

  for (const stride of [1, fieldWidth, 1, fieldWidth]) {
    soften(field, stride, fieldWidth, fieldHeight);
  }

  return {
    edges,
    em,
    field,
    fieldHeight,
    fieldWidth,
    height,
    lightText: red * 0.3 + green * 0.59 + blue * 0.11 > 128,
    width,
  };
};

const createPainter = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    premultipliedAlpha: true,
  });
  const program = gl?.createProgram();
  if (!gl || !program) {
    return null;
  }
  for (const [type, code] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      return null;
    }
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "corner");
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
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ]) {
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  }
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    body: at("body"),
    pixels: at("pixels"),
    radius: at("radius"),
    rim: at("rim"),
    shapes: at("shapes"),
    size: at("size"),
    strands: at("strands"),
    time: at("time"),
  };

  return {
    clear: () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
    load: (host: Host) => {
      const density = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(host.width * host.em * density);
      canvas.height = Math.round(host.height * host.em * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R16F,
        host.fieldWidth,
        host.fieldHeight,
        0,
        gl.RED,
        gl.FLOAT,
        host.field
      );
      gl.uniform2f(uniforms.size, host.width, host.height);
      gl.uniform1f(uniforms.pixels, host.em * density);
      gl.uniform1f(uniforms.rim, host.lightText ? 1.25 : 0.4);
    },
    paint: (
      time: number,
      radius: number,
      trail: Point,
      head: Point,
      strands: Float32Array,
      shapes: Float32Array
    ) => {
      gl.uniform1f(uniforms.time, time);
      gl.uniform1f(uniforms.radius, radius);
      gl.uniform4f(uniforms.body, trail.x, trail.y, head.x, head.y);
      gl.uniform4fv(uniforms.strands, strands);
      gl.uniform2fv(uniforms.shapes, shapes);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
};

const createSymbiote = (
  root: HTMLElement,
  label: HTMLElement,
  layer: HTMLElement,
  reach: number,
  count: number
) => {
  let painter: ReturnType<typeof createPainter> = null;
  let canvas: HTMLCanvasElement | null = null;
  let host: Host | null = null;
  let awake = false;
  let hovering = false;
  let spread = 0;
  let time = random(0, 50);
  const pointer: Point = { x: 0, y: 0 };
  const head: Point = { x: 0, y: 0 };
  const trail: Point = { x: 0, y: 0 };
  const strands = new Float32Array(MAX_TENDRILS * 4);
  const shapes = new Float32Array(MAX_TENDRILS * 2);
  const tendrils: Tendril[] = Array.from(
    { length: Math.min(MAX_TENDRILS, Math.max(0, count)) },
    (_, index) => ({
      age: 0,
      from: null,
      life: 0.25 + index * 0.35,
      slack: 0,
      state: "wait",
      tip: { x: 0, y: 0 },
      to: null,
    })
  );

  const enter = (tendril: Tendril, state: Tendril["state"], life: number) => {
    tendril.state = state;
    tendril.age = 0;
    tendril.life = life;
  };

  const strike = (tendril: Tendril, bridging: boolean) => {
    const edges = host?.edges ?? [];
    const anchors = edges.filter((point) => {
      const gap = distance(point, pointer);
      return gap > 0.2 && gap < reach * 0.55;
    });
    const from = anchors[Math.floor(Math.random() * anchors.length)];
    const landings =
      from && bridging
        ? edges.filter((point) => {
            const gap = distance(point, from);
            return point.glyph !== from.glyph && gap > 0.16 && gap < 0.6;
          })
        : [];
    if (!from || (bridging && landings.length === 0)) {
      enter(tendril, "wait", 0.2);
      return;
    }
    tendril.from = from;
    tendril.to = bridging
      ? landings[Math.floor(Math.random() * landings.length)]
      : null;
    tendril.slack = random(0.03, 0.09) * (Math.random() < 0.5 ? -1 : 1);
    enter(tendril, "strike", random(0.08, 0.13));
  };

  const moveTendril = (tendril: Tendril, index: number, delta: number) => {
    tendril.age += delta;
    const { age, from, life } = tendril;
    if (tendril.state === "wait") {
      shapes[index * 2 + 1] = 0;
      if (hovering && spread > 0.35 && age > life) {
        strike(tendril, index % 3 === 2);
      }
      return false;
    }
    if (!from) {
      return false;
    }

    const target = tendril.to ?? pointer;
    let growth = 1;
    let bow = tendril.slack * Math.max(0, 1 - distance(from, target));
    if (tendril.state === "strike") {
      growth = 1 - (1 - Math.min(1, age / life)) ** 3;
      bow = tendril.slack * 2 * (1 - growth) + bow;
      if (age >= life) {
        enter(tendril, "hold", random(0.7, 2.2));
      }
    } else if (tendril.state === "hold") {
      bow += 0.035 * Math.exp(-age * 9) * Math.sin(age * 70);
      if (!hovering || age > life || distance(from, target) > reach * 1.15) {
        enter(tendril, "recoil", random(0.14, 0.22));
      }
    } else {
      const progress = Math.min(1, age / life);
      growth = 1 - progress * progress * (3 - 2 * progress);
      bow += tendril.slack * 2.5 * Math.sin(progress * Math.PI);
      if (progress === 1) {
        tendril.from = null;
        enter(tendril, "wait", random(0.25, 1.1));
      }
    }
    if (tendril.state !== "recoil") {
      tendril.tip.x = target.x;
      tendril.tip.y = target.y;
    }
    strands[index * 4] = from.x;
    strands[index * 4 + 1] = from.y;
    strands[index * 4 + 2] = from.x + (tendril.tip.x - from.x) * growth;
    strands[index * 4 + 3] = from.y + (tendril.tip.y - from.y) * growth;
    shapes[index * 2] = bow;
    shapes[index * 2 + 1] = Math.min(1, growth * 4);
    return true;
  };

  const tick = ({ delta: elapsed }: FrameData) => {
    const delta = Math.min(elapsed, 40) / 1000;
    time += delta;
    const follow = (point: Point, target: Point, rate: number) => {
      const step = 1 - Math.exp(-delta * rate);
      point.x += (target.x - point.x) * step;
      point.y += (target.y - point.y) * step;
    };
    follow(head, pointer, 7);
    follow(trail, head, 2.2);
    spread +=
      ((hovering ? 1 : 0) - spread) *
      (1 - Math.exp(-delta * (hovering ? 2.6 : 4)));

    let alive = false;
    for (const [index, tendril] of tendrils.entries()) {
      alive = moveTendril(tendril, index, delta) || alive;
    }
    painter?.paint(
      time,
      -0.35 + spread * (reach * 0.6 + 0.35),
      trail,
      head,
      strands,
      shapes
    );

    if (!hovering && !alive && spread < 0.02) {
      awake = false;
      spread = 0;
      painter?.clear();
      cancelFrame(tick);
    }
  };

  const wake = () => {
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "size-full";
      layer.replaceChildren(canvas);
      painter = createPainter(canvas);
    }
    host = painter ? readHost(root, label) : null;
    if (!host || !painter) {
      return false;
    }
    painter.load(host);
    return true;
  };

  return {
    destroy: () => {
      cancelFrame(tick);
      painter?.destroy();
      canvas?.remove();
    },
    move: (clientX: number, clientY: number) => {
      const starting = !awake;
      if (starting && !wake()) {
        return;
      }
      const bounds = root.getBoundingClientRect();
      const em = host?.em ?? 1;
      pointer.x = (clientX - bounds.left) / em + PAD;
      pointer.y = (clientY - bounds.top) / em + PAD;
      hovering = true;
      if (starting) {
        awake = true;
        Object.assign(head, pointer);
        Object.assign(trail, pointer);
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
  /** How far the symbiote spreads from the pointer, in em. */
  reach?: number;
  /** How many tendrils can be out at once, up to 6. */
  tendrils?: number;
};

const SymbioteText = ({
  children,
  reach = 1,
  tendrils = 3,
  className,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  onPointerCancel,
  ...props
}: SymbioteTextProps) => {
  const reducedMotion = useReducedMotion();
  const rootRef = React.useRef<HTMLSpanElement>(null);
  const labelRef = React.useRef<HTMLSpanElement>(null);
  const layerRef = React.useRef<HTMLSpanElement>(null);
  const symbiote = React.useRef<ReturnType<typeof createSymbiote> | null>(null);

  React.useEffect(() => {
    if (
      reducedMotion ||
      !rootRef.current ||
      !labelRef.current ||
      !layerRef.current
    ) {
      return;
    }
    const creature = createSymbiote(
      rootRef.current,
      labelRef.current,
      layerRef.current,
      reach,
      tendrils
    );
    symbiote.current = creature;
    return () => {
      creature.destroy();
      symbiote.current = null;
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
        data-slot="symbiote-text-layer"
        className="pointer-events-none absolute -inset-[0.5em]"
      />
    </span>
  );
};

export { SymbioteText };
export type { SymbioteTextProps };
