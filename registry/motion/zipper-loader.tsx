"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.15, duration: 0.4, type: "spring" } as const;

const METALS = {
  brass: [1, 0.72, 0.3],
  nickel: [0.93, 0.92, 0.9],
  onyx: [0.2, 0.2, 0.23],
} as const;

/** Units above and below the teeth. The canvas is `ABOVE + BELOW` units tall. */
const ABOVE = 118;
const BELOW = 150;
const TALL = ABOVE + BELOW;
const PITCH = 15;
const TAB = 104;
/** Where the slider catches: shown as 99% until the zip is really shut. */
const SNAG = 0.968;
const MAX_PIXELS = 2000;
const RESTING_STRAIN = 0.16;

type Vec3 = readonly [number, number, number];
type Phase = "chase" | "snag" | "done";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0, 1);
}`;

const SHARED = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uSize;     // pixels
uniform float uScale;   // pixels per unit
uniform float uWide;    // units
uniform float uAt;      // slider
uniform float uTilt;
uniform float uSwing;   // pull tab, 0 points right, down is positive
uniform float uSnag;
uniform float uHeat;    // how hard the teeth just behind the slider were pressed together
const float PITCH = ${PITCH}.;
const float TAB = ${TAB}.;
float split(float d) { return 38. * (1. - exp(-d / (88. + 62. * uSnag))); }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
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
/** A rounded shoulder: 0 at the edge of a shape, 1 once it is w inside. */
float shoulder(float d, float w) { float t = 1. - clamp(-d / w, 0., 1.); return sqrt(1. - t * t); }
vec2 onTab(vec2 p) { return turn(p - vec2(uAt, 0) - turn(vec2(12, 0), -uTilt), uSwing); }
float tabLift(float x) { return mix(45., 17., smoothstep(0., TAB, x)); }
float tabShape(vec2 q) {
  float wide = mix(10.5, 16., smoothstep(8., 84., q.x));
  float d = box(vec2(q.x - (TAB - 8.) * .5, q.y * 14. / wide), vec2((TAB + 8.) * .5, 14.), 11.);
  d = max(d, -box(q - vec2(5, 0), vec2(8, 5.4), 5.));
  return max(d, -box(q - vec2(TAB - 19., 0), vec2(8, 5), 5.));
}
`;

