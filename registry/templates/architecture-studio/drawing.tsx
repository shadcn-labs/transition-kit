"use client";

import { useReducedMotion } from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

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

const SKETCH = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec2 image;
uniform vec2 focus;
uniform float ratio;
uniform float drawn;
uniform float built;
uniform vec3 lens;
uniform sampler2D photo;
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
float tone(vec2 uv, float lod) {
  return dot(textureLod(photo, uv, lod).rgb, vec3(0.3, 0.59, 0.11));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  float cover = max(size.x / image.x, size.y / image.y);
  vec2 shown = image * cover;
  vec2 uv = (p + (shown - size) * focus) / shown;
  float lod = max(log2(1.4 / cover), 0.0);
  vec2 wobble = 0.9 * vec2(noise(p * 0.03) - 0.5, noise(p.yx * 0.03 + 4.0) - 0.5);
  vec2 at = uv + wobble / shown;
  vec2 e = 1.15 / shown;
  float a = tone(at + vec2(-e.x, -e.y), lod), b = tone(at + vec2(0.0, -e.y), lod), c = tone(at + vec2(e.x, -e.y), lod);
  float d = tone(at + vec2(-e.x, 0.0), lod), f = tone(at + vec2(e.x, 0.0), lod);
  float g = tone(at + vec2(-e.x, e.y), lod), h = tone(at + vec2(0.0, e.y), lod), i = tone(at + e, lod);
  float edge = length(vec2(c + 2.0 * f + i - a - 2.0 * d - g, g + 2.0 * h + i - a - 2.0 * b - c));
  float busy = abs(tone(at, lod + 1.0) - tone(at, lod + 3.0)); float line = smoothstep(0.2, 1.05, edge) * (1.0 - 0.45 * smoothstep(0.05, 0.2, busy));
  float shade = tone(at, lod + 3.5);
  float hatch = smoothstep(0.62, 0.95, abs(fract((p.x + p.y) / 7.0) - 0.5) * 2.0);
  float cross = smoothstep(0.62, 0.95, abs(fract((p.x - p.y) / 7.0) - 0.5) * 2.0);
  float ink = max(line * 0.95, max(
    hatch * smoothstep(0.42, 0.2, shade) * 0.42,
    cross * smoothstep(0.2, 0.08, shade) * 0.36
  ));
  float grain = noise(p * 0.012) * 0.6 + noise(p * 0.05) * 0.4;
  float pen = p.x / size.x * 0.7 + grain * 0.3;
  ink *= smoothstep(pen - 0.02, pen + 0.1, drawn * 1.15);
  vec3 paper = vec3(0.914, 0.922, 0.902) - 0.018 * noise(p * 0.8);
  vec3 sketch = mix(paper, vec3(0.078, 0.125, 0.098), ink);
  float height = (1.0 - p.y / size.y) * 0.78 + grain * 0.22;
  float front = built * 1.12 - 0.06 - height;
  float standing = smoothstep(0.0, 0.05, front);
  float far = length(p - lens.xy) - lens.z;
  float glass = (1.0 - smoothstep(-1.0, 1.0, far)) * step(1.0, lens.z);
  float rim = (1.0 - smoothstep(0.6, 1.8, abs(far))) * step(1.0, lens.z);
  float alpha = max(1.0 - standing, glass);
  sketch = mix(sketch, vec3(1.0), rim);
  alpha = max(alpha, rim);
  color = vec4(sketch, 1.0) * alpha;
}`;

const LENS = 116;

/**
 * A photo that starts as an ink drawing and is built up from the ground. The
 * plain `<img>` stays underneath; the canvas only covers what isn't built yet.
 */
export const Drawing = ({
  src,
  alt,
  drawn,
  built,
  focus = [0.5, 0.5],
  onReady,
  className,
  ...props
}: Omit<React.ComponentProps<"img">, "ref"> & {
  drawn: MotionValue<number>;
  built: MotionValue<number>;
  /** Matches the image's `object-position`, from 0 to 1. */
  focus?: [number, number];
  onReady?: () => void;
}) => {
  const image = React.useRef<HTMLImageElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const [covered, setCovered] = React.useState(true);
  const reduced = useReducedMotion();
  const [focusX, focusY] = focus;

  React.useEffect(() => {
    const photo = image.current;
    const surface = canvas.current;
    if (!photo || !surface) {
      return;
    }
    let live = true;
    let frame = 0;
    let stop: (() => void) | undefined;

    const reveal = () => {
      setCovered(false);
      onReady?.();
    };

    const setup = async () => {
      try {
        await photo.decode();
      } catch {
        if (live) {
          reveal();
        }
        return;
      }
      const gl = reduced ? null : surface.getContext("webgl2");
      const program = gl && createProgram(gl, SKETCH);
      if (!live || !gl || !program) {
        if (live) {
          reveal();
        }
        return;
      }
      const uniform = (name: string) => gl.getUniformLocation(program, name);
      const uniforms = {
        built: uniform("built"),
        drawn: uniform("drawn"),
        lens: uniform("lens"),
      };
      const ratio = Math.min(devicePixelRatio, 1.75);
      const lens = { radius: 0, target: 0, x: 0, y: 0 };

      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      try {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          photo
        );
      } catch {
        // A photo from another origin without CORS headers can't be read.
        reveal();
        return;
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR
      );
      gl.uniform2f(uniform("image"), photo.naturalWidth, photo.naturalHeight);
      gl.uniform2f(uniform("focus"), focusX, focusY);
      gl.uniform1f(uniform("ratio"), ratio);

      const paint = () => {
        lens.radius += (lens.target - lens.radius) * 0.14;
        gl.uniform1f(uniforms.drawn, drawn.get());
        gl.uniform1f(uniforms.built, built.get());
        gl.uniform3f(uniforms.lens, lens.x, lens.y, lens.radius);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const loop = () => {
        paint();
        frame = requestAnimationFrame(loop);
      };
      const sizes = new ResizeObserver(() => {
        surface.width = Math.round(surface.offsetWidth * ratio);
        surface.height = Math.round(surface.offsetHeight * ratio);
        gl.viewport(0, 0, surface.width, surface.height);
        gl.uniform2f(
          uniform("size"),
          surface.offsetWidth,
          surface.offsetHeight
        );
        paint();
      });
      const views = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting) {
          frame = requestAnimationFrame(loop);
        }
      });
      const onMove = (event: PointerEvent) => {
        const box = surface.getBoundingClientRect();
        const x = event.clientX - box.left;
        const y = event.clientY - box.top;
        const over =
          event.pointerType === "mouse" &&
          x >= 0 &&
          y >= 0 &&
          x <= box.width &&
          y <= box.height;
        lens.target = over ? Math.min(LENS, box.width * 0.2) : 0;
        if (over) {
          lens.x = (x * surface.offsetWidth) / box.width;
          lens.y = (y * surface.offsetHeight) / box.height;
        }
      };
      const onLeave = () => {
        lens.target = 0;
      };
      sizes.observe(surface);
      views.observe(surface);
      window.addEventListener("pointermove", onMove);
      document.documentElement.addEventListener("pointerleave", onLeave);
      stop = () => {
        sizes.disconnect();
        views.disconnect();
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      };
      reveal();
    };
    setup();
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      stop?.();
    };
  }, [built, drawn, focusX, focusY, onReady, reduced, src]);

  return (
    <>
      <img
        {...props}
        ref={image}
        src={src}
        alt={alt}
        crossOrigin="anonymous"
        className={cn("size-full object-cover", className)}
      />
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full"
      />
      <span
        aria-hidden
        className={cn(
          "bg-background pointer-events-none absolute inset-0 transition-opacity duration-300 motion-reduce:hidden",
          !covered && "opacity-0"
        )}
      />
    </>
  );
};
