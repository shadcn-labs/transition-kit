"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import {
  addTransitionType,
  startTransition,
  useEffect,
  useRef,
  useState,
  ViewTransition,
} from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";

import { useSeen } from "@/hooks/use-seen";
import { cn } from "@/lib/utils";
import { PAGE_BACK_TYPE } from "@/registry/page/page-transition";

const THEME_PREVIEW_TYPE = "theme-preview";

type Mode = "light" | "dark";

const PALETTES: Record<Mode, CSSProperties> = {
  dark: {
    "--mk-bg": "#09090b",
    "--mk-border": "#27272a",
    "--mk-fg": "#fafafa",
    "--mk-muted": "#a1a1aa",
    "--mk-subtle": "#18181b",
  } as CSSProperties,
  light: {
    "--mk-bg": "#ffffff",
    "--mk-border": "#e4e4e7",
    "--mk-fg": "#18181b",
    "--mk-muted": "#71717a",
    "--mk-subtle": "#f4f4f5",
  } as CSSProperties,
};

const SITE_PALETTE = {
  "--mk-bg": "var(--background)",
  "--mk-border": "var(--border)",
  "--mk-fg": "var(--foreground)",
  "--mk-muted": "var(--muted-foreground)",
  "--mk-subtle": "var(--muted)",
} as CSSProperties;

interface Stage {
  width: number;
  height: number;
  scale: number;
}

const useStage = () => {
  const [frameRef, seen] = useSeen();
  const [stage, setStage] = useState<Stage | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !seen) {
      return;
    }
    const measure = () => {
      const width = window.innerWidth;
      const height = Math.min(window.innerHeight, Math.round(width * 0.625));
      setStage({ height, scale: frame.clientWidth / width, width });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [frameRef, seen]);

  return { frameRef, stage };
};

const isCompact = (stage: Stage) => stage.width < 900;

const stageStyle = (stage: Stage): CSSProperties => ({
  borderRadius: 10 / stage.scale,
  height: stage.height,
  transform: `scale(${stage.scale})`,
  transformOrigin: "0 0",
  width: stage.width,
});

const PreviewFrame = ({
  frameRef,
  stage,
  hint,
  children,
}: {
  frameRef: React.RefObject<HTMLDivElement | null>;
  stage: Stage | null;
  hint: string;
  children: ReactNode;
}) => (
  <div className="flex flex-1 flex-col">
    <div className="flex flex-1 items-center px-6 pt-6">
      <div
        ref={frameRef}
        className="relative w-full overflow-hidden rounded-[10px] shadow-[0_0_0_1px_var(--border),0_8px_24px_-12px_rgb(0_0_0/0.25)]"
        style={{
          aspectRatio: stage ? `${stage.width} / ${stage.height}` : "16 / 10",
        }}
      >
        {children}
      </div>
    </div>
    <p className="text-muted-foreground px-6 pt-4 pb-4 text-center text-xs">
      {hint}
    </p>
  </div>
);

const STAGE_BUTTON =
  "absolute top-0 left-0 cursor-pointer overflow-hidden bg-(--mk-bg) text-left text-(--mk-fg) outline-none";

const Header = ({
  compact,
  action,
}: {
  compact: boolean;
  action: ReactNode;
}) => (
  <div
    className={cn(
      "flex items-center justify-between border-b border-(--mk-border)",
      compact ? "h-12 px-4" : "h-24 px-12"
    )}
  >
    <span
      className={cn(
        "flex items-center font-semibold tracking-tight",
        compact ? "gap-2 text-base" : "gap-3 text-2xl"
      )}
    >
      <span
        className={cn(
          "rounded-lg bg-(--mk-fg)",
          compact ? "size-5 rounded-md" : "size-8"
        )}
      />
      Tidewater
    </span>
    {!compact && (
      <span className="flex gap-12 text-2xl text-(--mk-muted)">
        <span>Journal</span>
        <span>Places</span>
        <span>About</span>
      </span>
    )}
    {action}
  </div>
);

const PHOTOS = [
  "coast-sunset",
  "coast-aerial",
  "coast-huts",
  "coast-white",
  "coast-harbour",
];