/** Red: height. Green: what it is. Blue: its tone. Alpha: height of the pull tab. */
const HEIGHT = `${SHARED}
out vec4 surface;
float gap(float x, float side) {
  float d = max(x - uAt, 0.);
  return split(d) + 2.6 * sin(x * .014 + side * 1.7) * (1. - exp(-d * d / 30000.));
}
/** Cloth can't follow the teeth round a corner, so the outer edge eases into the split. */
float ease(float x) { return split(30. * log(1. + exp(clamp((x - uAt) / 30., -20., 40.)))); }
void put(float h, float what, float tone) { if (h > surface.r) surface.rgb = vec3(h, what, tone); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uScale - vec2(0, ${ABOVE});
  surface = vec4(0, 0, 0, -1);
  float fine = smoothstep(.7, 1.5, uScale);
  float left = 24., right = uWide - 24., first = 62., last = uWide - 58.;

  for (float side = -1.; side < 2.; side += 2.) {
    float g = gap(p.x, side), slope = (gap(p.x + .5, side) - gap(p.x - .5, side));
    float lean = 1. / sqrt(1. + slope * slope);
    float toothV = (side * p.y - g) * lean, toothU = p.x + toothV * slope * lean;
    float bend = ease(p.x + .5) - ease(p.x - .5), flat_ = 1. / sqrt(1. + bend * bend);
    float v = (side * p.y - g) * flat_, u = p.x + v * bend * flat_, d = u - uAt;

    // tape
    float bunch = uSnag * exp(-d * d / 5200.);
    float edge = 66. + .8 * sin(u * .05 + side) - 11. * bunch + ease(p.x) - split(max(p.x - uAt, 0.));
    float tape = max(max(v - edge, 2. - v), max(left - u, u - right));
    if (tape < 0.) {
      float column = floor(v / 11.), zig = mod(column, 2.) * 2. - 1.;
      float thread = abs(sin(3.14159 * (u + zig * v) / 5.));
      float h = 3. + fine * .85 * thread;
      h += 5.5 * exp(-pow((v - 12.) / 6.5, 2.));                        // the cord the teeth bite on
      h += 1.6 * exp(-pow((v - edge + 3.) / 2.6, 2.));                  // selvedge
      float reach = length(vec2(d * .8, v));
      float fan = sin(atan(v, d) * 15. + 3. * noise(vec2(u, v) * .03)) * smoothstep(14., 34., v);
      h += (1. + fan) * (.9 + 5. * uSnag) * exp(-pow(reach / (84. + 46. * uSnag), 2.));
      h += 2.2 * uSnag * sin(d * .085 + v * .06 * side) * smoothstep(16., 40., v) * exp(-abs(d) / 150.);
      h += 1.5 * smoothstep(10., 40., v) * (1. + sin(u * .031 + side * 2.) * sin(u * .013 + v * .05));
      float tone = .5 + .22 * (noise(vec2(u * .5, v * .07)) - .5) + .2 * (noise(vec2(u, v) * .35) - .5) - fine * .14 * (1. - thread);
      float beat = (fract(u / 15.) - .5) * 15.;
      float stitch = box(vec2(beat, v - edge + 16.5), vec2(5.2, 1.7), 1.7);
      if (stitch < 0. && u > left + 6. && u < right - 6.) { h += 2.2 * shoulder(stitch, 1.7); tone = 2. + .2 * thread; }
      else h -= 1.1 * exp(-pow((v - edge + 16.5) / 3.4, 2.)) * smoothstep(4.6, 7., abs(beat));
      put(h * shoulder(tape, 2.5), 1., tone);
    }

    // teeth
    v = toothV;
    u = toothU;
    float place = u / PITCH + (side > 0. ? .5 : 0.), index = floor(place), across = (fract(place) - .5) * PITCH;
    float middle = (index + .5 - (side > 0. ? .5 : 0.)) * PITCH;
    if (middle > first && middle < last) {
      float chance = hash(index + side * 31.);
      float half_ = 3. + .65 * smoothstep(7., 1., v);
      float tooth = box(vec2(across, v - 5.5), vec2(half_, 12.), 2.6);
      if (tooth < 0.) {
        float h = 9. + 8. * shoulder(tooth, 3.2) - 5.5 * smoothstep(8., 17., v);
        h -= 2.4 * exp(-dot(vec2(across, v + 1.4) / vec2(1.9, 2.8), vec2(across, v + 1.4) / vec2(1.9, 2.8)));
        h += 5. * uHeat * exp(-pow((middle - uAt + 52.) / 26., 2.));
        put(h + (chance - .5) * across * .16, 2., chance);
      }
    }
    float stop = box(vec2(u - last - 9., v - 7.), vec2(6., 13.), 3.);
    if (stop < 0.) put(8. + 11. * shoulder(stop, 4.), 3., .5);
  }
  float base = box(p - vec2(first - 6., 0), vec2(7., 19.), 3.5);
  if (base < 0.) put(8. + 12. * shoulder(base, 5.) - 2.5 * exp(-pow(p.y / 2., 2.)), 3., .5);

  // between the two tapes the page is in the shade
  if (surface.g < .5) {
    float g = gap(p.x, p.y < 0. ? -1. : 1.);
    surface.b = smoothstep(g + 4., g, abs(p.y)) * step(left, p.x) * smoothstep(right, right - 110., p.x);
  }

  // slider
  vec2 q = turn(p - vec2(uAt, 0), uTilt);
  float wide = mix(25., 37., smoothstep(-36., 34., q.x));
  float body = box(vec2(q.x - 2., q.y * 36. / wide), vec2(41., 36.), 13.);
  body = max(body, 13. - length((q - vec2(50, 0)) * vec2(1., 1.25)));
  if (body < 0.) {
    float h = 12. + 15. * shoulder(body, 9.) - .004 * q.y * q.y - .0016 * q.x * q.x;
    h -= 1.5 * exp(-pow((body + 11.) / 1.3, 2.));
    put(h, 3., .5);
  }
  float arch = 1. - pow((q.x - 1.) / 25., 2.);
  if (arch > 0. && abs(q.y) < 5.) put(24. + 27. * sqrt(arch) * sqrt(1. - .75 * pow(q.y / 5., 2.)), 3., .5);

  // pull tab
  vec2 t = onTab(p);
  float tab = tabShape(t);
  if (tab < 0.) {
    float h = tabLift(t.x) + 6. * shoulder(tab, 3.4) - .012 * t.y * t.y;
    h -= .9 * exp(-pow((tab + 5.4) / .8, 2.)) * smoothstep(20., 26., t.x);
    h += 1.5 * smoothstep(.1, .8, cos((t.x - 47.) * .9)) * smoothstep(9., 7., abs(t.y)) * smoothstep(17., 15., abs(t.x - 47.));
    if (surface.r < h) surface.a = h;
  }
}`;

