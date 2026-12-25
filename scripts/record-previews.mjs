// Records the gallery card previews: one still and one looping clip per theme.
// Usage: pnpm previews:record <slug> [light|dark], with the dev server running.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "@playwright/test";

import { SCENES } from "./preview-scenes.mjs";

const SITE = process.env.PREVIEW_SITE ?? "http://localhost:3000";
const OUT = path.resolve("public/images/previews");
const STILL = { height: 720, width: 960 };
const FPS = 30;
const FADE = 12;
const TICK = 1000 / 60;

const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const PANEL = '[data-slot="component-preview"] > .preview-panel';

const prepare = ({ css = "", cursor, panel }) => {
  const stage = document.querySelector(panel);
  stage.id = "stage";
  stage.dataset.slot = "component-preview-fullscreen";
  stage.style.cssText =
    "position:fixed;inset:0;z-index:2147483646;padding:0;min-height:0;overflow:hidden;border:0;border-radius:0;box-shadow:none";
  document.body.append(stage);
  const style = document.createElement("style");
  style.textContent = `#stage > :first-child { display: none !important; } ${css} html { scrollbar-width: none; } * { cursor: none !important; caret-color: transparent !important; }`;
  document.head.append(style);
  if (cursor) {
    const pointer = document.createElement("div");
    pointer.id = "pointer";
    pointer.style.cssText =
      "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:20px;height:20px;filter:drop-shadow(0 1px 2px rgb(0 0 0/.35))";
    pointer.innerHTML =
      '<svg viewBox="0 0 20 20" width="20" height="20"><path d="M3 2l5.2 14.4 2.3-5.9 5.9-2.3z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    document.body.append(pointer);
  }
  const clocks = new Map();
  window.stepAnimations = (ms) => {
    for (const animation of document.getAnimations()) {
      if (!clocks.has(animation)) {
        animation.pause();
        clocks.set(animation, 0);
      }
      const time = clocks.get(animation) + ms;
      clocks.set(animation, time);
      if (time >= animation.effect.getComputedTiming().endTime) {
        animation.finish();
      } else {
        animation.currentTime = time;
      }
    }
  };
};

const ffmpeg = (...args) =>
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);

const frameFile = (folder, prefix, index) =>
  path.join(folder, `${prefix}${String(index).padStart(4, "0")}.png`);

const openDemo = async (browser, slug, theme) => {
  const scene = SCENES[slug];
  const height = Math.round((scene.width * STILL.height) / STILL.width);
  const context = await browser.newContext({
    colorScheme: theme,
    deviceScaleFactor: STILL.width / scene.width,
    viewport: { height, width: scene.width },
  });
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(`${SITE}/docs/motion/${slug}`, {
    timeout: 40_000,
    waitUntil: "load",
  });
  await page.waitForFunction(
    (panel) => {
      const demo = document.querySelector(panel)?.lastElementChild;
      return (
        demo?.childElementCount &&
        Object.keys(demo).some((key) => key.startsWith("__reactProps"))
      );
    },
    PANEL,
    { timeout: 25_000 }
  );
  await page.waitForTimeout(1200);
  await page.evaluate(prepare, {
    css: scene.css,
    cursor: Boolean(scene.steps),
    panel: PANEL,
  });
  await page.waitForTimeout(800);
  await page.clock.pauseAt(Date.now() + 5000);
  return { context, page };
};

const act = async (page, step) => {
  if (step.down || step.click) {
    await page.mouse.down();
  }
  if (step.up || step.click) {
    await page.mouse.up();
  }
  if (step.type) {
    await page.keyboard.type(step.type);
  }
  if (step.press) {
    await page.keyboard.press(step.press);
  }
};

const encode = ({ folder, scene, slug, tail, theme, total }) => {
  const named = (prefix, index) => frameFile(folder, prefix, index);
  mkdirSync(OUT, { recursive: true });
  const base = path.join(OUT, `${slug}-${theme}`);
  for (let index = 0; index < tail; index += 1) {
    ffmpeg(
      "-i",
      named("raw", total + index),
      "-i",
      named("raw", index),
      "-filter_complex",
      `blend=all_expr=A*(1-${(index + 1) / (tail + 1)})+B*${(index + 1) / (tail + 1)}`,
      named("mix", index)
    );
    renameSync(named("mix", index), named("raw", index));
  }
  const poster = Math.round(scene.poster * FPS) + tail;
  for (let frame = 0; frame < total; frame += 1) {
    renameSync(named("raw", (frame + poster) % total), named("", frame));
  }
  ffmpeg(
    "-i",
    named("", 0),
    "-c:v",
    "libwebp",
    "-quality",
    "82",
    `${base}.webp`
  );
  ffmpeg(
    "-framerate",
    String(FPS),
    "-i",
    path.join(folder, "%04d.png"),
    "-vf",
    "scale=800:600:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p",
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    String(scene.quality ?? 26),
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-movflags",
    "+faststart",
    "-an",
    `${base}.mp4`
  );
  if (process.env.KEEP_FRAMES) {
    console.log(`${slug} ${theme} frames in ${folder}`);
  } else {
    rmSync(folder, { recursive: true });
  }
};

