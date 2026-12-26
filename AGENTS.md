# AGENTS.md

transition-kit is a [Shadcn Labs](https://shadcn-labs.com) registry of animated React components built with Motion (GSAP allowed where it fits better), plus a small set of theme and page transitions built on React 19.3's `<ViewTransition>`, `startTransition` and `addTransitionType`. The docs site is TanStack Start + Vite + Fumadocs, deployed to Cloudflare Workers. Its UI mirrors [pdfcn](https://github.com/shadcn-labs/pdfcn).

## Commands

```bash
pnpm dev              # docs site on :3000
pnpm registry:build   # registry/items.ts -> registry.json -> public/r/**.json
pnpm build            # registry + production build
pnpm deploy           # build + wrangler deploy
pnpm typecheck
pnpm check / pnpm fix # ultracite (oxlint + oxfmt)
pnpm test:e2e         # Playwright: no page wider than 360/768/1280px; needs pnpm build
```

`pnpm test:e2e` needs Chromium: run `pnpm exec playwright install chromium` once first (`--with-deps` on Linux also installs its system libraries, as CI does).

## Layout

| Path                                    | Holds                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `registry/items.ts`                     | Item catalog. `registry.json` is generated from it; never edit `registry.json` by hand.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `registry/theme/theme-transition.tsx`   | Theme core: `ThemeTransitionProvider`, `useThemeTransition`, `ThemeTransitionScript`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `registry/theme/theme-transition.css`   | Rules shared by every theme style.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `registry/theme/<component>.tsx`        | Ready-made theme controls built on the core.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `registry/theme/styles/<slug>.css`      | One theme style. Shipped as the item's `css`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `registry/page/page-transition.tsx`     | Page core: `PageTransition`, `navigateWithTransition`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `registry/page/page-transition.css`     | Rules shared by every page style.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `registry/page/styles/<slug>.css`       | One page style. Shipped as the item's `css`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `registry/ui/ui-transition.ts`          | Legacy UI core (`tk()`, `useTransitionNames`). Nothing uses it now. Don't build new components on it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `registry/ui/ui-transition.css`         | The legacy core's `tk-*` View Transition Classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `registry/ui/theme-*.tsx`               | The two theme controls (Theme Toggle Button, Theme Mode Switch), the only View Transition UI items left.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `examples/<group>/*.tsx`                | Docs demos rendered by `<ComponentPreview>`; UI demos are `examples/ui/<slug>-demo.tsx`, exporting `<Slug>Demo`; `components/home-gallery.tsx` picks which ones the home page shows.                                                                                                                                                                                                                                                                                                                                                                                              |
| `content/docs/components/<group>/*.mdx` | One docs page per item; list it in that folder's `meta.json`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `components/component-catalog.tsx`      | Transitions and theme controls index (`/docs/components`). Its `SECTIONS` must list every `group: "ui", kind: "component"` item (the theme controls) once; `pnpm registry:build` fails otherwise.                                                                                                                                                                                                                                                                                                                                                                                 |
| `lib/sections.ts`                       | Site sections (`/interactions`, `/components`, `/transitions`): sorts every component into Interactions or Components with a category; drives the galleries, header and docs sidebar.                                                                                                                                                                                                                                                                                                                                                                                             |
| `registry/motion/<name>.tsx`            | One Motion component (`group: "motion"`, item `motion/<name>`), installed to `components/motion/`, docs at `content/docs/motion/<name>.mdx`, demo at `examples/motion/<name>-demo.tsx`.                                                                                                                                                                                                                                                                                                                                                                                           |
| `registry/templates/<slug>/`            | One multi-page template (`group: "templates"`, item `templates/<slug>`), installed to `components/templates/<slug>/`: a layout, one component per page and shared files, with links going through the layout's `link` and `basePath` so it works in any router. Previewed at `/templates/<slug>/<page>` by `examples/templates/<slug>-demo.tsx`; pages are listed in `lib/templates.ts`, with a cover in `public/images/templates/previews/<slug>.webp`. Free ones need a docs page at `content/docs/templates/<slug>.mdx`, listed in that folder's `meta.json`. Paid ones live in the Pro repo, are priced one by one in `registry/paid-templates.ts`, and are never part of a Pro plan. |
| `scripts/preview-scenes.mjs`            | What each gallery preview shows. Components too big for a gallery card show a still, and a clip on hover, from `public/images/previews/`. Record one with `pnpm previews:record <slug>` (dev server running, needs `ffmpeg`), then list it in `lib/previews.ts`. Re-record only when the look changes: Git keeps every version. Small components stay live.                                                                                                                                                                                                                       |
| `components/motion-catalog.tsx`         | Motion index (`/docs/motion`). Its `SECTIONS` must list every `group: "motion"` component once; `pnpm registry:build` fails otherwise.                                                                                                                                                                                                                                                                                                                                                                                                                                            |

Items are named like their docs URLs: `motion/<slug>` for components, bare slugs for cores and the theme controls (`theme-toggle-button`), `theme/<slug>` or `page/<slug>` for styles. They install as `@transition-kit/<name>`. Components install to `components/motion/`; cores and theme controls install to `components/transitions/`. `scripts/build-registry.ts` rewrites `@/registry/<group>/x` imports to `@/components/transitions/x` and turns imports into `registryDependencies`: the group core (unless the item sets `omitGroupCore`, e.g. the theme toggles, which live in `ui` but depend on the `theme` core) and any other item imported, plus shadcn primitives for `@/components/ui/<name>`.

## How the cores work

### Theme

`ThemeTransitionProvider` follows React's documented theme pattern:

```tsx
<ViewTransition
  default="none"
  update={{ "theme-transition": "tk-theme tk-theme-<style>", default: "none" }}
>
  <div data-theme={resolvedTheme}>
    {" "}
    {/* the snapshot */}
    <ViewTransition update="none">{children}</ViewTransition>
  </div>
</ViewTransition>
```

`setTheme(theme, { transition, origin })` writes geometry variables to `<html>`, then runs `startTransition(() => { addTransitionType("theme-transition"); setState(...) })`. The `data-theme` change is the only mutation inside the outer boundary, so only theme changes animate. A layout effect flips the `light`/`dark` class on `<html>` inside React's update, before the new snapshot is captured.

React cancels the `root` snapshot, so styles animate the provider's element, which can be taller than the viewport and scrolled. Never use `center`, `50%` or `vw`/`vh` positions relative to the image; use these variables (all in px, in the element's coordinate space):

