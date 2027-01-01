"use client";

import {
  animate,
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const CLICK = { damping: 21, stiffness: 190, type: "spring" } as const;
const CAPTION = { duration: 0.32, ease: [0.22, 1, 0.36, 1] } as const;
const FLICK_SECONDS = 0.16;
const GATE_ANGLE = -135;
const MIN_WINDOWS = 9;
const GAP = 1.08;
const RADIANS = 180 / Math.PI;

const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

const wrap = (value: number, size: number) => ((value % size) + size) % size;

const nearestTo = (value: number, center: number, size: number) =>
  value + Math.round((center - value) / size) * size;

const turnBetween = (from: number, to: number) =>
  wrap(to - from + 180, 360) - 180;

const angleAt = (event: React.PointerEvent) => {
  const box = event.currentTarget.getBoundingClientRect();
  return (
    Math.atan2(
      event.clientY - box.top - box.height / 2,
      event.clientX - box.left - box.width / 2
    ) * RADIANS
  );
};

interface SlideReelSlide {
  src: string;
  alt: string;
  title: string;
  caption?: string;
}

/** How far the scene reaches past the edge of the disc, in disc radii. */
const REACH = 1.26;
const WINDOW_AT = 0.7;
const NOTCH_DEPTH = 0.075;
const PHOTO = 256;
const PRINT = 1024;
const MAX_PIXELS = 1100;

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0, 1);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
out vec4 color;
uniform sampler2DArray uPhotos;
uniform sampler2D uPrint;
uniform vec2 uSize;
uniform float uTurn, uStep, uGate, uTotal, uHalf, uSmear, uPawl, uBright, uDark, uWobble;
const float WINDOW = ${WINDOW_AT.toFixed(3)};
const float TAU = 6.2831853;
const vec3 KEY = normalize(vec3(-.55, -.72, .80));

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, c * p.y - s * p.x); }
float box(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}
float shoulder(float d, float w) { float t = 1. - clamp(-d / w, 0., 1.); return sqrt(max(1. - t * t, 0.)); }
/** The place of a point inside its nearest window, and which window that is. */
vec3 cell(vec2 p) {
  float slot = round((atan(p.y, p.x)) / uStep);
  return vec3(turn(p, slot * uStep), slot);
}
float notch(vec2 p) {
  vec2 q = turn(p, (round(atan(p.y, p.x) / uStep - .5) + .5) * uStep);
  return box(q - vec2(1.0, 0), vec2(${NOTCH_DEPTH.toFixed(3)}, .021), .018);
}
float window_(vec2 p) { return box(cell(p).xy - vec2(WINDOW, 0), vec2(uHalf), .022); }
float disc(vec2 p) { return max(length(p) - 1., -notch(p)); }
float card(vec2 p) { return max(disc(p), -min(window_(p), length(p) - .062)); }

/** The metal gate, its arm, and the plate the catch turns on. All stand still. */
float gate(vec2 g) {
  float frame_ = abs(box(g - vec2(WINDOW, 0), vec2(uHalf + .030), .040)) - .0165;
  float arm = box(g - vec2(1.045, -.02), vec2(.150, .030), .012);
  float plate = box(g - vec2(1.165, .10), vec2(.048, .165), .034);
  return min(frame_, min(arm, plate));
}
float pawl(vec2 g) {
  vec2 q = turn(g, uStep * .5);
  vec2 tip = vec2(uPawl, 0.), base = turn(vec2(1.165, .10), uStep * .5);
  vec2 along = tip - base, off = q - base;
  float t = clamp(dot(off, along) / dot(along, along), 0., 1.);
  return min(length(off - along * t) - mix(.030, .0125, t), length(off) - .036);
}
vec3 screen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 room(vec3 r) {
  float up = -r.y;
  vec3 c = vec3(mix(.10, .60, smoothstep(-.7, .8, up)));
  c *= 1. - .7 * smoothstep(.24, .02, abs(up + .15));
  c += 2.6 * smoothstep(.84, .97, dot(r, KEY));
  c += vec3(1., .82, .58) * .5 * smoothstep(.3, .9, r.x);
  c += vec3(.8, .9, 1.) * smoothstep(.12, .04, abs(up - .35 - r.x * .3));
  return c * mix(1., .55, uDark);
}
vec3 film(vec2 local, float slot) {
  float layer = mod(slot, uTotal);
  vec2 uv = vec2(local.y, WINDOW - local.x) / (uHalf * 2.) + .5;
  vec3 sum = vec3(0);
  for (int i = -2; i <= 2; i++) sum += texture(uPhotos, vec3(uv + vec2(float(i) * uSmear, 0), layer)).rgb;
  return sum / 5.;
}
float ink(vec2 q) { return texture(uPrint, q * .5 + .5).a; }

