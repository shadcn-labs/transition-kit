// What each gallery preview shows. Steps run at `at` seconds. A scene ends in
// the state it began in, or sets `fade` to dissolve from its end to its start.
const top = "#stage { align-items: flex-start !important; }";

const scrolled = (from, to, poster, seconds = 5) => ({
  poster,
  scroll: [from, to],
  seconds,
  width: 600,
});

const press = (at, target, travel = 0.4) => [
  { at, for: travel, to: target },
  { at: at + travel + 0.05, click: true },
];

export const SCENES = {
  accordion: {
    css: "#stage > * { width: 350px; }",
    poster: 0,
    rest: [0.88, 0.88],
    steps: [
      ...press(0.4, '[data-slot="accordion-trigger"] >> nth=1'),
      ...press(2.1, '[data-slot="accordion-trigger"] >> nth=0'),
      { at: 3, for: 0.6, to: "rest" },
    ],
    width: 400,
  },
  "archive-flight": {
    held: true,
    orbit: [0.42, 0.42],
    poster: 0,
    seconds: 5,
    width: 640,
  },
  attachments: {
    css: `${top} #stage > * { width: 380px; margin-top: 20px; } #stage [data-slot="attachment-dropzone"] { display: none !important; }`,
    fade: true,
    poster: 0,
    rest: [0.9, 0.3],
    steps: [
      ...press(0.5, '[data-slot="attachment-remove"] >> nth=0'),
      { at: 1.25, click: true },
      ...press(2.1, '[data-slot="attachment-remove"] >> nth=1', 0.35),
      { at: 2.8, click: true },
    ],
    width: 420,
  },
  "cloth-trail": scrolled(0, 0.62, 1.2, 6),
  "courier-route": {
    css: "#stage > * { width: 560px; }",
    fade: true,
    poster: 1.6,
    rest: [0.5, 0.97],
    seconds: 5.5,
    steps: [
      ...press(0.2, 'button[role="radio"]:has-text("Express")'),
      { at: 1.2, for: 0.5, to: "rest" },
    ],
    warmUp: 5,
    width: 620,
  },
  "customer-stories": {
    css: `${top} #stage > * { padding: 20px 24px 0; }`,
    poster: 0,
    rest: [0.6, 0.93],
    steps: [
      ...press(0.3, '[aria-label="Next story"]'),
      ...press(2, '[aria-label="Previous story"]'),
      { at: 3.1, for: 0.5, to: "rest" },
    ],
    width: 720,
  },
  "depth-field": {
    held: true,
    orbit: [0.42, 0.42],
    poster: 0,
    quality: 30,
    seconds: 5,
    width: 640,
  },
  "domino-run": { ...scrolled(0, 1, 1.25, 6), quality: 30 },
  "light-table": { orbit: [0.2, 0.13], poster: 0, width: 600 },
  "logo-stamps": scrolled(0, 1, 1.7, 6),
  "map-fold": {
    poster: 1,
    rest: [0.88, 0.5],
    seconds: 5,
    steps: [
      ...press(0.3, '[data-slot="map-fold-bar"] button:has-text("Harbour")'),
      ...press(2.5, '[data-slot="map-fold-bar"] button:has-text("Salt Road")'),
      { at: 3.4, for: 0.6, to: "rest" },
    ],
    width: 640,
  },
  "morphing-popover": {
    css: "#stage > * { width: 340px; }",
    poster: 1.4,
    rest: [0.6, 0.9],
    steps: [
      ...press(0.2, '[data-slot="morphing-popover-trigger"] >> nth=0'),
      ...press(2.1, 'button:has-text("Cancel")'),
      { at: 2.9, for: 0.6, to: "rest" },
    ],
    width: 400,
  },
  nightfall: scrolled(0, 0.62, 2.5, 6),
  "notification-center": {
    css: `${top} #stage > * { margin-top: 20px; }`,
    fade: true,
    poster: 0,
    rest: [0.9, 0.9],
    steps: [
      ...press(0.4, 'button:has-text("Simulate")'),
      { at: 1.8, click: true },
      { at: 2.8, for: 0.6, to: "rest" },
    ],
    width: 560,
  },
  "page-fold": {
    fade: true,
    poster: 0,
    rest: [0.5, 0.75],
    steps: [
      { at: 0.4, down: true },
      { at: 0.45, for: 0.9, to: [0.5, 0.25] },
      { at: 1.4, up: true },
      { at: 1.7, for: 0.5, to: "rest" },
      { at: 2.3, down: true },
      { at: 2.35, for: 0.9, to: [0.5, 0.25] },
      { at: 3.3, up: true },
    ],
    width: 640,
  },
  "parallax-carousel": {
    fade: true,
    poster: 0,
    rest: [0.65, 0.5],
    steps: [
      { at: 0.4, down: true },
      { at: 0.45, for: 0.6, to: [0.3, 0.5] },
      { at: 1.1, up: true },
      { at: 1.6, for: 0.5, to: "rest" },
      { at: 2.3, down: true },
      { at: 2.35, for: 0.6, to: [0.3, 0.5] },
      { at: 3, up: true },
    ],
    width: 560,
  },
  "patch-bay": {
    css: "#stage > * { width: 560px; }",
    fade: true,
    poster: 1.9,
    rest: [0.5, 0.9],
    steps: [
      { at: 0.2, for: 0.5, to: '[data-slot="patch-bay-plug"] >> nth=2' },
      { at: 0.8, down: true },
      {
        at: 0.9,
        for: 0.9,
        to: '[data-slot="patch-bay-target"] >> nth=2',
        x: 0.02,
      },
      { at: 1.9, up: true },
    ],
    width: 620,
  },
  "peel-pricing": {
    css: `
      #stage > * { width: 340px; }
      #stage h3, #stage ul > li:nth-child(odd), #stage li ul, #stage li button, #stage li h4 + p { display: none !important; }
      #stage [data-slot="peel-pricing-panels"] { height: 196px; }
      #stage [data-slot="peel-pricing"] > div { margin-bottom: 18px; }
    `,
    poster: 1,
    rest: [0.92, 0.2],
    steps: [
      ...press(0.1, '[role="radio"][value="yearly"]'),
      ...press(1.7, '[role="radio"][value="monthly"]'),
      { at: 2.5, for: 0.6, to: "rest" },
    ],
    width: 480,
  },
  "prompt-composer": {
    css: "#stage > * { width: 470px; }",
    fade: true,
    poster: 1.8,
    rest: [0.9, 0.92],
    steps: [
      ...press(0.2, "textarea"),
      { at: 0.9, type: "/" },
      { at: 2.1, press: "ArrowDown" },
      { at: 2.6, press: "Enter" },
    ],
    width: 520,
  },
  "prompt-input": {
    css: "#stage > * { padding-top: 0 !important; width: 430px; }",
    fade: true,
    poster: 2,
    rest: [0.9, 0.92],
    steps: [
      ...press(0.2, "textarea"),
      { at: 0.8, each: 0.06, type: "Make the sky warmer" },
      ...press(2.4, '[data-slot="prompt-input-submit"]'),
    ],
    width: 480,
  },
  "rip-open": {
    poster: 5.7,
    rest: [0.5, 0.88],
    seconds: 7.5,
    steps: [
      ...press(0.1, 'button:has-text("Play again")', 0.3),
      { at: 0.6, for: 0.4, to: "rest" },
    ],
    warmUp: 7.5,
    width: 600,
  },
  slipstream: { ...scrolled(0, 1, 1.4, 6), quality: 30 },
  "snowed-in": {
    css: "#stage > * { width: 540px; }",
    poster: 0,
    rest: [0.9, 0.9],
    steps: [
      ...press(0.4, 'button:has-text("Night")'),
      ...press(2.2, 'button:has-text("Day")'),
      { at: 3.1, for: 0.5, to: "rest" },
    ],
    warmUpClick: 'button:has-text("Day")',
    width: 720,
  },
  "spec-scan": {
    css: "#stage > * { width: 772px; max-width: none; }",
    fade: true,
    poster: 1.7,
    rest: [0.5, 0.97],
    seconds: 6,
    steps: [
      { at: 2.9, for: 0.4, to: '[data-slot="spec-scan-item"] >> nth=1' },
      { at: 4.3, for: 0.4, to: '[data-slot="spec-scan-item"] >> nth=3' },
    ],
    warmUp: 0.1,
    width: 820,
  },
  "traffic-globe": {
    css: "#stage > * { width: 590px; }",
    fade: true,
    poster: 0,
    rest: [0.42, 0.5],
    steps: [
      { at: 0.5, down: true },
      { at: 0.55, for: 1, to: [0.16, 0.45] },
      { at: 1.6, up: true },
      { at: 2, for: 0.6, to: "rest" },
    ],
    width: 640,
  },
  "warp-grid": { held: true, orbit: [0.28, 0.24], poster: 0, width: 640 },
  "work-spiral": { ...scrolled(0, 1, 0, 6), quality: 30 },
};