| Variable                                   | Meaning                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `--tk-x`, `--tk-y`                         | Transition origin (click point, control centre, or viewport centre).                                   |
| `--tk-cx`, `--tk-cy`                       | Viewport centre.                                                                                       |
| `--tk-left`, `--tk-top`                    | Viewport top-left corner. The viewport is `--tk-left`..`--tk-left + 100vw`.                            |
| `--tk-r`                                   | Distance from the origin to the farthest viewport corner.                                              |
| `--tk-theme-duration`, `--tk-theme-easing` | Optional overrides; always use them with the style's own fallback: `var(--tk-theme-duration, 1000ms)`. |

A theme style targets only its own class:

```css
::view-transition-old(.tk-theme-circle-reveal) {
  animation: none;
}
::view-transition-new(.tk-theme-circle-reveal) {
  animation: tk-theme-circle-reveal var(--tk-theme-duration, 1000ms)
    var(--tk-theme-easing, ease-in-out) both;
}
@keyframes tk-theme-circle-reveal {
  from {
    clip-path: circle(0 at var(--tk-x) var(--tk-y));
  }
  to {
    clip-path: circle(var(--tk-r) at var(--tk-x) var(--tk-y));
  }
}
```

### Page

`<PageTransition id={pathname} transition="blur">` renders `<ViewTransition key={id}>` with `enter`/`exit` classes, so a new `id` inside a Transition makes the old page exit and the new one enter as two separate snapshot groups. Classes: `tk-page tk-page-<style> tk-page-exit` on the old page, `tk-page tk-page-<style> tk-page-enter` on the new one, plus `tk-page-back` when `navigateWithTransition(fn, { direction: "back" })` added the `page-back` type. The core clips both snapshots to their frame.

Exit snapshots are `::view-transition-old(.tk-page-<style>)`, enter snapshots are `::view-transition-new(.tk-page-<style>)`. They live in different groups: stack them with `::view-transition-group(.tk-page-<style>.tk-page-exit) { z-index: 1 }`, and give 3D styles `perspective` on each `::view-transition-image-pair(.tk-page-<style>)`.

| Variable                                 | Meaning                                             |
| ---------------------------------------- | --------------------------------------------------- |
| `--tk-exit-cx`, `--tk-exit-cy`           | Viewport centre in the old page's coordinates (px). |
| `--tk-enter-cx`, `--tk-enter-cy`         | Viewport centre in the new page's coordinates (px). |
| `--tk-page-duration`, `--tk-page-easing` | Optional overrides, used with the style's fallback. |

Pivot transforms around what the user sees: `transform-origin: var(--tk-exit-cx) var(--tk-exit-cy)`.

### UI (legacy)

On 2026-12-17 every View Transition UI component was removed; Accordion, Morphing Popover and Select were rebuilt in Motion (`motion/<slug>`). Only the two theme controls remain in `registry/ui`. Don't add new View Transition UI components.

### Motion

The component library, built with `motion/react` (GSAP is allowed when it fits the effect better, e.g. timeline or scroll-driven work): free components now, with Pro components and blocks to follow. Every component belongs to the Interactions or Components section in `lib/sections.ts`: Interactions are driven by a gesture (drag, scroll), everything else is a component. Motion components have no core: each file is self-contained, wraps itself in `<MotionConfig reducedMotion="user">` (and checks `useReducedMotion` for pointer-driven motion values), and follows the same shadcn conventions. The View Transition rules below (`startTransition`, no animation library) apply to `theme`, `page` and the theme controls only.

## Rules

- **React owns the transition.** Never call `document.startViewTransition` in registry code; go through `startTransition` + `addTransitionType` so React coordinates it.
- **One class per style.** Prefix classes and keyframes with `tk-theme-<slug>` / `tk-page-<slug>`. Reference every `@keyframes` from an `animation` shorthand.
- **Reduced motion** is handled by the core CSS; styles don't repeat it.
- **shadcn conventions** in components: `"use client"`, `cn` from `@/lib/utils`, theme tokens only, `data-slot` on parts, props spread onto the root, arrow-function components, named exports.
- **Accessible controls**: real `<button type="button">`, correct ARIA (`aria-pressed`, `role="switch"`, `role="radiogroup"`), visible focus.

## Site

- Theme changes on the site go through the theme core (`ThemeTransitionProvider` in `src/routes/__root.tsx`); every `registry/*/styles/*.css` is loaded automatically.
- Docs navigation slides like pdfcn, but TanStack Router commits navigations through `useSyncExternalStore`, which React can't animate with `<ViewTransition>`. Links opt in with the router's `viewTransition={{ types: ["nav-forward" | "nav-back"] }}`, and `styles/globals.css` names `page`/`site-header`/`site-footer` only under `:active-view-transition-type(nav-forward, nav-back)`, so React's theme transitions never see those names. This is the only place the site uses a non-React view transition; registry code never does.
- `wrangler.jsonc` `main` is `src/server.ts` (markdown negotiation); deploy with `pnpm deploy`.
