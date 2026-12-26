"use client";

import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource/unifrakturmaguntia/latin-400.css";
import Lenis from "lenis";
import {
  MotionConfig,
  animate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PAGES, PAPER, STORIES } from "@/registry/templates/front-page/data";
import { Leaf } from "@/registry/templates/front-page/leaf";
import {
  HEADLINE,
  NAMEPLATE,
  Rules,
} from "@/registry/templates/front-page/type";

export const FOCUS =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60";
export const GUTTER = "px-4 md:px-6";
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency=".32 .5" numOctaves="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .2 0 0 0 0 .17 0 0 0 0 .12 0 0 0 .8 -.36"/></filter><rect width="360" height="360" filter="url(#f)" opacity=".5"/></svg>'
)}")`;

/** The paper brings its own palette; change it here. */
const PALETTE = {
  "--background": "#e5e1d5",
  "--border": "#a19c8f",
  "--foreground": "#191816",
  "--grain": GRAIN,
  "--muted-foreground": "#55514a",
  "--ring": "#1f3f9e",
  /** The second ink, used sparingly. */
  "--spot": "#1f3f9e",
} as React.CSSProperties;

export interface PaperLinkProps {
  "aria-current"?: "page";
  "aria-label"?: string;
  children?: React.ReactNode;
  className?: string;
  href: string;
}

interface PaperContextValue {
  /** Turns the page away once the next one is on screen. */
  arrive: () => void;
  basePath: string;
  link?: React.ComponentType<PaperLinkProps>;
  /** True until the first page turn, while the paper may still be landing. */
  opening: boolean;
}

const PaperContext = React.createContext<PaperContextValue>({
  arrive: () => null,
  basePath: "",
  opening: false,
});

export const usePaper = () => React.useContext(PaperContext);

/** Links to a page of the site, such as `work` or `work/pippa`. */
export const PaperLink = ({
  page,
  children,
  ...props
}: Omit<PaperLinkProps, "href"> & { page: string }) => {
  const { basePath, link } = usePaper();
  const href = page ? `${basePath}/${page}` : basePath || "/";
  return React.createElement(link ?? "a", { ...props, href }, children);
};

const titleOf = (page: string) => {
  const story = STORIES.find(({ id }) => page === `work/${id}`);
  if (story) {
    return story.name;
  }
  return (
    { about: "About", contact: "Small ads", work: "Work" }[page] ?? "Front page"
  );
};

/** Waits until the browser draws smoothly again, or for `limit` milliseconds. */
const settle = (limit: number) =>
  // oxlint-disable-next-line promise/avoid-new -- frames have no promise of their own
  new Promise<void>((resolve) => {
    const start = performance.now();
    let last = start;
    let smooth = 0;
    const check = () => {
      const now = performance.now();
      smooth = now - last < 34 ? smooth + 1 : 0;
      last = now;
      if (smooth > 3 || now - start > limit) {
        resolve();
      } else {
        requestAnimationFrame(check);
      }
    };
    requestAnimationFrame(check);
  });

const useSmoothScroll = () => {
  const reduced = useReducedMotion();
  const lenis = React.useRef<Lenis | null>(null);

  React.useEffect(() => {
    if (reduced) {
      return;
    }
    const scroller = new Lenis({
      allowNestedScroll: true,
      autoRaf: true,
    });
    lenis.current = scroller;
    return () => {
      scroller.destroy();
      lenis.current = null;
    };
  }, [reduced]);

  const halt = React.useCallback(() => {
    lenis.current?.stop();
    lenis.current?.start();
  }, []);
  const hold = React.useCallback(() => lenis.current?.stop(), []);

  return { halt, hold };
};

/**
 * Wraps every page. Keep it mounted between pages (a root layout), so the
 * sheet can cover the old page and turn away from the new one.
 */
export const PaperLayout = ({
  basePath = "",
  link,
  className,
  children,
  style,
  ...props
}: React.ComponentProps<"div"> & {
  /** Where the site lives, such as `/portfolio`. Empty for the root. */
  basePath?: string;
  /** Your router's link. It receives `href`; a plain `<a>` is used without it. */
  link?: React.ComponentType<PaperLinkProps>;
}) => {
  const reduced = useReducedMotion();
  const { halt, hold } = useSmoothScroll();
  const turn = useMotionValue(0);
  const [title, setTitle] = React.useState<string | null>(null);
  const [opening, setOpening] = React.useState(true);
  const covered = React.useRef(false);
  const passing = React.useRef(false);
  const giveUp = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const arrive = React.useCallback(async () => {
    halt();
    if (!covered.current) {
      return;
    }
    clearTimeout(giveUp.current ?? 0);
    await settle(1200);
    await animate(turn, 2, { duration: 0.8, ease: [0.5, 0, 0.3, 1] });
    covered.current = false;
    setTitle(null);
  }, [halt, turn]);

  React.useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        arrive();
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pageshow", onShow);
      clearTimeout(giveUp.current ?? 0);
    };
  }, [arrive]);

  /** Holds a link click until the sheet is down, then clicks it again for real. */
  const onClickCapture = async (event: React.MouseEvent<HTMLDivElement>) => {
    if (passing.current) {
      return;
    }
    if (!covered.current) {
      halt();
    }
    const anchor = event.target instanceof Element && event.target.closest("a");
    if (
      !anchor ||
      anchor.target ||
      anchor.origin !== window.location.origin ||
      anchor.pathname === window.location.pathname ||
      !`${anchor.pathname}/`.startsWith(`${basePath}/`) ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    if (reduced) {
      setOpening(false);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (covered.current) {
      return;
    }
    covered.current = true;
    hold();
    turn.set(0);
    setTitle(
      titleOf(
        anchor.pathname.slice(basePath.length).replaceAll(/^\/|\/$/gu, "")
      )
    );
    await settle(300);
    await animate(turn, 1, { duration: 0.8, ease: [0.5, 0, 0.3, 1] });
    setOpening(false);
    giveUp.current = setTimeout(arrive, 4000);
    passing.current = true;
    anchor.click();
    passing.current = false;
  };

  const context = React.useMemo(
    () => ({ arrive, basePath, link, opening }),
    [arrive, basePath, link, opening]
  );

  return (
    <PaperContext value={context}>
      <MotionConfig reducedMotion="user">
        <div
          data-slot="front-page"
          lang="en"
          onClickCapture={onClickCapture}
          style={{ ...PALETTE, ...style }}
          className={cn(
            "bg-background text-foreground flex min-h-svh flex-col overflow-x-clip [background-image:var(--grain)] font-[Newsreader_Variable,serif] text-lg leading-snug",
            className
          )}
          {...props}
        >
          {children}
          {title && (
            <div
              aria-hidden
              className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
            >
              <Leaf title={title} turn={turn} />
            </div>
          )}
        </div>
      </MotionConfig>
    </PaperContext>
  );
};

const NAV = [
  { label: "Front page", page: "" },
  { label: "Work", page: "work", sheet: PAGES.work },
  { label: "About", page: "about", sheet: PAGES.about },
  { label: "Small ads", page: "contact", sheet: PAGES.contact },
];

const noChange = () => () => null;
const today = () =>
  new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    weekday: "long",
    year: "numeric",
  });

