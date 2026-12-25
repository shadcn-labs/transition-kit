"use client";

import { useReducedMotion } from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

const VERTEX = `#version 300 es
in vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

export const createProgram = (gl: WebGL2RenderingContext, fragment: string) => {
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
uniform float murk;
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
  vec4 left = texture(text, at - split);
  vec4 middle = texture(text, at);
  vec4 right = texture(text, at + split);
  vec3 sunk = vec3(left.r, middle.g, right.b);
  vec3 cover = vec3(left.a, middle.a, right.a) * (1.0 - murk);
  float photo = 1.0 - smoothstep(0.93, 1.0, min(sunk.r, min(sunk.g, sunk.b)));
  sunk = mix(sunk, sunk * vec3(0.45, 0.86, 0.95) + vec3(0.0, 0.05, 0.08), photo * under * 0.8);
  sunk += light * photo * 0.16;
  water = water * (1.0 - cover) + sunk * (1.0 - murk);
  float lace = froth(p * 0.045 + vec2(time * 0.12, -time * 0.1)); float web = 1.0 - abs(froth(p * 0.03 - time * 0.07 + 5.0) - 0.47) * 9.0;
  float crest = 1.0 - smoothstep(1.5, 5.0 + lace * 9.0, depth);
  float near = 1.0 - smoothstep(0.0, 92.0, beach);
  float foam = smoothstep(0.1, 0.9, web) * near * 0.85;
  foam = max(foam, smoothstep(0.58, 0.76, lace + near * near * 0.3) * smoothstep(0.0, 0.35, near));
  foam = max(foam, 1.0 - smoothstep(3.0, 12.0, beach + lace * 6.0));
  water = mix(water, vec3(1.0), max(crest * 0.9, foam * 0.92));
  color = vec4(water, 1.0) * inside;
}`;

const drawText = (
  context: CanvasRenderingContext2D,
  source: Element,
  host: DOMRect
) => {
  const style = getComputedStyle(source);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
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
};

const drawPhoto = (
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  host: DOMRect
) => {
  if (!image.naturalWidth) {
    return;
  }
  const box = image.getBoundingClientRect();
  const scale = Math.max(
    box.width / image.naturalWidth,
    box.height / image.naturalHeight
  );
  const width = box.width / scale;
  const height = box.height / scale;
  context.drawImage(
    image,
    (image.naturalWidth - width) / 2,
    (image.naturalHeight - height) / 2,
    width,
    height,
    box.left - host.left,
    box.top - host.top,
    box.width,
    box.height
  );
};

/** Paints everything marked `data-wet` as it sits on the page, so the water can bend it. */
const drawScene = (host: HTMLElement, box: DOMRect, ratio: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(Math.round(box.width * ratio), 1);
  canvas.height = Math.max(Math.round(box.height * ratio), 1);
  const context = canvas.getContext("2d");
  if (!context) {
    return canvas;
  }
  context.scale(ratio, ratio);
  context.fillStyle = "white";
  for (const element of host.querySelectorAll("[data-wet]")) {
    if (element instanceof HTMLImageElement) {
      drawPhoto(context, element, box);
    } else {
      drawText(context, element, box);
    }
  }
  return canvas;
};

/**
 * A sea across the bottom of its parent. It rises with `rise`, ripples under
 * the pointer and bends the text and photos marked `data-wet` in its parent.
 */
export const Tide = ({
  scene,
  level,
  rise,
  shore = false,
}: {
  /** Change it when what is under water changes, to paint it again. */
  scene?: React.Key;
  /** Resting waterline, from 0 (top of the parent) to 1 (bottom). Above 1 it rests out of sight. */
  level: number;
  /** 0 keeps the waterline at rest, 1 lifts it to the top and below 0 it drops. */
  rise?: MotionValue<number>;
  /** End in a beach instead of running to the bottom edge. */
  shore?: boolean;
}) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const paint = React.useRef<() => void>(null);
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
      murk: uniform("murk"),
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

    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const draw = (now: number) => {
      start ||= now;
      const time = reduced ? 4 : (now - start) / 1000;
      const lifted = Math.min(Math.max(rise?.get() ?? 0, -0.5), 1);
      const arrive = 1 - (1 - Math.min(time / 1.6, 1)) ** 3;
      const surge =
        level > 1 ? 0 : Math.sin(Math.min(time / 3.4, 1) * Math.PI) * 0.16;
      const rest = 1.1 + (level - 1.1) * arrive - surge * arrive;
      const line = rest + (-0.08 - rest) * lifted;
      gl.uniform1f(uniforms.time, time);
      gl.uniform1f(uniforms.level, (reduced ? level : line) * box.height);
      gl.uniform1f(uniforms.murk, Math.min(Math.max(lifted * 4 - 3, 0), 1));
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
      const upload = (source: TexImageSource) =>
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          source
        );
      try {
        upload(drawScene(host, box, ratio));
      } catch {
        // A photo from another origin without CORS headers can't be read.
        upload(new ImageData(1, 1));
      }
      if (reduced) {
        draw(0);
      }
    };

    paint.current = resize;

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
      paint.current = null;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      host.removeEventListener("pointermove", onMove);
    };
  }, [level, reduced, rise, shore]);

  React.useEffect(() => {
    const repaint = () => paint.current?.();
    const photos = [
      ...(ref.current?.parentElement?.querySelectorAll("img[data-wet]") ?? []),
    ];
    for (const photo of photos) {
      photo.addEventListener("load", repaint);
    }
    repaint();
    return () => {
      for (const photo of photos) {
        photo.removeEventListener("load", repaint);
      }
    };
  }, [scene]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
};
