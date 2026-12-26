<p align="center">
  <img src="./public/android-chrome-512x512.png" alt="transition-kit icon" width="96" height="96" />
</p>

<h1 align="center">transition-kit</h1>

<p align="center">
  Animated React components for shadcn/ui, built with <a href="https://motion.dev">Motion</a>,<br/>
  plus theme and page transitions built on React 19.3 <code>&lt;ViewTransition&gt;</code>.<br/>
  Installed with the <a href="https://ui.shadcn.com/">shadcn</a> CLI.
</p>

<p align="center">
  <a href="https://github.com/shadcn-labs/transition-kit"><img src="https://www.shieldcn.dev/github/stars/shadcn-labs/transition-kit.svg?variant=secondary&size=xs&theme=zinc" alt="GitHub Stars" /></a>
  <a href="https://github.com/shadcn-labs/transition-kit/actions"><img src="https://www.shieldcn.dev/github/ci/shadcn-labs/transition-kit.svg?variant=secondary&size=xs&theme=zinc" alt="CI" /></a>
  <a href="https://discord.gg/N6G36KhYK4"><img src="https://www.shieldcn.dev/discord/online-members/N6G36KhYK4.svg?variant=secondary&size=xs&theme=zinc" alt="Discord Members" /></a>
  <a href="https://x.com/shadcnlabs"><img src="https://www.shieldcn.dev/x/follow/shadcnlabs.svg?variant=branded&size=xs&theme=zinc" alt="X Follow" /></a>
</p>

<p align="center">
  <a href="https://transition-kit.space/docs">Get Started</a> ·
  <a href="https://transition-kit.space/components">Components</a> ·
  <a href="https://transition-kit.space/interactions">Interactions</a> ·
  <a href="https://transition-kit.space/transitions">Transitions</a> ·
  <a href="https://transition-kit.space/pricing">Pro</a>
</p>

## Features