const LIGHT = `${SHARED}
out vec4 color;
uniform sampler2D uSurface;
uniform vec3 uFabric, uMetal;
uniform float uDark, uGlint;
const vec3 KEY = normalize(vec3(-.50, -.66, .74));
vec4 look(vec2 p) {
  ivec2 at = ivec2((p.x) * uScale, uSize.y - (p.y + ${ABOVE}.) * uScale);
  return texelFetch(uSurface, clamp(at, ivec2(0), ivec2(uSize) - 1), 0);
}
float high(vec2 p) { return look(p).r; }
vec3 room(vec3 r, vec3 bounce) {
  float up = -r.y;
  vec3 c = vec3(mix(.13, .62, smoothstep(-.8, .8, up)));
  c *= 1. - .68 * smoothstep(.22, .02, abs(up + .20));
  c += .34 * smoothstep(.75, 1., r.z);
  c += bounce * .5 * smoothstep(.1, .8, -up) + vec3(1., .86, .7) * .22 * smoothstep(.45, .8, r.x);
  c += 3.6 * smoothstep(.86, .975, dot(r, KEY));
  c += vec3(.86, .93, 1.) * 1.3 * smoothstep(.13, .04, abs(up - .30 - r.x * .22)) * smoothstep(-.9, .2, r.z);
  return c;
}
vec3 screen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uScale - vec2(0, ${ABOVE});
  vec4 s = look(p);
  bool tab = s.a > 0.;
  float z = tab ? s.a : s.r, what = tab ? 3. : s.g, e = 1. / uScale;

  vec2 n2;
  if (tab) {
    vec4 l = look(p - vec2(e, 0)), r = look(p + vec2(e, 0)), t = look(p - vec2(0, e)), b = look(p + vec2(0, e));
    n2 = vec2((l.a > 0. ? l.a : z - 3. * e) - (r.a > 0. ? r.a : z - 3. * e), (t.a > 0. ? t.a : z - 3. * e) - (b.a > 0. ? b.a : z - 3. * e));
  } else {
    n2 = vec2(high(p - vec2(e, 0)) - high(p + vec2(e, 0)), high(p - vec2(0, e)) - high(p + vec2(0, e)));
  }
  vec3 n = normalize(vec3(n2, 2. * e));

  // shade from everything that stands between here and the lamp
  float grain = hash(gl_FragCoord.xy), shade = 0.;
  vec2 along = KEY.xy / KEY.z;
  for (int i = 0; i < 18; i++) {
    float up = (float(i) + .35 + .65 * grain) * 44. / 18.;
    if (z + up > 52.) break;
    shade = max(shade, smoothstep(0., 1.5 + up * .42, high(p + along * up) - z - up));
  }
  if (!tab) {
    vec2 q = onTab(p + along * (35. - z));
    float lift = max(tabLift(q.x) - z, 0.);
    q = onTab(p + along * lift);
    float soft = 1.5 + lift * .34;
    shade = max(shade, .92 * smoothstep(soft, -soft, tabShape(q) + soft * .25));
  }
  float hidden = 0.;
  for (int i = 0; i < 12; i++) {
    float a = (float(i) + grain) * 2.39996, r = 3. + 23. * (float(i) + .5) / 12.;
    hidden += clamp((high(p + r * vec2(cos(a), sin(a))) - z) / r - .06, 0., 1.);
  }
  float open_ = exp(-hidden / 12. * 2.1);

  if (what < .5) {
    float dim = 1. - (1. - .52 * shade) * mix(1., open_, .8) * (1. - .34 * s.b);
    float ends = smoothstep(0., 16., p.x) * smoothstep(uWide, uWide - 16., p.x) * smoothstep(${BELOW}., ${BELOW - 20}., p.y);
    color = vec4(0, 0, 0, dim * ends * mix(.8, 1., uDark));
    return;
  }

  float facing = max(dot(n, KEY), 0.), lamp = mix(1., .8, uDark);
  float glint = uGlint < 0. ? 0. : exp(-pow((p.x + p.y * .4 - mix(uWide + 90., -90., uGlint)) / 34., 2.));
  if (what > 1.5 && what < 2.5 && p.x < uAt) glint += uHeat * .8 * exp((p.x - uAt + 38.) / 60.);
  vec3 c;
  if (what < 1.5) {
    bool stitch = s.b > 1.5;
    vec3 cloth = max(uFabric, vec3(.011)) * (stitch ? 1. : .55 + .9 * s.b);
    if (stitch) cloth = mix(cloth, vec3(dot(uFabric, vec3(.3, .6, .1)) > .45 ? .12 : .82), .5) * (s.b - 1.05);
    c = cloth * (vec3(1.02, .99, .95) * 1.32 * facing * (1. - .86 * shade) + vec3(.90, .96, 1.05) * .40 * open_);
    float fuzz = pow(1. - n.z, 2.5);
    c += (cloth * .5 + .018) * fuzz * open_ * (1. - .6 * shade);
  } else {
    if (what > 2.5) {
      vec2 q = tab ? onTab(p) : turn(p - vec2(uAt, 0), uTilt);
      n.xy += (noise(q * vec2(.09, 2.6)) - .5) * .055 + (noise(q * 1.3) - .5) * .02;
      n = normalize(n);
    } else {
      n.xy += (s.b - .5) * .10;
      n = normalize(n);
    }
    vec3 eye = normalize(vec3((uWide * .5 - p.x) * .0007, (-20. - p.y) * .0030, 1.));
    vec3 r = reflect(-eye, n);
    float rim = pow(1. - max(dot(n, eye), 0.), 5.);
    c = mix(uMetal, vec3(1), rim * .6) * room(r, uFabric + .08) * mix(1., .34, shade) * mix(.45, 1., open_) * lamp * 1.12;
    c += mix(uMetal, vec3(1), .5) * glint * 1.5;
  }
  c *= mix(1., lamp, what < 1.5 ? 1. : 0.);
  c = c / (1. + max(c - .75, 0.) * .8);
  color = vec4(screen(clamp(c, 0., 1.)), 1);
}`;

