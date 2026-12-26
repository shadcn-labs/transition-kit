"use client";

import {
  animate,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

/** Black dots sized by the shade behind them; colour spreads dot by dot. */
const FRAGMENT = `
precision highp float;
uniform sampler2D photo;
uniform vec2 size;
uniform vec2 cover;
uniform vec2 from;
uniform float cell;
uniform float spread;
uniform float lift;
vec2 toPhoto(vec2 p) { return (p / size - 0.5) * cover + 0.5; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  mat2 turn = mat2(0.7071, -0.7071, 0.7071, 0.7071);
  vec2 grid = turn * p / cell;
  vec2 middle = (floor(grid) + 0.5) * turn * cell;
  float light = dot(texture2D(photo, toPhoto(middle)).rgb, vec3(0.3, 0.59, 0.11));
  light = pow(clamp((light - 0.03) * 1.06, 0.0, 1.0), lift);
  float radius = sqrt(1.0 - light) * 0.76;
  float away = length(fract(grid) - 0.5);
  float soft = 0.9 / cell;
  float ink = smoothstep(radius + soft, radius - soft, away);
  vec3 print = mix(vec3(0.898, 0.882, 0.835), vec3(0.098, 0.094, 0.086), ink);
  float near = (spread * 1.25 - distance(middle, from)) / (spread * 0.25 + 1.0);
  float shown = smoothstep(near * 0.9 + soft, near * 0.9 - soft, away) * step(0.001, near);
  gl_FragColor = vec4(mix(print, texture2D(photo, toPhoto(p)).rgb, shown), 1.0);
}`;

interface Press {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  at: (name: string) => WebGLUniformLocation | null;
}

let shared: Press | null | undefined;

/** Every photo is printed by one WebGL context, so a page can hold many. */
const getPress = (): Press | null => {
  if (shared !== undefined && !shared?.gl.isContextLost()) {
    return shared;
  }
  shared = null;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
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
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "a");
  gl.vertexAttribPointer(
    gl.getAttribLocation(program, "a"),
    2,
    gl.FLOAT,
    false,
    0,
    0
  );
  shared = { at: (name) => gl.getUniformLocation(program, name), canvas, gl };
  return shared;
};

/** How much to brighten a photo so dark ones don't print as a block of ink. */
const liftOf = (image: HTMLImageElement) => {
  const size = 24;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) {
    return 1;
  }
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  let total = 0;
  for (let index = 0; index < data.length; index += 4) {
    total +=
      data[index] * 0.3 + data[index + 1] * 0.59 + data[index + 2] * 0.11;
  }
  const mean = Math.min(Math.max(total / (size * size * 255), 0.02), 0.98);
  return Math.min(Math.max(Math.log(0.56) / Math.log(mean), 0.4), 1.5);
};

const loadTexture = ({ gl }: Press, image: HTMLImageElement) => {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
  ]) {
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  }
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    return texture;
  } catch {
    return null;
  }
};

/**
 * A photo printed in newspaper dots. Colour spreads from the pointer, or when
 * the photo reaches the middle of a touch screen. Without WebGL it's the photo
 * in black and white.
 */