/** The reader's date. Empty in the server's HTML, which can't know it. */
const Today = () => (
  <span suppressHydrationWarning>
    {React.useSyncExternalStore(noChange, today, () => "Today")}
  </span>
);

const Ear = ({
  children,
  className,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  title: string;
}) => (
  <div
    className={cn(
      "border-foreground w-44 border p-2.5 text-center text-base leading-tight max-lg:hidden",
      className
    )}
  >
    <p className="font-bold">{title}</p>
    <p>{children}</p>
  </div>
);

export const Header = ({
  current,
  front = false,
}: {
  /** The page in the navigation this one belongs to. */
  current?: string;
  /** The full nameplate, for the front page. */
  front?: boolean;
}) => {
  const { arrive } = usePaper();

  React.useEffect(() => {
    arrive();
  }, [arrive]);

  return (
    <header className={cn("pt-3 md:pt-4", GUTTER)}>
      <div
        className={cn(
          "flex items-center justify-center gap-6",
          front ? "pb-3 md:pb-4 lg:justify-between" : "pb-2"
        )}
      >
        {front && (
          <Ear title="Weather">
            Dry until lunch. Scattered revisions after two.
          </Ear>
        )}
        <PaperLink
          page=""
          className={cn(
            NAMEPLATE,
            "whitespace-nowrap",
            front
              ? "text-[clamp(2.75rem,8.6vw,8.5rem)]"
              : "text-4xl md:text-5xl",
            FOCUS
          )}
        >
          {PAPER.name}
        </PaperLink>
        {front && (
          <Ear title="One desk free">
            The next client can sit down in March.
          </Ear>
        )}
      </div>
      <Rules />
      <div className="flex justify-between gap-4 py-1.5 text-base leading-tight">
        <span>
          {PAPER.city}, {PAPER.edition}
        </span>
        <Today />
        <span className="max-sm:hidden">Free, take one</span>
      </div>
      <nav
        aria-label="Sections"
        className="border-foreground flex justify-between gap-4 border-y py-1.5 leading-tight sm:justify-center sm:gap-10"
      >
        {NAV.map(({ label, page, sheet }) => (
          <PaperLink
            key={label}
            page={page}
            aria-current={
              current === page || (front && !page) ? "page" : undefined
            }
            className={cn(
              "whitespace-nowrap underline-offset-4 hover:underline",
              (current === page || (front && !page)) && "font-bold",
              FOCUS
            )}
          >
            {label}
            {sheet && <span className="max-md:hidden">, page {sheet}</span>}
          </PaperLink>
        ))}
      </nav>
    </header>
  );
};

export const Footer = ({
  action,
  page,
  title,
}: {
  action: string;
  page: string;
  title: string;
}) => (
  <footer className={cn("mt-auto pt-14 pb-5 md:pt-20", GUTTER)}>
    <Rules />
    <div className="grid items-end gap-x-8 gap-y-6 py-6 md:grid-cols-[1fr_auto]">
      <div>
        <p className={cn(HEADLINE, "max-w-4xl text-4xl md:text-6xl")}>
          {title}
        </p>
        <PaperLink
          page={page}
          className={cn(
            "bg-foreground text-background mt-5 inline-block px-4 py-2 font-semibold transition-colors hover:bg-[var(--spot)]",
            FOCUS
          )}
        >
          {action}
        </PaperLink>
      </div>
      <address className="flex flex-col text-base leading-snug not-italic md:text-right">
        <a
          href={`mailto:${PAPER.email}`}
          className={cn("underline-offset-4 hover:underline", FOCUS)}
        >
          {PAPER.email}
        </a>
        <span>{PAPER.phone}</span>
        <span>{PAPER.city}</span>
      </address>
    </div>
    <Rules flip />
    <p className="flex flex-wrap items-baseline justify-between gap-x-6 pt-3 text-base">
      <span className={cn(NAMEPLATE, "text-2xl")}>{PAPER.name}</span>
      <span>Printed on recycled pixels. Please pass it on.</span>
    </p>
  </footer>
);