const SHRINK = `#version 300 es
precision highp float;
uniform sampler2D uPicture;
uniform vec2 uCanvas;
out vec4 color;
void main() {
  vec2 e = .25 / uCanvas, at = gl_FragCoord.xy / uCanvas;
  color = .25 * (texture(uPicture, at + e) + texture(uPicture, at - e) + texture(uPicture, at + vec2(e.x, -e.y)) + texture(uPicture, at + vec2(-e.x, e.y)));
}`;

const linear = (channel: number) => {
  const x = channel / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};

const readColor = (css: string) => {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const paint = canvas.getContext("2d");
  if (!paint) {
    return { alpha: 1, rgb: [0, 0, 0] as Vec3 };
  }
  paint.fillStyle = css;
  paint.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 255] = paint.getImageData(0, 0, 1, 1).data;
  return { alpha: a / 255, rgb: [linear(r), linear(g), linear(b)] as Vec3 };
};

const isOnDark = (element: Element) => {
  for (let el: Element | null = element; el; el = el.parentElement) {
    const { alpha, rgb } = readColor(getComputedStyle(el).backgroundColor);
    if (alpha > 0.5) {
      return rgb[0] * 0.3 + rgb[1] * 0.6 + rgb[2] * 0.1 < 0.18;
    }
  }
  return false;
};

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

