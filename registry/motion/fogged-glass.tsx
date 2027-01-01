"use client";

import { MotionConfig, useReducedMotion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const PHOTO_SIZE = 1024;
const WATER_SCALE = 0.75;
const MAX_WATER = 900;
const FADE_EVERY = 0.12;
const WRITE_SECONDS = 1.8;
const MAX_RUNNERS = 16;
const BEADS_PER_PIXEL = 1 / 520;

const VERTEX = `#version 300 es
in vec2 a_spot;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_spot.x * 0.5 + 0.5, 0.5 - a_spot.y * 0.5);
  gl_Position = vec4(a_spot, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 color;
uniform sampler2D u_photo;
uniform sampler2D u_wipe;
uniform sampler2D u_water;
uniform vec2 u_size;
uniform float u_ratio;
uniform float u_fog;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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
vec2 cover(vec2 uv) {
  float box = u_size.x / u_size.y;
  vec2 fit = box > u_ratio ? vec2(1.0, u_ratio / box) : vec2(box / u_ratio, 1.0);
  return (uv - 0.5) * fit + 0.5;
}
vec3 soft(vec2 uv) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 14; i++) {
    float a = float(i) * 2.39996;
    float r = sqrt(float(i) + 0.5) * 0.0125;
    sum += textureLod(u_photo, cover(uv) + vec2(cos(a), sin(a)) * r, 4.0).rgb;
  }
  return sum / 14.0;
}
void main() {
  vec2 px = 1.6 / u_size;
  vec2 spot = v_uv * u_size;
  float grain = noise(spot * 0.09) * 0.6 + noise(spot * 0.31) * 0.4;
  float wiped = texture(u_wipe, v_uv).a;
  float clear = smoothstep(0.16, 0.62, wiped + (grain - 0.5) * 0.16);

  float h = texture(u_water, v_uv).a;
  vec2 slope = vec2(
    texture(u_water, v_uv + vec2(px.x, 0.0)).a - texture(u_water, v_uv - vec2(px.x, 0.0)).a,
    texture(u_water, v_uv + vec2(0.0, px.y)).a - texture(u_water, v_uv - vec2(0.0, px.y)).a
  );
  float steep = length(slope);
  slope *= min(1.0, 0.42 / max(steep, 0.001));
  float drop = smoothstep(0.2, 0.5, h);

  vec3 sharp = texture(u_photo, cover(v_uv)).rgb;
  vec3 mist = soft(v_uv);
  float light = dot(mist, vec3(0.3, 0.59, 0.11));
  vec3 fog = mix(mist, vec3(0.8, 0.85, 0.88) * (0.45 + light * 0.75), 0.42 * u_fog);
  fog += (grain - 0.5) * 0.035;
  float ridge = clear * (1.0 - clear) * 4.0;
  vec3 pane = mix(fog, sharp, clear) + ridge * 0.045;

  vec3 lens = textureLod(u_photo, cover(clamp(v_uv + slope * 0.3, 0.0, 1.0)), 1.0).rgb;
  float glint = smoothstep(0.16, 0.42, dot(slope, vec2(0.6, 0.8)));
  float rim = smoothstep(0.05, 0.42, dot(-slope, vec2(0.4, 0.9)));
  lens = mix(lens, mist, 0.35) * (1.06 - rim * 0.28) + glint * 0.2;
  color = vec4(mix(pane, lens, drop * 0.85), 1.0);
}`;

const UNITS = { photo: 0, water: 2, wipe: 1 } as const;

interface Runner {
  x: number;
  y: number;
  radius: number;
  speed: number;
  pause: number;
  left: number;
}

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

const createLayer = () => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  return context ? { canvas, context } : null;
};

const createBead = () => {
  const layer = createLayer();
  if (!layer) {
    return null;
  }
  const { canvas, context } = layer;
  canvas.width = 64;
  canvas.height = 64;
  const dome = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  dome.addColorStop(0, "rgb(255 255 255 / 1)");
  dome.addColorStop(0.45, "rgb(255 255 255 / 0.86)");
  dome.addColorStop(0.75, "rgb(255 255 255 / 0.5)");
  dome.addColorStop(1, "rgb(255 255 255 / 0)");
  context.fillStyle = dome;
  context.fillRect(0, 0, 64, 64);
  return canvas;
};

