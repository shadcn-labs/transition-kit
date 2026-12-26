"use client";

import "@fontsource-variable/doto/wght.css";
import Lenis from "lenis";
import { ArrowUpRightIcon } from "lucide-react";
import {
  MotionConfig,
  animate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PERSON } from "@/registry/templates/dev-portfolio/data";
import { Sweep } from "@/registry/templates/dev-portfolio/sweep";
import { Wall } from "@/registry/templates/dev-portfolio/wall";
import { ThemeToggleButton } from "@/registry/ui/theme-toggle-button";

export const SPRING = { bounce: 0.1, duration: 0.55, type: "spring" } as const;
export const FOCUS =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
export const DISPLAY =
  "[font-family:'Doto_Variable',monospace] font-black tracking-[-0.06em]";
export const WRAP = "mx-auto w-full max-w-6xl px-4 sm:px-8";
export const BUTTON =
  "bg-muted hover:bg-foreground hover:text-background inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 font-medium whitespace-nowrap transition-colors";
export const PRIMARY =
  "inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-[var(--commit)] px-4 font-medium whitespace-nowrap text-[var(--on-commit)] transition-opacity hover:opacity-85";
/** The greens of a contribution graph; change them here. */
const PALETTE = cn(
  "[--cell-0:#ebedf0] [--cell-1:#9be9a8] [--cell-2:#40c463] [--cell-3:#30a14e] [--cell-4:#216e39] [--commit:#1a7f37] [--on-commit:#ffffff]",
  "dark:[--cell-0:#1c2128] dark:[--cell-1:#0e4429] dark:[--cell-2:#006d32] dark:[--cell-3:#26a641] dark:[--cell-4:#39d353] dark:[--commit:#39d353] dark:[--on-commit:#04260f]"
);

export interface DevLinkProps {
  "aria-current"?: "page";
  "aria-label"?: string;
  children?: React.ReactNode;
  className?: string;
  href: string;
}

interface DevContextValue {
  /** Clears the squares once the next page is on screen. */
  arrive: () => void;
  basePath: string;
  link?: React.ComponentType<DevLinkProps>;
}

const DevContext = React.createContext<DevContextValue>({
  arrive: () => null,
  basePath: "",
});

/** Links to a page of the site, such as `projects` or `projects/meridian`. */
export const DevLink = ({
  page,
  children,
  ...props
}: Omit<DevLinkProps, "href"> & { page: string }) => {
  const { basePath, link } = React.useContext(DevContext);
  const href = page ? `${basePath}/${page}` : basePath || "/";
  return React.createElement(link ?? "a", { ...props, href }, children);
};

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
      // The gallery's viewer locks the page this way, which Lenis would scroll past.
      virtualScroll: () => document.documentElement.style.overflow !== "hidden",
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
 * squares can cover the old page and clear from the new one.
 */