- 🌀 **Motion components** — 18 free components built with [Motion](https://motion.dev) (formerly Framer Motion): selects, popovers, accordions, filterable grids, prompt boxes, notifications, sliders, carousels and scroll scenes
- 🖐️ **Interactions** — Pieces you drag and scroll, like a parallax carousel, a patch bay and a nightfall scene
- 🌗 **Theme transitions** — Animate light/dark switches from the click point, a control, or the viewport centre
- 🧭 **Page transitions** — Animate route changes in Next.js, React Router or any keyed state
- ⚛️ **React owns the transition** — Theme and page transitions are driven by `<ViewTransition>`, `startTransition`, and `addTransitionType`; no animation library and no manual `document.startViewTransition`
- 🎨 **Pure CSS styles** — Every theme and page style is a small CSS file you own; tune duration and easing with CSS variables
- 📦 **shadcn/ui compatible** — Install any component or style with the shadcn CLI and own the code
- ♿ **Accessible** — Keyboard support, correct ARIA and `prefers-reduced-motion` handled for you
- 🛟 **Graceful fallback** — Browsers without view transitions switch themes and pages instantly

## What's inside

Browse everything with a live preview: [components](https://transition-kit.space/components), [interactions](https://transition-kit.space/interactions) and [transitions](https://transition-kit.space/transitions).

### Interactions (4 free)

Built with `motion/react`, driven by a drag or a scroll. Each one is a single self-contained file.

- **Drag:** Parallax Carousel, Patch Bay
- **Scroll:** Depth Field, Nightfall

### Components (13 free)

Built with `motion/react`. Each one is a single self-contained file.

- **Inputs:** Select, Prompt Input, Prompt Composer, Attachments, Elastic Slider
- **Overlays:** Morphing Popover, Search Modal, Notification Center
- **Lists:** Accordion, Customer Stories
- **Buttons:** 3D Button, Hold Button
- **Data:** Traffic Globe

### Templates (5 free)

Complete sites with a live [preview](https://transition-kit.space/templates) and [docs](https://transition-kit.space/docs/templates) of each: Portfolio, Dev Portfolio, Linework, Architecture Studio and Front Page. Each has a full set of pages, one component per page, so they work with Next.js, TanStack Router or React Router.

### Pro (11)

Larger pieces included with [transition-kit Pro](https://transition-kit.space/pricing): Map Fold, Page Fold, Domino Run, Cloth Trail, Rip Open, Light Table, Warp Grid, Archive Flight, Snowed In, Peel Pricing and App Directory.

### Theme transitions (16 styles)

Built on React's `<ViewTransition>`.

- **Core:** Theme Transition (`ThemeTransitionProvider`, `useThemeTransition`, `ThemeTransitionScript`)
- **Controls:** Theme Toggle Button, Theme Mode Switch
- **Styles:** Circle Reveal, Circle Blur, Polygon Reveal, Diagonal Wipe, Checkerboard Reveal, Ripple Reveal, Venetian Blinds, Wave Reveal, Clock Wipe, GIF Frog, GIF Penguin, GIF Cat, GIF Michael Jackson, GIF Deadpool, GIF Chika, GIF Hakari Dance

### Page transitions (3 styles)

Built on React's `<ViewTransition>`.

- **Core:** Page Transition (`PageTransition`, `navigateWithTransition`)
- **Styles:** Fade, Blur, Iris Wipe

## Quick start

Components work on React 19 and need `motion`, which the shadcn CLI installs for you. Theme and page transitions need `react` and `react-dom` 19.3 or later and no animation library.

Add the registry to your `components.json`:

```json
{
  "registries": {
    "@transition-kit": "https://transition-kit.space/r/{name}.json"
  }
}
```

### Components

Install a component (the CLI adds the `motion` package):

```bash
npx shadcn@latest add @transition-kit/motion/hold-button
```

Each one is a single self-contained file in `components/motion/`; no provider is needed:

```tsx
import { HoldButton } from "@/components/motion/hold-button";

<HoldButton onComplete={deleteProject}>Hold to delete</HoldButton>;
```

### Theme transitions

Install a style (it pulls in the `theme-transition` core):

```bash
npx shadcn@latest add @transition-kit/theme/circle-reveal
```

Wrap your app and switch themes through the hook:

```tsx
import {
  ThemeTransitionProvider,
  ThemeTransitionScript,
  useThemeTransition,
} from "@/components/transitions/theme-transition";

export const App = ({ children }: { children: React.ReactNode }) => (
  <>
    <ThemeTransitionScript />
    <ThemeTransitionProvider transition="circle-reveal">
      {children}
    </ThemeTransitionProvider>
  </>
);

export const ThemeButton = () => {
  const { resolvedTheme, setTheme } = useThemeTransition();
  return (
    <button
      onClick={(event) =>
        setTheme(resolvedTheme === "dark" ? "light" : "dark", { origin: event })
      }
    >
      Toggle theme
    </button>
  );
};
```

### Page transitions

```bash
npx shadcn@latest add @transition-kit/page/blur
```

Key the page by its route and wrap navigations:

```tsx
import {
  navigateWithTransition,
  PageTransition,
} from "@/components/transitions/page-transition";

<PageTransition id={pathname} transition="blur">
  {children}
</PageTransition>;

navigateWithTransition(() => navigate("/about"));
navigateWithTransition(() => history.back(), { direction: "back" });
```

See the [docs](https://transition-kit.space/docs) for every component, style and customization option. Once the registry is in `components.json`, AI assistants can browse and install items through the [shadcn MCP server](https://ui.shadcn.com/docs/mcp).

## Browser support

Components work in every modern browser. Theme and page transitions rely on the View Transition API and `view-transition-class`:

| Browser       | Version |
| ------------- | ------- |
| Chrome / Edge | 125+    |
| Safari        | 18.2+   |
| Firefox       | 144+    |

In other browsers, React applies the update without an animation, so themes and pages switch instantly.

## Development

```bash
git clone https://github.com/shadcn-labs/transition-kit.git
cd transition-kit
pnpm install
pnpm dev             # docs site at http://localhost:3000
pnpm registry:build  # regenerate registry.json and public/r
pnpm build           # registry + Vite build
pnpm typecheck
pnpm check           # lint and format (ultracite)
pnpm test:e2e        # overflow check at 360, 768 and 1280px (after pnpm build)
pnpm deploy          # build and deploy to Cloudflare Workers
```

Before the first `pnpm test:e2e`, download the browser it runs in with `pnpm exec playwright install chromium`. On Linux, use `pnpm exec playwright install --with-deps chromium` to also install the system libraries Chromium needs.

The site is built with TanStack Start, Vite, and Fumadocs and deployed to Cloudflare Workers. Registry source lives in `registry/` (`registry/motion/` for components and interactions, `registry/theme/` and `registry/page/` for transitions, `registry/ui/` for the theme controls); [AGENTS.md](./AGENTS.md) documents the architecture.

## Community

The transition-kit community lives on [GitHub](https://github.com/shadcn-labs/transition-kit), where you can ask questions, share ideas, and show what you've built.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) to get the repo running locally and land a change, and use [issues](https://github.com/shadcn-labs/transition-kit/issues) and [discussions](https://github.com/shadcn-labs/transition-kit/discussions) to collaborate. By participating, you agree to the [Code of Conduct](./CODE_OF_CONDUCT.md).

## Security

Please do not open public issues for security vulnerabilities. Follow [SECURITY.md](./SECURITY.md) and report them privately through GitHub Security Advisories.

## License

The code in this repository is [MIT](LICENSE). Pro components are covered by the [Pro license](https://transition-kit.space/license).

## Credits

- Created by [Abdullah Mukadam](https://github.com/AbdullahMukadam).
- Part of [Shadcn Labs](https://shadcn-labs.com).

## Contributors

[![Contributors](https://contrib.rocks/image?repo=shadcn-labs/transition-kit)](https://github.com/shadcn-labs/transition-kit/graphs/contributors)

> Made with [contrib.rocks](https://contrib.rocks)