const createPane = (canvas: HTMLCanvasElement, still: boolean) => {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  const program = gl && createProgram(gl);
  const bead = createBead();
  const wipe = createLayer();
  const beads = createLayer();
  const water = createLayer();
  const words = createLayer();
  if (!(gl && program && bead && wipe && beads && water && words)) {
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
  const spot = gl.getAttribLocation(program, "a_spot");
  gl.enableVertexAttribArray(spot);
  gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    fog: uniform("u_fog"),
    ratio: uniform("u_ratio"),
    size: uniform("u_size"),
  };
  const textures = Object.entries(UNITS).map(([name, unit]) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.uniform1i(uniform(`u_${name}`), unit);
    return texture;
  });

  let width = 0;
  let height = 0;
  let ratio = 1;
  let ready = false;
  let message = "";
  let font = "sans-serif";
  let written = still ? 1 : 0;
  let fade = 0;
  let runners: Runner[] = [];
  let edges: { x: number; y: number }[] = [];
  let nextRunner = 1.4;

  const upload = (unit: number, source: TexImageSource) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };

  const addBead = (x: number, y: number, radius: number) => {
    beads.context.drawImage(
      bead,
      x - radius,
      y - radius * 1.08,
      radius * 2,
      radius * 2.16
    );
  };

  const scatter = (count: number) => {
    for (let index = 0; index < count; index += 1) {
      const radius = 1.3 + Math.random() ** 5 * 5.5;
      addBead(Math.random() * width, Math.random() * height, radius);
    }
  };

  const layOutWords = () => {
    const { context } = words;
    context.clearRect(0, 0, width, height);
    edges = [];
    if (!message || !width) {
      return;
    }
    const lines = message.split("\n");
    const probe = 100;
    context.font = `300 ${probe}px ${font}`;
    const widest = Math.max(
      ...lines.map((line) => context.measureText(line).width),
      1
    );
    const size = Math.min(
      (width * 0.8 * probe) / widest,
      (height * 0.62) / lines.length
    );
    context.font = `300 ${size}px ${font}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineJoin = "round";
    context.lineWidth = Math.max(size * 0.05, 1.5);
    context.strokeStyle = "white";
    context.fillStyle = "white";
    for (const [index, line] of lines.entries()) {
      const y = height / 2 + (index - (lines.length - 1) / 2) * size * 1.02;
      context.strokeText(line, width / 2, y);
      context.fillText(line, width / 2, y);
    }
    const { data } = context.getImageData(0, 0, width, height);
    for (let x = 2; x < width; x += 5) {
      for (let y = height - 3; y > 0; y -= 2) {
        if (data[(y * width + x) * 4 + 3] > 200) {
          edges.push({ x, y });
          break;
        }
      }
    }
  };

  const stroke = (
    from: { x: number; y: number },
    to: { x: number; y: number },
    size: number
  ) => {
    for (const [context, share] of [
      [wipe.context, 1],
      [beads.context, 0.92],
    ] as const) {
      context.save();
      context.lineCap = "round";
      context.lineWidth = size * share;
      if (context === beads.context) {
        context.globalCompositeOperation = "destination-out";
      } else {
        context.shadowBlur = size * 0.25;
        context.shadowColor = "white";
      }
      context.strokeStyle = "white";
      context.beginPath();
      context.moveTo(from.x, from.y);
      context.lineTo(to.x + 0.01, to.y);
      context.stroke();
      context.restore();
    }
  };

  const addRunner = (x: number, y: number, radius: number) => {
    if (!still && runners.length < MAX_RUNNERS) {
      runners.push({ left: 0, pause: 0, radius, speed: 0, x, y });
    }
  };

  const stepRunner = (runner: Runner, seconds: number) => {
    runner.pause -= seconds;
    if (runner.pause < 0 && Math.random() < seconds * 0.9) {
      runner.pause = 0.2 + Math.random() * 0.7;
    }
    const goal = runner.pause > 0 ? 3 : 26 + runner.radius * 22;
    runner.speed += (goal - runner.speed) * Math.min(1, seconds * 5);
    const from = { x: runner.x, y: runner.y };
    runner.y += runner.speed * seconds;
    runner.x +=
      Math.sin(runner.y * 0.06 + runner.radius * 9) *
      runner.speed *
      seconds *
      0.16;
    stroke(from, runner, runner.radius * 1.25);
    runner.left += runner.speed * seconds;
    if (runner.left > 16 + Math.random() * 26) {
      runner.left = 0;
      addBead(
        runner.x + (Math.random() - 0.5) * 2,
        runner.y - runner.radius * 2,
        runner.radius * (0.22 + Math.random() * 0.2)
      );
      runner.radius *= 0.985;
    }
  };

  const spawn = (seconds: number) => {
    nextRunner -= seconds;
    if (nextRunner > 0) {
      return;
    }
    nextRunner = 0.7 + Math.random() * 1.8;
    const edge =
      written === 1 && Math.random() < 0.55
        ? edges[Math.floor(Math.random() * edges.length)]
        : undefined;
    const start = edge ?? {
      x: Math.random() * width,
      y: Math.random() * height * 0.5,
    };
    addRunner(start.x, start.y, 3 + Math.random() * 2.6);
  };

  const refog = (seconds: number, returns: number) => {
    fade += seconds;
    if (fade < FADE_EVERY) {
      return;
    }
    const { context } = wipe;
    context.save();
    context.globalCompositeOperation = "destination-out";
    context.globalAlpha = Math.min(1, (fade / returns) * 2.4);
    context.fillRect(0, 0, width, height);
    context.restore();
    fade = 0;
  };

  const compose = () => {
    const { context } = water;
    context.clearRect(0, 0, width, height);
    context.drawImage(beads.canvas, 0, 0);
    for (const { radius, speed, x, y } of runners) {
      const long = 1 + Math.min(speed / 160, 0.5);
      context.drawImage(
        bead,
        x - radius,
        y - radius * long * 1.2,
        radius * 2,
        radius * 2 * long
      );
    }
  };

  const draw = (fog: number) => {
    if (!ready || !width) {
      return;
    }
    compose();
    const { context } = wipe;
    if (written > 0 && message) {
      context.save();
      context.globalAlpha = 0.16;
      context.beginPath();
      context.rect(0, 0, width * (0.08 + written * 0.92), height);
      context.clip();
      context.drawImage(words.canvas, 0, 0);
      context.restore();
    }
    upload(UNITS.wipe, wipe.canvas);
    upload(UNITS.water, water.canvas);
    gl.uniform2f(uniforms.size, width, height);
    gl.uniform1f(uniforms.ratio, ratio);
    gl.uniform1f(uniforms.fog, fog);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    destroy: () => {
      for (const texture of textures) {
        gl.deleteTexture(texture);
      }
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
    draw,
    resize: () => {
      const share = Math.min(
        WATER_SCALE * Math.min(devicePixelRatio, 2),
        MAX_WATER / Math.max(canvas.clientWidth, 1)
      );
      const next = {
        height: Math.round(canvas.clientHeight * share),
        width: Math.round(canvas.clientWidth * share),
      };
      if (!next.width || (next.width === width && next.height === height)) {
        return;
      }
      ({ height, width } = next);
      for (const layer of [wipe, beads, water, words]) {
        layer.canvas.width = width;
        layer.canvas.height = height;
      }
      const dpr = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      runners = [];
      scatter(Math.round(width * height * BEADS_PER_PIXEL));
      layOutWords();
    },
    setPhoto: (photo: HTMLImageElement) => {
      const layer = createLayer();
      if (!layer) {
        return;
      }
      layer.canvas.width = PHOTO_SIZE;
      layer.canvas.height = PHOTO_SIZE;
      layer.context.drawImage(photo, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
      ratio = photo.naturalWidth / photo.naturalHeight;
      upload(UNITS.photo, layer.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR
      );
      ready = true;
    },
    step: (seconds: number, returns: number) => {
      written = Math.min(1, written + seconds / WRITE_SECONDS);
      refog(seconds, returns);
      if (still) {
        return;
      }
      spawn(seconds);
      if (Math.random() < seconds * 14) {
        scatter(1);
      }
      for (const runner of runners) {
        stepRunner(runner, seconds);
      }
      runners = runners.filter(
        ({ radius, y }) => y < height + 20 && radius > 1.4
      );
    },
    wipe: (
      from: { x: number; y: number },
      to: { x: number; y: number },
      size: number
    ) => {
      const share = width / Math.max(canvas.clientWidth, 1);
      const end = { x: to.x * share, y: to.y * share };
      stroke({ x: from.x * share, y: from.y * share }, end, size * share);
      if (Math.random() < 0.06) {
        addRunner(end.x, end.y + (size * share) / 2, 3 + Math.random() * 2);
      }
    },
    write: (text: string, family: string) => {
      message = text;
      font = family;
      layOutWords();
    },
  };
};

type Pane = NonNullable<ReturnType<typeof createPane>>;

type FoggedGlassProps = React.ComponentProps<"div"> & {
  /** The photo behind the glass. */
  src: string;
  alt: string;
  /** Written in the fog with a finger. Use `\n` for a new line. */
  message?: string;
  /** Width of the wiped streak, in pixels. */
  brush?: number;
  /** Seconds until a wiped streak mists over again. */
  refog?: number;
  /** How milky the fog is, from 0 (only blurred) to 2. */
  density?: number;
};

const FoggedGlass = ({
  src,
  alt,
  message = "",
  brush = 64,
  refog = 9,
  density = 1,
  className,
  children,
  onPointerLeave,
  onPointerMove,
  ref,
  ...props
}: FoggedGlassProps) => {
  const still = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const photoRef = React.useRef<HTMLImageElement>(null);
  const paneRef = React.useRef<Pane | null>(null);
  const lastRef = React.useRef<{ x: number; y: number } | null>(null);
  const options = React.useRef({ density, message, refog });
  const [live, setLive] = React.useState(false);

  React.useEffect(() => {
    options.current = { density, message, refog };
    const { current: root } = rootRef;
    if (root) {
      paneRef.current?.write(message, getComputedStyle(root).fontFamily);
    }
  }, [density, message, refog]);

  React.useEffect(() => {
    const { current: canvas } = canvasRef;
    const { current: photo } = photoRef;
    const { current: root } = rootRef;
    const pane = canvas && createPane(canvas, still);
    if (!(pane && photo && root)) {
      return;
    }
    paneRef.current = pane;
    let frame = 0;
    let last = 0;
    let gone = false;
    const { fontFamily } = getComputedStyle(root);
    const write = () => pane.write(options.current.message, fontFamily);

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const seconds = Math.min((now - last) / 1000, 0.05);
      last = now;
      pane.step(seconds, options.current.refog);
      pane.draw(options.current.density);
    };
    const sight = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry?.isIntersecting && !gone) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    const resize = new ResizeObserver(() => pane.resize());
    const lose = () => {
      gone = true;
      cancelAnimationFrame(frame);
      setLive(false);
    };
    const start = async () => {
      try {
        await photo.decode();
      } catch {
        return;
      }
      if (gone) {
        return;
      }
      pane.setPhoto(photo);
      pane.resize();
      write();
      pane.draw(options.current.density);
      setLive(true);
      resize.observe(root);
      sight.observe(root);
      await document.fonts.ready;
      if (!gone) {
        write();
      }
    };
    void start();
    canvas.addEventListener("webglcontextlost", lose);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener("webglcontextlost", lose);
      resize.disconnect();
      sight.disconnect();
      pane.destroy();
      paneRef.current = null;
    };
  }, [src, still]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={rootRef}
        data-slot="fogged-glass"
        {...props}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          const box = event.currentTarget.getBoundingClientRect();
          const to = {
            x: event.clientX - box.left,
            y: event.clientY - box.top,
          };
          paneRef.current?.wipe(lastRef.current ?? to, to, brush);
          lastRef.current = to;
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          lastRef.current = null;
        }}
        className={cn(
          "bg-muted relative isolate h-120 w-full touch-pan-y overflow-hidden select-none",
          className
        )}
      >
        <img
          ref={photoRef}
          src={src}
          alt={alt}
          crossOrigin="anonymous"
          draggable={false}
          data-slot="fogged-glass-photo"
          className="absolute inset-0 size-full object-cover"
        />
        <canvas
          key={`${src}-${still}`}
          ref={canvasRef}
          aria-hidden
          data-slot="fogged-glass-pane"
          className={cn(
            "pointer-events-none absolute inset-0 size-full transition-opacity duration-500",
            live ? "opacity-100" : "opacity-0"
          )}
        />
        {message ? <span className="sr-only">{message}</span> : null}
        {children ? (
          <div
            data-slot="fogged-glass-content"
            className="pointer-events-none absolute inset-0 text-white [&_:is(a,button)]:pointer-events-auto"
          >
            {children}
          </div>
        ) : null}
      </div>
    </MotionConfig>
  );
};

export { FoggedGlass };
export type { FoggedGlassProps };