const record = async (browser, slug, theme) => {
  const scene = SCENES[slug];
  const height = Math.round((scene.width * STILL.height) / STILL.width);
  const { context, page } = await openDemo(browser, slug, theme);

  const point = { x: 0, y: 0 };
  const go = async (x, y) => {
    point.x = x;
    point.y = y;
    await page.mouse.move(x, y);
    await page.evaluate(
      ([left, top]) => {
        const pointer = document.querySelector("#pointer");
        if (pointer) {
          pointer.style.transform = `translate(${left}px, ${top}px)`;
        }
      },
      [x, y]
    );
  };
  const stage = page.locator("#stage");
  const place = async (target, x = 0.6) => {
    if (target === "rest") {
      return place(scene.rest);
    }
    if (Array.isArray(target)) {
      return [scene.width * target[0], height * target[1]];
    }
    const box = await stage
      .locator(target)
      .first()
      .boundingBox({ timeout: 3000 });
    return [box.x + box.width * x, box.y + box.height * 0.6];
  };
  const seconds = scene.seconds ?? 4;
  const tick = async (now) => {
    const angle = (now / seconds) * Math.PI * 2;
    if (scene.orbit) {
      await go(
        scene.width * (0.5 + scene.orbit[0] * Math.cos(angle)),
        height * (0.5 + scene.orbit[1] * Math.sin(angle))
      );
    }
    if (scene.scroll) {
      const [from, to] = scene.scroll;
      const progress =
        from + ((to - from) * (1 - Math.cos(Math.max(0, angle)))) / 2;
      await stage.evaluate((element, part) => {
        const scroller = element.lastElementChild;
        scroller.scrollTop =
          part * (scroller.scrollHeight - scroller.clientHeight);
      }, progress);
    }
    for (let step = 0; step < 60 / FPS; step += 1) {
      await page.clock.runFor(TICK);
      await page.evaluate((ms) => window.stepAnimations(ms), TICK);
    }
  };
  await go(...(await place(scene.rest ?? [0.5, 0.5])));
  if (scene.held) {
    await tick(-(scene.warmUp ?? 2.5));
    await page.mouse.down();
  }
  if (scene.warmUpClick) {
    await stage.locator(scene.warmUpClick).first().click();
    await go(...(await place("rest")));
  }
  for (let frame = -(scene.warmUp ?? 2.5) * FPS; frame < 0; frame += 1) {
    await tick(frame / FPS);
  }

  const folder = mkdtempSync(path.join(tmpdir(), "preview-"));
  const total = Math.round(seconds * FPS);
  const tail = scene.fade ? FADE : 0;
  const steps = (scene.steps ?? []).flatMap((step) =>
    step.each
      ? [...step.type].map((letter, index) => ({
          at: step.at + index * step.each,
          type: letter,
        }))
      : [step]
  );
  let move = null;
  for (let frame = 0; frame < total + tail; frame += 1) {
    const now = frame / FPS;
    while (steps[0] && steps[0].at <= now + 1e-6) {
      const step = steps.shift();
      await act(page, step);
      if (step.to) {
        move = {
          from: [point.x, point.y],
          start: step.at,
          target: await place(step.to, step.x),
          time: step.for,
        };
      }
    }
    if (move) {
      const part = ease(Math.min(1, (now - move.start) / move.time));
      await go(
        move.from[0] + (move.target[0] - move.from[0]) * part,
        move.from[1] + (move.target[1] - move.from[1]) * part
      );
      if (part === 1) {
        move = null;
      }
    }
    await tick(now);
    await page.screenshot({ path: frameFile(folder, "raw", frame) });
  }
  await context.close();

  encode({ folder, scene, slug, tail, theme, total });
};

const [slug, only] = process.argv.slice(2);
if (!SCENES[slug]) {
  throw new Error(`Pick one of: ${Object.keys(SCENES).join(", ")}`);
}
const browser = await chromium.launch({
  args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"],
});
try {
  for (const theme of only ? [only] : ["light", "dark"]) {
    await record(browser, slug, theme);
  }
} finally {
  await browser.close();
}