export const Halftone = ({
  alt,
  className,
  dot = 3.6,
  hover = "self",
  src,
}: {
  alt: string;
  className?: string;
  /** Distance between dots, in pixels. */
  dot?: number;
  /** Which element has to be pointed at to bring the colour out. */
  hover?: "parent" | "self";
  src: string;
}) => {
  const frame = React.useRef<HTMLSpanElement>(null);
  const photo = React.useRef<HTMLImageElement>(null);
  const paper = React.useRef<HTMLCanvasElement>(null);
  const from = React.useRef({ x: 0.5, y: 0.5 });
  const colour = useMotionValue(0);
  const reduced = useReducedMotion();
  const visible = useInView(frame, { margin: "200px" });
  const central = useInView(frame, { margin: "-42% 0px -42% 0px" });
  const [printed, setPrinted] = React.useState(false);

  React.useEffect(() => {
    const image = photo.current;
    const canvas = paper.current;
    if (!visible || !image || !canvas) {
      return;
    }
    const press = getPress();
    const context = canvas.getContext("2d");
    if (!press || !context) {
      return;
    }
    let texture: WebGLTexture | null = null;
    let lift = 1;
    const { gl } = press;
    const print = () => {
      if (!texture) {
        return;
      }
      const ratio = Math.min(window.devicePixelRatio, 2);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height) {
        return;
      }
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (press.canvas.width < width || press.canvas.height < height) {
        press.canvas.width = Math.max(press.canvas.width, width);
        press.canvas.height = Math.max(press.canvas.height, height);
      }
      const shape = width / height / (image.naturalWidth / image.naturalHeight);
      const start = { x: from.current.x * width, y: from.current.y * height };
      const far = Math.hypot(
        Math.max(start.x, width - start.x),
        Math.max(start.y, height - start.y)
      );
      gl.viewport(0, 0, width, height);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform2f(press.at("size"), width, height);
      gl.uniform2f(
        press.at("cover"),
        Math.min(shape, 1),
        Math.min(1 / shape, 1)
      );
      gl.uniform2f(press.at("from"), start.x, start.y);
      gl.uniform1f(press.at("lift"), lift);
      gl.uniform1f(press.at("cell"), dot * ratio);
      gl.uniform1f(press.at("spread"), colour.get() * far * 1.5);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      context.drawImage(
        press.canvas,
        0,
        press.canvas.height - height,
        width,
        height,
        0,
        0,
        width,
        height
      );
    };
    const start = () => {
      texture = loadTexture(press, image);
      lift = texture ? liftOf(image) : 1;
      print();
      setPrinted(Boolean(texture));
    };
    if (image.complete && image.naturalWidth) {
      start();
    } else {
      image.addEventListener("load", start, { once: true });
    }
    const stop = colour.on("change", print);
    const observer = new ResizeObserver(print);
    observer.observe(canvas);
    return () => {
      stop();
      observer.disconnect();
      image.removeEventListener("load", start);
      gl.deleteTexture(texture);
    };
  }, [colour, dot, src, visible]);

  const bloom = React.useCallback(
    (to: number) =>
      animate(colour, to, {
        duration: reduced ? 0 : 0.9,
        ease: [0.3, 0, 0.2, 1],
      }),
    [colour, reduced]
  );

  React.useEffect(() => {
    if (window.matchMedia("(hover: none)").matches) {
      from.current = { x: 0.5, y: 0.5 };
      bloom(central ? 1 : 0);
    }
  }, [bloom, central]);

  React.useEffect(() => {
    const node = frame.current;
    const target = hover === "parent" ? node?.parentElement : node;
    if (!node || !target) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        return;
      }
      const box = node.getBoundingClientRect();
      from.current = {
        x: (event.clientX - box.left) / box.width,
        y: (event.clientY - box.top) / box.height,
      };
      bloom(event.type === "pointerenter" ? 1 : 0);
    };
    target.addEventListener("pointerenter", onPointer);
    target.addEventListener("pointerleave", onPointer);
    return () => {
      target.removeEventListener("pointerenter", onPointer);
      target.removeEventListener("pointerleave", onPointer);
    };
  }, [bloom, hover]);

  return (
    <span
      ref={frame}
      className={cn("relative block overflow-hidden", className)}
    >
      <img
        ref={photo}
        src={src}
        alt={alt}
        crossOrigin="anonymous"
        className="absolute inset-0 size-full object-cover contrast-125 grayscale"
      />
      <canvas
        ref={paper}
        aria-hidden
        className={cn(
          "absolute inset-0 size-full",
          printed ? "opacity-100" : "opacity-0"
        )}
      />
    </span>
  );
};