export const DevLayout = ({
  basePath = "",
  link,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  /** Where the site lives, such as `/portfolio`. Empty for the root. */
  basePath?: string;
  /** Your router's link. It receives `href`; a plain `<a>` is used without it. */
  link?: React.ComponentType<DevLinkProps>;
}) => {
  const reduced = useReducedMotion();
  const { halt, hold } = useSmoothScroll();
  const turn = useMotionValue(0);
  const [origin, setOrigin] = React.useState<{ x: number; y: number } | null>(
    null
  );
  const covered = React.useRef(false);
  const passing = React.useRef(false);
  const giveUp = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const arrive = React.useCallback(async () => {
    halt();
    if (!covered.current) {
      return;
    }
    clearTimeout(giveUp.current ?? 0);
    await animate(turn, 2, { delay: 0.1, duration: 0.6, ease: "easeInOut" });
    covered.current = false;
    setOrigin(null);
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

  /** Holds a link click until the page is covered, then clicks it again for real. */
  const onClickCapture = async (event: React.MouseEvent<HTMLDivElement>) => {
    if (passing.current || reduced) {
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
    event.preventDefault();
    event.stopPropagation();
    if (covered.current) {
      return;
    }
    covered.current = true;
    hold();
    turn.set(0);
    const box = anchor.getBoundingClientRect();
    setOrigin(
      event.detail
        ? { x: event.clientX, y: event.clientY }
        : { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    );
    await animate(turn, 1, { duration: 0.55, ease: "easeInOut" });
    giveUp.current = setTimeout(arrive, 4000);
    passing.current = true;
    anchor.click();
    passing.current = false;
  };

  const context = React.useMemo(
    () => ({ arrive, basePath, link }),
    [arrive, basePath, link]
  );

  return (
    <DevContext value={context}>
      <MotionConfig reducedMotion="user" transition={SPRING}>
        <div
          data-slot="dev-portfolio"
          onClickCapture={onClickCapture}
          className={cn(
            PALETTE,
            "bg-background text-foreground flex min-h-svh flex-col overflow-x-clip",
            className
          )}
          {...props}
        >
          {children}
          {origin && <Sweep origin={origin} turn={turn} />}
        </div>
      </MotionConfig>
    </DevContext>
  );
};

const MARK = ["--cell-2", "--cell-4", "--cell-1", "--cell-3"];

const NAV = [
  { label: "Projects", page: "projects" },
  { label: "Gallery", page: "gallery" },
];

export const Header = ({
  current,
}: {
  /** The page in the navigation this one belongs to. */
  current?: string;
}) => {
  const { arrive } = React.useContext(DevContext);
  React.useEffect(() => {
    arrive();
  }, [arrive]);

  return (
    <header className="bg-background/85 sticky top-0 z-20 backdrop-blur-md">
      <div className={cn(WRAP, "flex h-16 items-center justify-between")}>
        <DevLink
          page=""
          className={cn(
            "group flex items-center gap-2.5 rounded-sm text-lg font-semibold tracking-tight",
            FOCUS
          )}
        >
          <span aria-hidden className="grid grid-cols-2 gap-0.5">
            {MARK.map((cell) => (
              <span
                key={cell}
                style={{ backgroundColor: `var(${cell})` }}
                className="size-2 rounded-[2px] transition-transform duration-300 group-hover:rotate-90"
              />
            ))}
          </span>
          {PERSON.short}
        </DevLink>
        <nav aria-label="Main" className="flex items-center gap-4 sm:gap-7">
          {NAV.map(({ label, page }) => (
            <DevLink
              key={page}
              page={page}
              aria-current={current === page ? "page" : undefined}
              className={cn(
                "text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground flex items-center gap-1.5 rounded-sm font-medium transition-colors",
                FOCUS
              )}
            >
              {current === page && (
                <span
                  aria-hidden
                  className="size-2 rounded-[2px] bg-[var(--commit)]"
                />
              )}
              {label}
            </DevLink>
          ))}
          <ThemeToggleButton className="border-transparent" />
        </nav>
      </div>
    </header>
  );
};

export const Title = ({
  as: Tag = "h2",
  children,
  title,
}: {
  as?: "h1" | "h2";
  children: React.ReactNode;
  title: string;
}) => (
  <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
    <Tag
      className={cn(
        Tag === "h1"
          ? cn(DISPLAY, "text-[clamp(3.5rem,11vw,8.5rem)] leading-[0.85]")
          : "text-3xl font-semibold tracking-[-0.035em] sm:text-4xl"
      )}
    >
      {title}
    </Tag>
    <p className="text-muted-foreground max-w-sm text-pretty">{children}</p>
  </div>
);

export const Footer = () => (
  <footer className={cn(WRAP, "mt-auto pt-28 pb-24 sm:pt-40")}>
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
      <p className="max-w-xl text-4xl leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-6xl">
        Have something to build?
      </p>
      <a
        href={`mailto:${PERSON.email}`}
        className={cn(PRIMARY, "group", FOCUS)}
      >
        Email me
        <ArrowUpRightIcon
          aria-hidden
          className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </a>
    </div>
    <Wall />
  </footer>
);
