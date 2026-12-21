# @transition-kit/cli

Add [transition-kit](https://transition-kit.space) components, theme transitions and page transitions to any React project. No shadcn CLI or `components.json` needed.

Requirements: React with Tailwind CSS (components are styled with Tailwind classes). Motion components work on React 19; theme and page transitions use React 19.3's `<ViewTransition>` and `addTransitionType`, so they need React 19.3 or newer.

```bash
npx @transition-kit/cli add select
npx @transition-kit/cli add theme-transition theme/circle-reveal
npx @transition-kit/cli add page-transition page/blur
npx @transition-kit/cli list
```

`add` copies each item and the items it depends on into your project. Components go to `components/motion/`; cores and theme controls go to `components/transitions/`. It rewrites imports to your path alias, adds the `cn()` helper if it's missing, appends transition CSS to your global stylesheet and installs missing packages with your package manager. Re-running it is safe: edited files are kept unless you pass `--overwrite`.

| Option             | Description                                                                                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cwd <path>`     | Project directory (default: current directory)                                                                                                        |
| `--css <path>`     | Stylesheet that receives transition CSS (default: detected)                                                                                           |
| `--overwrite`      | Replace transition-kit files and CSS blocks that differ from the registry. shadcn/ui primitives you already have (such as `input`) are never replaced |
| `--dry-run`        | Show what would change without writing or installing anything                                                                                         |
| `--no-install`     | Write files but skip installing packages                                                                                                              |
| `--registry <url>` | Registry base URL (default: `https://transition-kit.space/r`)                                                                                         |

Pro components read your key from `TRANSITION_KIT_API_KEY`, in the environment or in `.env.local` / `.env`. The key is only sent to transition-kit.space.

Docs: https://transition-kit.space/docs/cli

## License

MIT