interface ZipperOptions {
  value: number;
  still: boolean;
  metal: Vec3;
  onShown: (percent: number) => void;
  onShut: (shut: boolean) => void;
  onComplete: () => void;
  onLost: () => void;
}

const createZipper = (host: HTMLElement, options: ZipperOptions) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!context?.getExtension("EXT_color_buffer_float")) {
    return null;
  }
  const gl = context;
  const height = createProgram(gl, HEIGHT);
  const light = createProgram(gl, LIGHT);
  const shrink = createProgram(gl, SHRINK);
  if (!(height && light && shrink)) {
    return null;
  }

  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  host.replaceChildren(canvas);

  const target = (format: number, filter: number) => {
    const texture = gl.createTexture();
    const buffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, setting] of [
      [gl.TEXTURE_MIN_FILTER, filter],
      [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const) {
      gl.texParameteri(gl.TEXTURE_2D, key, setting);
    }
    const resize = (width: number, tall: number) => {
      const half = format === gl.RGBA16F;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        format,
        width,
        tall,
        0,
        gl.RGBA,
        half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        null
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0
      );
    };
    return { buffer, resize, texture };
  };
  const surface = target(gl.RGBA16F, gl.NEAREST);
  const picture = target(gl.RGBA8, gl.LINEAR);

  let { value, still, metal } = options;
  let fabric: Vec3 = [0, 0, 0];
  let dark = false;
  let wide = 1000;
  let scale = 1;
  let size = [1, 1] as [number, number];

  let phase: Phase = "chase";
  let clock = 0;
  let told = false;
  let at = 0;
  let speed = 0;
  let snag = 0;
  let heat = 0;
  let grip = 0;
  let nextCatch = 0;
  let tilt = 0;
  let tiltSpeed = 0;
  let swing = 1.25;
  let swingSpeed = 0;
  let shown = -1;
  let frame = 0;
  let before = 0;
  let visible = true;
  let quality = 2;
  let slow = 0;
  let nudge: ReturnType<typeof setTimeout> | undefined;

  const goal = () => (value >= 100 ? SNAG : (clamp(value, 0, 99) / 99) * SNAG);
  const start = 98;
  const travel = () => wide - 104 - start;

  const tell = () => {
    const following = clamp(Math.round((at / SNAG) * 99), 0, 99);
    const next = { chase: following, done: 100, snag: 99 }[phase];
    if (next !== shown) {
      shown = next;
      options.onShown(next);
    }
  };

  const draw = () => {
    const x = start + travel() * at;
    const click =
      ((0.45 * PITCH) / (2 * Math.PI)) * Math.sin((2 * Math.PI * x) / PITCH);
    const pass = (
      { program, at: uniform }: NonNullable<typeof height>,
      buffer: WebGLFramebuffer | null,
      width: number,
      tall: number
    ) => {
      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, width, tall);
      gl.uniform2f(uniform("uSize"), size[0], size[1]);
      gl.uniform1f(uniform("uScale"), scale);
      gl.uniform1f(uniform("uWide"), wide);
      gl.uniform1f(uniform("uAt"), x - click);
      gl.uniform1f(uniform("uTilt"), tilt);
      gl.uniform1f(uniform("uSwing"), swing);
      gl.uniform1f(uniform("uSnag"), snag);
      gl.uniform1f(uniform("uHeat"), heat);
    };
    pass(height, surface.buffer, size[0], size[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    pass(light, picture.buffer, size[0], size[1]);
    gl.bindTexture(gl.TEXTURE_2D, surface.texture);
    gl.uniform3f(light.at("uFabric"), ...fabric);
    gl.uniform3f(light.at("uMetal"), ...metal);
    gl.uniform1f(light.at("uDark"), dark ? 1 : 0);
    gl.uniform1f(
      light.at("uGlint"),
      phase === "done" && !still && clock < 1 ? clock : -1
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    pass(shrink, null, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, picture.texture);
    gl.uniform2f(shrink.at("uCanvas"), canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const finish = () => {
    if (!told) {
      told = true;
      options.onComplete();
    }
  };

  const shut = () => {
    phase = "done";
    clock = 0;
    options.onShut(true);
  };

  /** Everything where it belongs, without the trip. */
  const settle = () => {
    speed = 0;
    snag = 0;
    heat = 0;
    grip = 0;
    tilt = 0;
    tiltSpeed = 0;
    swing = 1.25;
    swingSpeed = 0;
    if (value >= 100) {
      at = 1;
      if (phase !== "done") {
        shut();
      }
      clock = 9;
    } else {
      phase = "chase";
      at = goal();
    }
    tell();
    if (phase === "done") {
      finish();
    }
  };

  /** Following the progress in short pulls. */
  const chase = (dt: number) => {
    const to = goal();
    const left = to - at;
    if (value >= 100 && Math.abs(left) < 0.004 && Math.abs(speed) < 0.05) {
      phase = "snag";
      clock = 0;
    } else if (left > 0.02 && at >= nextCatch) {
      grip = 0.17;
      nextCatch = at + 0.085 + Math.random() * 0.05;
    }
    if (left < 0) {
      nextCatch = 0;
      grip = 0;
    }
    if (grip > 0) {
      // Caught on a tooth: everything pulls tight, then it gives.
      grip -= dt;
      tiltSpeed += Math.sin(clock * 75) * 75 * dt;
      return { damp: 34, stiff: 60, strain: 1, taut: 6, to: at + 0.002 };
    }
    const strain =
      Math.abs(left) > 0.004
        ? 0.3 + Math.min(Math.abs(speed) * 1.5, 0.6)
        : RESTING_STRAIN;
    return left > 0
      ? { damp: 17, stiff: 150, strain, taut: 0, to }
      : { damp: 15, stiff: 60, strain, taut: 0, to };
  };

  /** The last one percent: two tugs, a step back, then all the way. */
  const struggle = (dt: number) => {
    const hold = { damp: 30, stiff: 620 };
    if (clock >= 1.22) {
      if (at >= 1) {
        speed *= -0.22;
        swingSpeed -= 7;
        shut();
      }
      return { ...hold, strain: 0, taut: 6, to: 1.02 };
    }
    if (clock >= 0.95) {
      return { ...hold, strain: 0.1, taut: -1, to: SNAG - 0.022 };
    }
    if ((clock > 0.3 && clock < 0.5) || clock > 0.72) {
      tiltSpeed += Math.sin(clock * 70) * 90 * dt;
      return { ...hold, strain: 1, taut: 5, to: SNAG + 0.009 };
    }
    return { ...hold, strain: 0.55, taut: 5, to: SNAG };
  };

  const rest = () => {
    if (clock > 0.75) {
      finish();
    }
    return { damp: 26, stiff: 420, strain: 0, taut: 0, to: 1 };
  };

  const act = { chase, done: rest, snag: struggle };

  const step = (dt: number) => {
    clock += dt;
    const { to, stiff, damp, taut, strain } = act[phase](dt);

    speed = clamp(speed + (stiff * (to - at) - damp * speed) * dt, -1.4, 1.4);
    at = clamp(at + speed * dt, 0, 1);
    snag += (strain - snag) * (1 - Math.exp(-(strain > snag ? 20 : 8) * dt));
    const pressed = clamp(speed * 2.2, 0, 1);
    heat += (pressed - heat) * (1 - Math.exp(-(pressed > heat ? 30 : 4) * dt));
    tiltSpeed += (-420 * tilt - 22 * tiltSpeed) * dt;
    tilt += tiltSpeed * dt;

    // The tab trails between its own weight and whoever is pulling it.
    const pulled = taut + 0.33 + (speed * travel()) / 190;
    const room = wide - 6 - (start + travel() * at + 12);
    const least = Math.acos(clamp(room / TAB, -1, 1)) + 0.04;
    const hang = Math.max(Math.atan2(1, pulled), least);
    swingSpeed += (95 * (hang - swing) - 6.5 * swingSpeed) * dt;
    swing += swingSpeed * dt;
    if (swing < least) {
      swing = least;
      swingSpeed = Math.abs(swingSpeed) * 0.35;
    }
  };

  const isResting = () =>
    Math.abs(speed) < 0.0004 &&
    Math.abs(swingSpeed) < 0.004 &&
    Math.abs(tiltSpeed) < 0.002 &&
    Math.abs(snag - (phase === "chase" ? RESTING_STRAIN : 0)) < 0.004 &&
    heat < 0.01 &&
    (phase === "done" ? clock > 1.1 : phase === "chase" && value < 100) &&
    Math.abs(at - (phase === "done" ? 1 : goal())) < 0.0006;

  const measure = () => {
    const { clientHeight, clientWidth } = host;
    if (!(clientHeight && clientWidth)) {
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(clientWidth * ratio);
    canvas.height = Math.round(clientHeight * ratio);
    const more = Math.min(MAX_PIXELS / canvas.width, quality);
    size = [Math.round(canvas.width * more), Math.round(canvas.height * more)];
    scale = size[1] / TALL;
    wide = size[0] / scale;
    surface.resize(...size);
    picture.resize(...size);
    draw();
  };

  const loop = (now: number) => {
    frame = 0;
    const passed = Math.min((now - before) / 1000, 0.05);
    slow = clamp(slow + (now - before > 26 ? 1 : -1), 0, 24);
    before = now;
    const steps = Math.max(1, Math.ceil(passed * 240));
    for (let i = 0; i < steps; i += 1) {
      step(passed / steps);
    }
    tell();
    if (visible && slow === 24 && quality > 0.75) {
      slow = 0;
      quality *= 0.7;
      measure();
    } else if (visible) {
      draw();
    }
    if (isResting()) {
      if (phase === "chase" && at > 0.01) {
        // Stuck for a while: a small, impatient tug.
        nudge = setTimeout(() => {
          swingSpeed -= 5;
          tiltSpeed += 0.8;
          before = performance.now();
          frame = requestAnimationFrame(loop);
        }, 3200);
      }
      return;
    }
    frame = requestAnimationFrame(loop);
  };

  const wake = () => {
    clearTimeout(nudge);
    if (still || document.hidden) {
      settle();
      draw();
      return;
    }
    if (!frame) {
      before = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };

  const recolor = () => {
    fabric = readColor(getComputedStyle(host).color).rgb;
    dark = isOnDark(host);
  };

  recolor();
  at = goal();
  if (still) {
    settle();
  }
  tell();
  measure();

  const resizes = new ResizeObserver(measure);
  resizes.observe(host);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    if (visible) {
      draw();
    }
  });
  sight.observe(host);
  const themes = new MutationObserver(() => {
    recolor();
    draw();
  });
  themes.observe(document.documentElement, {
    attributeFilter: ["class", "data-theme", "style"],
  });
  // Colours may fade in over a transition, so look again once they are there.
  const repaint = () => {
    recolor();
    draw();
  };
  host.addEventListener("transitionend", repaint);
  const onHide = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      wake();
    }
  };
  document.addEventListener("visibilitychange", onHide);
  const onLost = (event: Event) => {
    event.preventDefault();
    options.onLost();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  if (!still) {
    wake();
  }

  return {
    destroy: () => {
      cancelAnimationFrame(frame);
      clearTimeout(nudge);
      resizes.disconnect();
      sight.disconnect();
      themes.disconnect();
      host.removeEventListener("transitionend", repaint);
      document.removeEventListener("visibilitychange", onHide);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
    setLook: (next: Vec3) => {
      metal = next;
      recolor();
      draw();
    },
    setStill: (next: boolean) => {
      still = next;
      wake();
    },
    setValue: (next: number) => {
      if (next === value) {
        return;
      }
      value = next;
      if (value < 100) {
        told = false;
        if (phase !== "chase") {
          phase = "chase";
          options.onShut(false);
        }
      }
      wake();
    },
  };
};

type ZipperLoaderProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Progress, 0 to 100. Lower it and the zip opens again. */
  value: number;
  /** Says what is loading, on screen and to screen readers. */
  label?: string;
  /** Replaces the label once the zip is shut. */
  completeLabel?: string;
  /** Show the label and the percentage under the zip. */
  showLabel?: boolean;
  /** Any CSS colour for the tape. */
  color?: string;
  metal?: keyof typeof METALS;
  /** Runs once the zip is shut, about two seconds after 100. */
  onComplete?: () => void;
};

const ZipperLoader = ({
  value,
  label = "Loading",
  completeLabel = "Done",
  showLabel = true,
  color = "var(--primary)",
  metal = "brass",
  onComplete,
  className,
  ...props
}: ZipperLoaderProps) => {
  const reduced = useReducedMotion() ?? false;
  const host = React.useRef<HTMLDivElement>(null);
  const percent = React.useRef<HTMLSpanElement>(null);
  const zipper = React.useRef<ReturnType<typeof createZipper>>(null);
  const [plain, setPlain] = React.useState(false);
  const [shut, setShut] = React.useState(false);
  const progress = clamp(Number.isFinite(value) ? value : 0, 0, 100);

  const complete = plain ? progress >= 100 : shut;

  const latest = React.useRef({ metal, onComplete, progress, reduced });
  React.useEffect(() => {
    latest.current = { metal, onComplete, progress, reduced };
  });

  React.useEffect(() => {
    if (plain || !host.current) {
      return;
    }
    const { current } = latest;
    const made = createZipper(host.current, {
      metal: METALS[current.metal],
      onComplete: () => latest.current.onComplete?.(),
      onLost: () => setPlain(true),
      onShown: (next) => {
        if (percent.current) {
          percent.current.textContent = `${next}%`;
        }
      },
      onShut: setShut,
      still: current.reduced,
      value: current.progress,
    });
    if (!made) {
      setPlain(true);
      return;
    }
    zipper.current = made;
    return () => {
      zipper.current = null;
      made.destroy();
    };
  }, [plain]);

  React.useEffect(() => zipper.current?.setValue(progress), [progress]);
  React.useEffect(() => zipper.current?.setStill(reduced), [reduced]);
  React.useEffect(() => zipper.current?.setLook(METALS[metal]), [color, metal]);

  React.useEffect(() => {
    if (!plain) {
      return;
    }
    if (percent.current) {
      percent.current.textContent = `${Math.round(progress)}%`;
    }
    if (progress >= 100) {
      latest.current.onComplete?.();
    }
  }, [plain, progress]);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        data-slot="zipper-loader"
        data-state={complete ? "complete" : "loading"}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        className={cn("@container w-full", className)}
        {...props}
      >
        <div
          ref={host}
          data-slot="zipper-loader-track"
          aria-hidden="true"
          className={cn(
            "relative h-[clamp(112px,26cqi,168px)] w-full",
            plain && "flex h-10 items-center"
          )}
          style={{ color }}
        >
          {plain && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-current transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
        {showLabel && (
          <div
            data-slot="zipper-loader-label"
            aria-hidden="true"
            className="flex items-center justify-between gap-4 px-[2.5%] text-sm font-medium"
          >
            <span className="relative min-w-0 truncate">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={complete ? "done" : "loading"}
                  className="inline-block max-w-full truncate align-bottom"
                  initial={{ filter: "blur(4px)", opacity: 0, y: 8 }}
                  animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
                  exit={{ filter: "blur(4px)", opacity: 0, y: -8 }}
                >
                  {complete ? completeLabel : label}
                </motion.span>
              </AnimatePresence>
            </span>
            <span
              ref={percent}
              className="shrink-0 text-muted-foreground tabular-nums"
            />
          </div>
        )}
      </div>
    </MotionConfig>
  );
};

export { ZipperLoader };
export type { ZipperLoaderProps };