const photoFor = (slug: string) => {
  let sum = 0;
  for (const char of slug) {
    sum += char.codePointAt(0) ?? 0;
  }
  return `/images/motion/${PHOTOS[sum % PHOTOS.length]}.webp`;
};

const HomePage = ({ compact, photo }: { compact: boolean; photo: string }) =>
  compact ? (
    <div className="flex flex-1 flex-col justify-center gap-3 p-6">
      <span className="text-sm text-(--mk-muted)">Field notes, No. 12</span>
      <h3 className="text-3xl leading-[1.05] font-semibold tracking-tight text-balance">
        Quiet places along the coast
      </h3>
      <span className="flex gap-2 text-sm font-medium">
        <span className="rounded-full bg-(--mk-fg) px-4 py-2 text-(--mk-bg)">
          Read the story
        </span>
        <span className="rounded-full border border-(--mk-border) px-4 py-2">
          Subscribe
        </span>
      </span>
    </div>
  ) : (
    <div className="grid flex-1 grid-cols-2 gap-12 p-12">
      <div className="flex flex-col justify-center gap-6">
        <span className="text-2xl text-(--mk-muted)">Field notes, No. 12</span>
        <h3 className="text-8xl leading-[1.05] font-semibold tracking-tight text-balance">
          Quiet places along the coast
        </h3>
        <p className="max-w-xl text-3xl leading-snug text-balance text-(--mk-muted)">
          A slow guide to harbours, huts and the light that changes them.
        </p>
        <span className="flex gap-4 text-2xl font-medium">
          <span className="rounded-full bg-(--mk-fg) px-8 py-4 text-(--mk-bg)">
            Read the story
          </span>
          <span className="rounded-full border-2 border-(--mk-border) px-8 py-4">
            Subscribe
          </span>
        </span>
      </div>
      <img
        src={photo}
        alt=""
        draggable={false}
        className="size-full min-h-0 rounded-3xl object-cover"
      />
    </div>
  );

const StoryPage = ({ compact }: { compact: boolean }) => (
  <div
    className={cn(
      "flex flex-1 flex-col",
      compact ? "gap-3 p-4" : "gap-10 p-12"
    )}
  >
    <img
      src="/images/motion/coast-harbour.webp"
      alt=""
      draggable={false}
      className={cn(
        "min-h-0 w-full flex-1 object-cover",
        compact ? "rounded-xl" : "rounded-3xl"
      )}
    />
    <div className={cn("grid gap-12", !compact && "grid-cols-[1.2fr_1fr]")}>
      <h3
        className={cn(
          "leading-[1.05] font-semibold tracking-tight text-balance",
          compact ? "text-xl" : "text-7xl"
        )}
      >
        The harbour at first light
      </h3>
      {!compact && (
        <p className="text-3xl leading-snug text-(--mk-muted)">
          Boats come in before the town wakes. Nets are hung, coffee is poured,
          and for an hour the water holds the colour of the sky.
        </p>
      )}
    </div>
  </div>
);

const clickPoint = (
  event: MouseEvent<HTMLElement>,
  stage: Stage,
  fallback: Element | null
) => {
  const box = event.currentTarget.getBoundingClientRect();
  const source =
    event.detail === 0 && fallback ? fallback.getBoundingClientRect() : null;
  const clientX = source ? source.left + source.width / 2 : event.clientX;
  const clientY = source ? source.top + source.height / 2 : event.clientY;
  return {
    x: (clientX - box.left) / stage.scale,
    y: (clientY - box.top) / stage.scale,
  };
};

const writeThemeVars = (x: number, y: number, stage: Stage) => {
  const { style } = document.documentElement;
  style.setProperty("--tk-x", `${x}px`);
  style.setProperty("--tk-y", `${y}px`);
  style.setProperty("--tk-left", "0px");
  style.setProperty("--tk-top", "0px");
  style.setProperty("--tk-cx", `${stage.width / 2}px`);
  style.setProperty("--tk-cy", `${stage.height / 2}px`);
  style.setProperty(
    "--tk-r",
    `${Math.hypot(Math.max(x, stage.width - x), Math.max(y, stage.height - y))}px`
  );
};