void main() {
  vec2 p = (vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize - .5) * 2. * ${REACH.toFixed(2)};
  float e = 2. * ${REACH.toFixed(2)} / uSize.x;
  vec2 q = turn(p, uTurn), g = turn(p, uGate);
  vec2 lean = KEY.xy / KEY.z;

  float body = disc(q), reach = length(p + lean * .085);
  float drop = .62 * smoothstep(.13, -.05, reach - 1.) + .34 * smoothstep(.030, -.004, disc(turn(p + lean * .02, uTurn)));
  color = vec4(0, 0, 0, min(drop, .86));

  float solid = clamp(.5 - body / e, 0., 1.);
  if (solid > 0.) {
    float hole = min(window_(q), length(q) - .062), r = length(q);
    vec3 c;
    vec3 pane = cell(q);
    float near = 1. - smoothstep(.2, .9, abs(mod(atan(p.y, p.x) - uGate + TAU * .5, TAU) - TAU * .5) / uStep);
    vec3 lit = vec3(0), seen = vec3(0);
    float cover = clamp(.5 + hole / e, 0., 1.);
    if (cover > 0.) {
      // printed card, laminated, very slightly bowed
      float t = .0022;
      vec2 slope = vec2(card(q + vec2(t, 0)) - card(q - vec2(t, 0)), card(q + vec2(0, t)) - card(q - vec2(0, t))) / (2. * t);
      float cut = smoothstep(-.013, -.001, card(q));
      float fibre = noise(q * 210.) * .5 + noise(q * vec2(90., 330.)) * .3 + noise(q * vec2(330., 90.)) * .3;
      vec2 tilt = slope * cut * 1.25;
      for (int i = 0; i < 3; i++) {
        float line = r - (i == 0 ? .455 : i == 1 ? .205 : .962);
        tilt += normalize(q) * line * -90. * exp(-line * line * 34000.) * .9;
      }
      vec2 dents = vec2(noise(q * 7. + 3.), noise(q * 7. + 19.)) - .5;
      tilt += dents * .07 + (fibre - .5) * .035;
      tilt += normalize(q) * uWobble * sin(atan(q.y, q.x) * 2. + 1.) * .16;
      vec3 n = normalize(vec3(turn(tilt, -uTurn), 1.));

      float stain = noise(q * 3.1 + 8.) * .6 + noise(q * 11.) * .4;
      vec3 paper = mix(vec3(.80, .74, .62), vec3(.70, .60, .44), .55 * smoothstep(.45, .8, stain) + .35 * smoothstep(.86, 1., r));
      paper *= .93 + .12 * fibre;
      float press = ink(q);
      paper = mix(paper, vec3(.075, .060, .075), press * (.80 + .16 * noise(q * 160.)));
      paper = mix(paper, vec3(.88, .85, .77) * (.86 + .22 * noise(vec2(r * 900., 2.))), cut * .75);
      float sun = max(dot(n, KEY), 0.);
      vec2 thrown = g + turn(lean, uGate) * .045;
      float shade = smoothstep(.026, -.014, min(gate(thrown), pawl(thrown)));
      vec3 key = mix(vec3(1.05, .99, .90) * 1.10, vec3(.60, .55, .56) * .50, uDark);
      vec3 sky = mix(vec3(.30, .32, .36), vec3(.085, .080, .090), uDark);
      c = paper * (key * sun * (1. - .72 * shade) + sky);

      // light leaking out round the film
      vec3 leak = film(vec2(clamp(pane.x, WINDOW - uHalf * .8, WINDOW + uHalf * .8), clamp(pane.y, -uHalf * .8, uHalf * .8)), pane.z);
      c += paper * leak * exp(-max(window_(q), 0.) * 34.) * mix(.35, 1.5, near) * mix(.7, 1.3, uDark) * uBright;
      c += paper * vec3(1., .74, .42) * exp(-max(window_(q), 0.) * 13.) * near * .22 * uBright;

      // the laminate: a broad sheen crossed by the grain, sliding as the reel turns
      vec3 h = normalize(KEY + vec3(-p * .35, 1.));
      float sheen = pow(max(dot(n, h), 0.), 42.);
      float streak = pow(max(cos(atan(q.y, q.x) - .5 + dents.x), 0.), 6.) + pow(max(cos(atan(q.y, q.x) + 2.6), 0.), 6.);
      c += (sheen * .24 + streak * .035) * (1. - shade * .8) * (.8 + .4 * fibre) * mix(vec3(1), vec3(.6, .7, 1.), uDark);
      lit = c;
    }
    if (cover < 1.) {
      c = vec3(.006, .005, .005);
      if (r > .2) {
      // film, a little below the card and lit from behind
      float deep = window_(turn(p + lean * .030, uTurn));
      float wall = smoothstep(-.016, .006, deep);
      vec3 through = film(pane.xy, pane.z);
      float flare = mix(.72, 1.85, near) * mix(1., 1.12, uDark) * uBright;
      vec2 mid = (pane.xy - vec2(WINDOW, 0)) / uHalf;
      c = through * flare * (1.06 - .22 * dot(mid, mid)) + vec3(1., .80, .50) * .022 * near;
      c *= 1. - .78 * wall;
      float sweep = mid.x + mid.y * .7 + sin(uTurn + pane.z * uStep) * 1.8;
      c += vec3(.86, .93, 1.) * .16 * smoothstep(.30, .22, abs(sweep)) * (1. - wall);
      c *= 1. - .35 * smoothstep(.80, .90, noise(pane.xy * 120. + pane.z * 9.)) * smoothstep(.6, .8, noise(pane.xy * 17. + pane.z));
}
      seen = c;
    }
    c = mix(seen, lit, cover);

    // rivet
    float ring = max(length(p) - .118, .060 - length(p));
    vec2 thrown = p + lean * .022;
    if (ring > 0. && length(p) > .1) c *= 1. - .55 * smoothstep(.022, -.012, length(thrown) - .118);
    float rung = clamp(.5 - ring / e, 0., 1.);
    if (rung > 0.) {
      vec3 under = c;
      float bow = (length(p) - .089) / .029;
      vec3 n = normalize(vec3(normalize(p) * bow * 1.25, 1.));
      n.xy += (noise(q * vec2(260., 40.)) - .5) * .10;
      n = normalize(n);
      c = vec3(.86, .82, .75) * room(reflect(vec3(0, 0, -1), n)) * (.86 + .2 * noise(q * 90.));
      c *= smoothstep(0., .006, -ring) * .6 + .4;
      c = mix(under, c, rung);
    }
    color = mix(color, vec4(c, 1), solid);
  }

  // gate and catch
  for (int part = 0; part < 2; part++) {
    float d = part == 0 ? gate(g) : pawl(g), on = clamp(.5 - d / e, 0., 1.);
    vec2 thrown = g + turn(lean, uGate) * .018;
    if (part == 1) color.rgb *= 1. - .55 * smoothstep(.016, -.010, pawl(thrown)) * step(gate(g), 0.) * (1. - on);
    if (on <= 0.) continue;
    float t = .0015;
    vec2 slope = part == 0
      ? vec2(gate(g + vec2(t, 0)) - gate(g - vec2(t, 0)), gate(g + vec2(0, t)) - gate(g - vec2(0, t))) / (2. * t)
      : vec2(pawl(g + vec2(t, 0)) - pawl(g - vec2(t, 0)), pawl(g + vec2(0, t)) - pawl(g - vec2(0, t))) / (2. * t);
    float wide = part == 0 ? .011 : .017, k = 1. - clamp(-d / wide, 0., 1.);
    vec2 brush = vec2(noise(g * vec2(30., 620.)), noise(g * vec2(620., 30.))) - .5;
    vec3 n = normalize(vec3(turn(slope * k * 1.3 + brush * .06, -uGate), 1.));
    vec3 r = reflect(normalize(vec3(p * .22, -1.)), n);
    vec3 metal = part == 0 ? vec3(1., .69, .30) : vec3(.90, .89, .87);
    vec3 c = metal * room(r) * (part == 0 ? 1.12 : 1.05);
    if (part == 0) c += metal * .10 * max(dot(n, KEY), 0.);
    if (part == 0) {
      float glow = exp(-abs(box(g - vec2(WINDOW, 0), vec2(uHalf + .030), .040)) * 40.) * smoothstep(uHalf + .06, uHalf, max(abs(g.x - WINDOW), abs(g.y)));
      c += vec3(1., .62, .30) * glow * .30 * uBright;
      c *= 1. - .30 * smoothstep(.55, .85, noise(g * 21.)) * mix(1., .4, k);
    }
    vec2 screw = g - vec2(1.165, part == 0 ? .215 : .10);
    float head = length(screw) - .021;
    if (head < 0.) {
      vec2 s = turn(screw, part == 0 ? .7 : 1.9 + (uPawl - 1.) * 9.);
      vec3 m = normalize(vec3(turn(screw / .021 * smoothstep(-.009, 0., head), -uGate), 1.));
      c = vec3(.90, .87, .80) * room(reflect(vec3(0, 0, -1), m)) * (1. - .85 * smoothstep(.0045, .0025, abs(s.x)));
    } else c *= 1. - .5 * smoothstep(.010, .0, head);
    color = mix(color, vec4(c, 1), on);
  }
  vec3 c = color.rgb;
  c = c / (1. + max(c - .78, 0.) * .75);
  color = vec4(screen(clamp(c, 0., 1.)), color.a);
  color.rgb *= step(.001, color.a);
}`;

const createCanvas = (size: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas.getContext("2d");
};

const drawAround = (
  paint: CanvasRenderingContext2D,
  text: string,
  radius: number,
  middle: number,
  widest: number
) => {
  const letters = [...text];
  const widths = letters.map((letter) => paint.measureText(letter).width);
  const long = widths.reduce((sum, width) => sum + width, 0);
  const squeeze = Math.min(1, (widest * radius) / Math.max(long, 1));
  let angle = middle - (long * squeeze) / radius / 2;
  for (const [slot, letter] of letters.entries()) {
    const width = widths[slot] * squeeze;
    angle += width / radius / 2;
    paint.save();
    paint.rotate(angle + Math.PI / 2);
    paint.translate(0, -radius);
    paint.scale(squeeze, 1);
    paint.fillText(letter, 0, 0);
    paint.restore();
    angle += width / radius / 2;
  }
};

const drawPrint = (
  paint: CanvasRenderingContext2D,
  slides: SlideReelSlide[],
  windows: number,
  label: string,
  font: string
) => {
  const unit = PRINT / 2;
  const step = (Math.PI * 2) / windows;
  paint.translate(unit, unit);
  paint.textAlign = "center";
  paint.textBaseline = "middle";
  paint.lineWidth = 1.6;
  for (const radius of [0.205, 0.455]) {
    paint.beginPath();
    paint.arc(0, 0, unit * (radius + 0.012), 0, Math.PI * 2);
    paint.stroke();
  }
  for (let slot = 0; slot < windows; slot += 1) {
    const at = slot * step;
    const slide = slides[slot % slides.length];
    paint.font = `600 34px ${font}`;
    drawAround(
      paint,
      String((slot % slides.length) + 1),
      unit * 0.41,
      at,
      step
    );
    paint.font = `500 13px ${font}`;
    paint.letterSpacing = "0.5px";
    drawAround(paint, slide.title, unit * 0.494, at, step * 0.86);
    paint.letterSpacing = "0px";
    paint.save();
    paint.rotate(at + step / 2);
    paint.beginPath();
    paint.moveTo(unit * 0.885, 0);
    paint.lineTo(unit * 0.862, -7);
    paint.lineTo(unit * 0.862, 7);
    paint.fill();
    paint.restore();
  }
  if (label) {
    paint.font = `700 29px ${font}`;
    paint.letterSpacing = "2px";
    const text = label.toUpperCase();
    drawAround(paint, text, unit * 0.29, -Math.PI / 2, Math.PI * 0.86);
    drawAround(paint, text, unit * 0.29, Math.PI / 2, Math.PI * 0.86);
  }
};

const isPageDark = (host: Element) => {
  const paint = createCanvas(1);
  let element = host.closest('[data-slot="slide-reel"]')?.parentElement;
  for (; element; element = element.parentElement) {
    if (paint) {
      paint.clearRect(0, 0, 1, 1);
      paint.fillStyle = getComputedStyle(element).backgroundColor;
      paint.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = paint.getImageData(0, 0, 1, 1).data;
      if (a > 127) {
        return r * 0.3 + g * 0.6 + b * 0.1 < 110;
      }
    }
  }
  return false;
};

const loadPicture = async (src: string) => {
  const picture = new Image();
  picture.crossOrigin = "anonymous";
  picture.src = src;
  try {
    await picture.decode();
    return picture;
  } catch {
    return null;
  }
};

const createProgram = (gl: WebGL2RenderingContext) => {
  const program = gl.createProgram();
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
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
};

interface ReelOptions {
  slides: SlideReelSlide[];
  windows: number;
  label: string;
  position: number;
  still: boolean;
  onReady: () => void;
  onLost: () => void;
}

const createReel = (host: HTMLElement, options: ReelOptions) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    antialias: false,
    premultipliedAlpha: true,
  });
  const program = context && createProgram(context);
  if (!(context && program)) {
    return null;
  }
  const gl = context;
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  host.replaceChildren(canvas);
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const at = Object.fromEntries(
    [
      "uPhotos",
      "uPrint",
      "uSize",
      "uTurn",
      "uStep",
      "uGate",
      "uTotal",
      "uHalf",
      "uSmear",
      "uPawl",
      "uBright",
      "uDark",
      "uWobble",
    ].map((name) => [name, gl.getUniformLocation(program, name)])
  );

  const { label, slides, still, windows } = options;
  const step = (Math.PI * 2) / windows;
  const gate = GATE_ANGLE / RADIANS;
  const half = Math.min(0.17, WINDOW_AT * Math.sin(step / 2) - 0.034);
  const photos = gl.createTexture();
  const print = gl.createTexture();
  const setUp = (target: number, unit: number, texture: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, texture);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  setUp(gl.TEXTURE_2D_ARRAY, 0, photos);
  gl.texStorage3D(
    gl.TEXTURE_2D_ARRAY,
    9,
    gl.SRGB8_ALPHA8,
    PHOTO,
    PHOTO,
    slides.length
  );
  setUp(gl.TEXTURE_2D, 1, print);
  gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, PRINT, PRINT);

  let { position } = options;
  let before = position;
  let speed = 0;
  let wobble = 0;
  let wobbleSpeed = 0;
  let catch_ = 1 - NOTCH_DEPTH + 0.018;
  let catchSpeed = 0;
  let glow = 1;
  let dark = isPageDark(host) ? 1 : 0;
  let frame = 0;
  let last = 0;
  let visible = true;
  let ready = false;
  let gone = false;

  /** How far out the rim holds the tip of the catch. */
  const rimAt = (where: number) => {
    const from = Math.abs(where - Math.round(where)) * step;
    const open = clamp((0.036 - from) / 0.022);
    return 1 + 0.012 - (NOTCH_DEPTH - 0.012) * open * open * (3 - 2 * open);
  };

  const draw = () => {
    if (!ready || !canvas.width || gone) {
      return;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1i(at.uPhotos, 0);
    gl.uniform1i(at.uPrint, 1);
    gl.uniform2f(at.uSize, canvas.width, canvas.height);
    gl.uniform1f(at.uTurn, gate - position * step);
    gl.uniform1f(at.uStep, step);
    gl.uniform1f(at.uGate, gate);
    gl.uniform1f(at.uTotal, slides.length);
    gl.uniform1f(at.uHalf, half);
    gl.uniform1f(at.uSmear, clamp(Math.abs(speed) * 0.012, 0, 0.09));
    gl.uniform1f(at.uPawl, catch_);
    gl.uniform1f(at.uBright, glow);
    gl.uniform1f(at.uDark, dark);
    gl.uniform1f(at.uWobble, wobble);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const wake = () => {
    if (!frame && visible && ready && !gone) {
      last = performance.now();
      // oxlint-disable-next-line no-use-before-define
      frame = requestAnimationFrame(tick);
    }
  };

  const tick = (now: number) => {
    const seconds = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    frame = 0;
    const from = before;
    const moved = (position - before) / seconds;
    before = position;
    const steps = Math.max(1, Math.round(seconds * 480));
    const slice = seconds / steps;
    for (let count = 1; count <= steps; count += 1) {
      const where = from + ((position - from) * count) / steps;
      speed += (moved - speed) * (1 - Math.exp(-slice * 26));
      const floor = rimAt(where);
      catchSpeed += (-(catch_ - 0.86) * 5200 - catchSpeed * 24) * slice;
      catch_ += catchSpeed * slice;
      if (catch_ < floor) {
        catch_ = floor;
        catchSpeed = Math.abs(catchSpeed) > 1.4 ? catchSpeed * -0.34 : 0;
      }
      wobbleSpeed +=
        ((clamp(speed * 0.09, -0.8, 0.8) - wobble) * 170 - wobbleSpeed * 7) *
        slice;
      wobble += wobbleSpeed * slice;
    }
    const off = Math.abs(position - Math.round(position));
    const dim = 1 - Math.min(off * 2, 1) * 0.3;
    glow += (dim - glow) * (1 - Math.exp(-seconds * 16));
    draw();
    const resting =
      Math.abs(speed) < 0.004 &&
      Math.abs(wobble) < 0.003 &&
      Math.abs(wobbleSpeed) < 0.02 &&
      Math.abs(catchSpeed) < 0.02 &&
      Math.abs(dim - glow) < 0.002;
    if (!resting) {
      frame = requestAnimationFrame(tick);
    }
  };

  const refresh = () => {
    if (still) {
      before = position;
      catch_ = rimAt(position);
      draw();
    } else {
      wake();
    }
  };

  const resize = () => {
    const share = Math.min(
      devicePixelRatio,
      2,
      MAX_PIXELS / Math.max(host.clientWidth, 1)
    );
    canvas.width = Math.round(host.clientWidth * share);
    canvas.height = Math.round(host.clientHeight * share);
    draw();
  };

  const start = async () => {
    const pictures = await Promise.all(
      slides.map(({ src }) => loadPicture(src))
    );
    await document.fonts.ready;
    if (gone) {
      return;
    }
    gl.activeTexture(gl.TEXTURE0);
    for (const [slot, picture] of pictures.entries()) {
      const paint = createCanvas(PHOTO);
      if (paint && picture) {
        const side = Math.min(picture.naturalWidth, picture.naturalHeight);
        paint.drawImage(
          picture,
          (picture.naturalWidth - side) / 2,
          (picture.naturalHeight - side) / 2,
          side,
          side,
          0,
          0,
          PHOTO,
          PHOTO
        );
        gl.texSubImage3D(
          gl.TEXTURE_2D_ARRAY,
          0,
          0,
          0,
          slot,
          PHOTO,
          PHOTO,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          paint.canvas
        );
      }
    }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    const paint = createCanvas(PRINT);
    if (paint) {
      drawPrint(
        paint,
        slides,
        windows,
        label,
        getComputedStyle(host).fontFamily
      );
      gl.activeTexture(gl.TEXTURE1);
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        paint.canvas
      );
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    catch_ = rimAt(position);
    ready = true;
    resize();
    options.onReady();
  };

  const sight = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    if (visible) {
      wake();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  const sizes = new ResizeObserver(resize);
  const themes = new MutationObserver(() => {
    const next = isPageDark(host) ? 1 : 0;
    if (next !== dark) {
      dark = next;
      draw();
    }
  });
  const lose = () => {
    gone = true;
    cancelAnimationFrame(frame);
    options.onLost();
  };
  sight.observe(host);
  sizes.observe(host);
  for (let el: Element | null = host; el; el = el.parentElement) {
    themes.observe(el, { attributeFilter: ["class", "data-theme", "style"] });
  }
  canvas.addEventListener("webglcontextlost", lose);
  void start();

  return {
    destroy: () => {
      gone = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lose);
      sight.disconnect();
      sizes.disconnect();
      themes.disconnect();
      gl.deleteTexture(photos);
      gl.deleteTexture(print);
      gl.deleteProgram(program);
      canvas.remove();
    },
    move: (next: number) => {
      position = next;
      refresh();
    },
  };
};

type Reel = NonNullable<ReturnType<typeof createReel>>;

type SlideReelProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  slides: SlideReelSlide[];
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Printed round the middle of the reel. */
  label?: string;
};

const SlideReel = ({
  slides,
  index: controlled,
  defaultIndex = 0,
  onIndexChange,
  label = "",
  className,
  "aria-label": ariaLabel = "Slide viewer",
  ...props
}: SlideReelProps) => {
  const still = useReducedMotion() ?? false;
  const total = Math.max(slides.length, 1);
  const copies = Math.ceil(MIN_WINDOWS / total);
  const windows = total * copies;
  const step = 360 / windows;
  const [own, setOwn] = React.useState(defaultIndex);
  const index = wrap(controlled ?? own, total);
  const [first] = React.useState(index);
  const position = useMotionValue(index);
  const reelRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<HTMLDivElement>(null);
  const discRef = React.useRef<Reel | null>(null);
  const [live, setLive] = React.useState(false);
  const beams = React.useRef<(HTMLDivElement | null)[]>([]);
  const goal = React.useRef(index);
  const [forward, setForward] = React.useState(true);
  const drag = React.useRef<{
    id: number;
    angle: number;
    x: number;
    y: number;
    time: number;
    speed: number;
    moved: number;
  } | null>(null);

  const place = React.useCallback(() => {
    const at = position.get();
    discRef.current?.move(at);
    const { current: reel } = reelRef;
    if (reel) {
      reel.style.rotate = `${(-at * step).toFixed(3)}deg`;
    }
    for (const [slot, node] of beams.current.entries()) {
      if (node) {
        const offset = nearestTo(slot, at, total) - at;
        const away = Math.abs(offset);
        node.style.visibility = away < 1 ? "visible" : "hidden";
        node.style.transform = `translate3d(${(offset * GAP * 100).toFixed(3)}%, 0, 0)`;
        node.style.filter = still
          ? "none"
          : `blur(${(Math.min(away, 0.5) * 14).toFixed(2)}px) brightness(${(1 - Math.min(away, 0.5) * 0.5).toFixed(3)})`;
      }
    }
  }, [position, step, still, total]);

  const slidesKey = JSON.stringify(slides);
  useMotionValueEvent(position, "change", place);
  React.useLayoutEffect(place, [place, slidesKey]);

  React.useEffect(() => {
    const { current: scene } = sceneRef;
    const shown = JSON.parse(slidesKey) as SlideReelSlide[];
    if (!(scene && shown.length)) {
      return;
    }
    const reel = createReel(scene, {
      label,
      onLost: () => setLive(false),
      onReady: () => setLive(true),
      position: position.get(),
      slides: shown,
      still,
      windows,
    });
    discRef.current = reel;
    return () => {
      discRef.current = null;
      reel?.destroy();
      setLive(false);
    };
  }, [label, position, slidesKey, still, windows]);

  const settle = React.useCallback(
    (to: number, velocity = 0) => {
      goal.current = to;
      if (still) {
        position.jump(to);
      } else {
        animate(position, to, { ...CLICK, velocity });
      }
    },
    [position, still]
  );

  React.useEffect(() => {
    if (!drag.current && wrap(goal.current, total) !== index) {
      settle(nearestTo(index, goal.current, total));
    }
  }, [index, settle, total]);

  const goTo = (next: number, velocity = 0) => {
    const target = wrap(next, total);
    if (target !== index) {
      setForward(next > position.get());
      setOwn(target);
      onIndexChange?.(target);
    }
    settle(
      controlled === undefined ? next : nearestTo(index, next, total),
      velocity
    );
  };

  const endDrag = (event: React.PointerEvent) => {
    const { current: held } = drag;
    if (held?.id !== event.pointerId) {
      return;
    }
    drag.current = null;
    if (held.moved < 2 && event.type === "pointerup") {
      const slots = Math.round(turnBetween(GATE_ANGLE, held.angle) / step);
      goTo(Math.round(position.get()) + (slots === 0 ? 1 : slots));
      return;
    }
    const speed = event.timeStamp - held.time < 80 ? held.speed : 0;
    goTo(Math.round(position.get() + speed * FLICK_SECONDS), speed);
  };

  const keys: Record<string, number> = {
    ArrowDown: -1,
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: 1,
  };
  const slide = slides[index];

  return (
    <MotionConfig reducedMotion="user" transition={CAPTION}>
      <div
        role="group"
        aria-label={ariaLabel}
        data-slot="slide-reel"
        {...props}
        className={cn(
          "@container relative isolate h-120 w-full overflow-clip bg-[#0d0b0a] text-white",
          className
        )}
      >
        <div data-slot="slide-reel-projection" className="absolute inset-0">
          {slides.map((item, slot) => (
            <div
              key={item.src}
              ref={(node) => {
                beams.current[slot] = node;
              }}
              aria-hidden={slot !== index}
              className="absolute inset-0 overflow-hidden rounded-[inherit]"
              style={{ visibility: slot === first ? "visible" : "hidden" }}
            >
              <img
                src={item.src}
                alt={item.alt}
                draggable={false}
                className="size-full object-cover"
              />
            </div>
          ))}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_45%_40%,rgb(255_236_200/0.12),transparent_45%,rgb(0_0_0/0.55)_100%)]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/65 to-transparent" />
        </div>
        <div
          data-slot="slide-reel-caption"
          className="pointer-events-none absolute bottom-0 left-0 w-[58%] p-5 @xl:p-7"
        >
          <p className="text-sm text-white/70 tabular-nums">
            {index + 1} of {total}
          </p>
          <div className="relative mt-1 grid overflow-clip">
            <AnimatePresence initial={false} mode="popLayout">
              {slide ? (
                <motion.div
                  key={slide.src}
                  initial={{ opacity: 0, x: forward ? 28 : -28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: forward ? -28 : 28 }}
                >
                  <p className="text-xl leading-tight font-medium tracking-tight text-balance @xl:text-3xl">
                    {slide.title}
                  </p>
                  {slide.caption ? (
                    <p className="mt-1.5 text-sm text-pretty text-white/70 @max-md:hidden">
                      {slide.caption}
                    </p>
                  ) : null}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
        <div className="absolute right-[calc(var(--reel)*-0.3)] bottom-[calc(var(--reel)*-0.3)] size-(--reel) [--reel:min(76cqw,23rem)]">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Turn the reel"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={index + 1}
            aria-valuetext={slide?.title}
            data-slot="slide-reel-reel"
            onKeyDown={(event) => {
              const move = keys[event.key];
              if (move) {
                event.preventDefault();
                goTo(goal.current + move);
              }
            }}
            onPointerDown={(event) => {
              if (event.button !== 0) {
                return;
              }
              event.currentTarget.setPointerCapture(event.pointerId);
              position.stop();
              drag.current = {
                angle: angleAt(event),
                id: event.pointerId,
                moved: 0,
                speed: 0,
                time: event.timeStamp,
                x: event.clientX,
                y: event.clientY,
              };
            }}
            onPointerMove={(event) => {
              const { current: held } = drag;
              if (held?.id !== event.pointerId) {
                return;
              }
              const angle = angleAt(event);
              const turned = -turnBetween(held.angle, angle) / step;
              const seconds = Math.max(event.timeStamp - held.time, 1) / 1000;
              held.speed += (turned / seconds - held.speed) * 0.4;
              held.time = event.timeStamp;
              held.angle = angle;
              held.moved = Math.max(
                held.moved,
                Math.hypot(event.clientX - held.x, event.clientY - held.y)
              );
              position.set(position.get() + turned);
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="group/reel absolute inset-0 cursor-grab touch-none rounded-full outline-none select-none active:cursor-grabbing"
          >
            <div
              ref={sceneRef}
              aria-hidden
              data-slot="slide-reel-scene"
              className={cn(
                "pointer-events-none absolute -inset-[13%] transition-opacity duration-300",
                !live && "opacity-0"
              )}
            />
            <span className="group-focus-visible/reel:ring-ring/60 pointer-events-none absolute inset-0 rounded-full group-focus-visible/reel:ring-[4px]" />
            <div
              data-slot="slide-reel-fallback"
              className={cn("contents", live && "hidden")}
            >
              <div
                ref={reelRef}
                aria-hidden
                className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_38%_30%,#fffdf8,#efe8da_70%,#ddd3c0)] shadow-[0_10px_50px_rgb(0_0_0/0.6),inset_0_0_0_1px_rgb(255_255_255/0.7),inset_0_0_18px_rgb(120_90_40/0.25)]"
              >
                {Array.from({ length: windows }, (_, slot) => {
                  const angle = GATE_ANGLE + 90 + slot * step;
                  const item = slides[slot % total];
                  return (
                    <div
                      key={slot}
                      className="absolute inset-0"
                      style={{ rotate: `${angle}deg` }}
                    >
                      <span className="absolute top-[6%] left-1/2 aspect-square w-[19%] -translate-x-1/2 overflow-hidden rounded-[14%] bg-black shadow-[0_1px_0_rgb(255_255_255/0.9),inset_0_0_6px_#000]">
                        {item ? (
                          <img
                            src={item.src}
                            alt=""
                            draggable={false}
                            className="size-full object-cover opacity-90"
                          />
                        ) : null}
                      </span>
                      <span className="absolute top-[29%] left-1/2 -translate-x-1/2 text-[11px] font-medium text-[#8a7a5c] tabular-nums">
                        {(slot % total) + 1}
                      </span>
                      <span
                        className="absolute inset-0"
                        style={{ rotate: `${step / 2}deg` }}
                      >
                        <span className="absolute top-[2%] left-1/2 h-[3%] w-[1.8%] -translate-x-1/2 rounded-full bg-[#2a241b] shadow-[0_1px_0_white]" />
                      </span>
                    </div>
                  );
                })}
                <div className="absolute inset-[37%] rounded-full bg-[#e3d9c6] shadow-[inset_0_1px_4px_rgb(80_60_20/0.4),0_1px_0_white]" />
                <div className="absolute inset-[45%] rounded-full bg-[#191511] shadow-[inset_0_2px_6px_black]" />
              </div>
              <div
                aria-hidden
                data-slot="slide-reel-gate"
                className="pointer-events-none absolute inset-0"
                style={{ rotate: `${GATE_ANGLE + 90}deg` }}
              >
                <span className="absolute top-[4.4%] left-1/2 aspect-square w-[22.4%] -translate-x-1/2 rounded-[16%] shadow-[0_0_0_2.5px_#ff5b3a,0_0_22px_rgb(255_210_150/0.75)]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
};

export { SlideReel };
export type { SlideReelProps, SlideReelSlide };