const ThemeStylePreview = ({ slug }: { slug: string }) => {
  const { frameRef, stage } = useStage();
  const toggleRef = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<Mode>(() =>
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
      ? "dark"
      : "light"
  );

  const next = mode === "dark" ? "light" : "dark";

  return (
    <PreviewFrame
      frameRef={frameRef}
      stage={stage}
      hint="Click the page to switch its theme"
    >
      {stage && (
        <ViewTransition
          default="none"
          update={{
            [THEME_PREVIEW_TYPE]: `tk-theme tk-theme-${slug}`,
            default: "none",
          }}
        >
          <button
            type="button"
            aria-label={`Switch the preview to the ${next} theme`}
            data-mode={mode}
            onClick={(event) => {
              const { x, y } = clickPoint(event, stage, toggleRef.current);
              writeThemeVars(x, y, stage);
              startTransition(() => {
                addTransitionType(THEME_PREVIEW_TYPE);
                setMode(next);
              });
            }}
            className={cn("group/stage flex flex-col", STAGE_BUTTON)}
            style={{ ...stageStyle(stage), ...PALETTES[mode] }}
          >
            <Header
              compact={isCompact(stage)}
              action={
                <span
                  ref={toggleRef}
                  className={cn(
                    "flex items-center justify-center rounded-full border-(--mk-border) [&_svg]:size-[45%]",
                    isCompact(stage) ? "size-8 border" : "size-14 border-2"
                  )}
                >
                  <SunIcon className="group-data-[mode=dark]/stage:hidden" />
                  <MoonIcon className="hidden group-data-[mode=dark]/stage:block" />
                </span>
              }
            />
            <HomePage compact={isCompact(stage)} photo={photoFor(slug)} />
          </button>
        </ViewTransition>
      )}
    </PreviewFrame>
  );
};

const PageStylePreview = ({ slug }: { slug: string }) => {
  const { frameRef, stage } = useStage();
  const [page, setPage] = useState<"home" | "story">("home");
  const base = `tk-page tk-page-${slug}`;

  return (
    <PreviewFrame
      frameRef={frameRef}
      stage={stage}
      hint="Click the page to navigate"
    >
      {stage && (
        <button
          type="button"
          aria-label={
            page === "home"
              ? "Open the story in the preview"
              : "Go back to the home page in the preview"
          }
          onClick={() => {
            const { style } = document.documentElement;
            for (const phase of ["enter", "exit"]) {
              style.setProperty(`--tk-${phase}-cx`, `${stage.width / 2}px`);
              style.setProperty(`--tk-${phase}-cy`, `${stage.height / 2}px`);
            }
            startTransition(() => {
              if (page === "story") {
                addTransitionType(PAGE_BACK_TYPE);
              }
              setPage(page === "home" ? "story" : "home");
            });
          }}
          className={STAGE_BUTTON}
          style={{ ...stageStyle(stage), ...SITE_PALETTE }}
        >
          <ViewTransition
            key={page}
            default="none"
            enter={{
              [PAGE_BACK_TYPE]: `${base} tk-page-enter tk-page-back`,
              default: `${base} tk-page-enter`,
            }}
            exit={{
              [PAGE_BACK_TYPE]: `${base} tk-page-exit tk-page-back`,
              default: `${base} tk-page-exit`,
            }}
          >
            <div className="absolute inset-0 flex flex-col bg-(--mk-bg)">
              <Header
                compact={isCompact(stage)}
                action={
                  <span
                    className={cn(
                      "rounded-full border-(--mk-border)",
                      isCompact(stage)
                        ? "border px-3 py-1 text-sm"
                        : "border-2 px-6 py-3 text-2xl"
                    )}
                  >
                    {page === "home" ? "Journal" : "Back"}
                  </span>
                }
              />
              {page === "home" ? (
                <HomePage compact={isCompact(stage)} photo={photoFor(slug)} />
              ) : (
                <StoryPage compact={isCompact(stage)} />
              )}
            </div>
          </ViewTransition>
        </button>
      )}
    </PreviewFrame>
  );
};

/** Runs the item's real transition on a small page. */
export const TransitionStylePreview = ({ name }: { name: string }) => {
  const [group, slug = name] = name.split("/");
  return group === "page" ? (
    <PageStylePreview slug={slug} />
  ) : (
    <ThemeStylePreview slug={slug} />
  );
};
