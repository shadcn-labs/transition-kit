"use client";

import Lenis from "lenis";
import { ArrowUpRightIcon } from "lucide-react";
import {
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { STUDIO } from "@/registry/templates/architecture-studio/data";

export const EASE = [0.2, 0.8, 0.2, 1] as const;
export const SPRING = { bounce: 0, duration: 0.6, type: "spring" } as const;
export const FOCUS =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
export const GUTTER = "px-4 md:px-8";
export const TITLE =
  "text-[clamp(3.25rem,12vw,12rem)] leading-[0.84] font-medium tracking-[-0.065em]";
export const HEADING =
  "text-3xl leading-[1.05] font-medium tracking-[-0.04em] text-balance md:text-5xl";

/** The site brings its own palette; change it here. */
const PALETTE = {
  "--background": "#e9ebe6",
  "--border": "#c9cec5",
  "--foreground": "#142019",
  "--muted": "#dadfd6",
  "--muted-foreground": "#56635a",
  "--pencil": "#cf4326",
  "--ring": "#142019",
} as React.CSSProperties;

export interface StudioLinkProps {
  "aria-current"?: "page";
  "aria-label"?: string;
  children?: React.ReactNode;
  className?: string;
  href: string;
}

interface StudioContextValue {
  /** Rolls the paper away once the next page is on screen. */
  arrive: () => void;
  basePath: string;
  link?: React.ComponentType<StudioLinkProps>;
}

const StudioContext = React.createContext<StudioContextValue>({
  arrive: () => null,
  basePath: "",
});

/** Links to a page of the site, such as `projects` or `projects/villa-sal`. */
export const StudioLink = ({
  page,
  children,
  ...props
}: Omit<StudioLinkProps, "href"> & { page: string }) => {
  const { basePath, link } = React.useContext(StudioContext);
  const href = page ? `${basePath}/${page}` : basePath || "/";
  return React.createElement(link ?? "a", { ...props, href }, children);
};

const PLAN = [
  "M20 18H78V44H54V82H20Z",
  "M23 21H75V41H51V79H23Z",
  "M44 18V44 M20 52H40 M46 52H54",
  "M40 52A6 6 0 0 1 46 58",
  "M58 44V32H75",
];

/** The roll of paper: open from 0 to 1, rolled up again from 1 to 2. */
const PaperRoll = ({ turn }: { turn: MotionValue<number> }) => {
  const clipPath = useTransform(turn, (value) =>
    value <= 1
      ? `inset(0% 0% 0% ${(1 - value) * 100}%)`
      : `inset(0% ${(value - 1) * 100}% 0% 0%)`
  );
  const left = useTransform(turn, (value) =>
    value <= 1 ? `${(1 - value) * 100}%` : `${(2 - value) * 100}%`
  );
  const opacity = useTransform(turn, [0, 0.04, 1.96, 2], [0, 1, 1, 0]);
  const drawn = useTransform(turn, [0.25, 1], [0, 1]);

  return (
    <>
      <motion.div
        style={{ clipPath }}
        className="absolute inset-0 bg-[#f4f5f1]"
      >
        <div className="absolute inset-0 [background-image:linear-gradient(#142019_1px,transparent_1px),linear-gradient(90deg,#142019_1px,transparent_1px)] bg-[size:2.5rem_2.5rem] opacity-[0.07]" />
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 m-auto size-[min(72vw,72svh)]"
          fill="none"
          stroke="#142019"
          strokeWidth={0.5}
        >
          {PLAN.map((path) => (
            <motion.path key={path} d={path} style={{ pathLength: drawn }} />
          ))}
          <motion.path
            d="M20 12H78 M20 10V14 M78 10V14"
            stroke="#cf4326"
            style={{ pathLength: drawn }}
          />
        </svg>
      </motion.div>
      <motion.div
        style={{ left, opacity }}
        className="absolute inset-y-0 w-14 -translate-x-1/2 bg-[linear-gradient(90deg,#b9beb4,#fbfcf9_35%,#e4e7df_65%,#9aa296)] shadow-[0_0_40px_rgb(20_32_25/0.35)]"
      />
    </>
  );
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
 * paper can cover the old page and roll off the new one.
 */
export const StudioLayout = ({
  basePath = "",
  link,
  className,
  children,
  style,
  ...props
}: React.ComponentProps<"div"> & {
  /** Where the site lives, such as `/studio`. Empty for the root. */
  basePath?: string;
  /** Your router's link. It receives `href`; a plain `<a>` is used without it. */
  link?: React.ComponentType<StudioLinkProps>;
}) => {
  const reduced = useReducedMotion();
  const { halt, hold } = useSmoothScroll();
  const turn = useMotionValue(0);
  const [covering, setCovering] = React.useState(false);
  const covered = React.useRef(false);
  const passing = React.useRef(false);
  const giveUp = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const arrive = React.useCallback(async () => {
    halt();
    if (!covered.current) {
      return;
    }
    clearTimeout(giveUp.current ?? 0);
    await animate(turn, 2, {
      delay: 0.12,
      duration: 0.75,
      ease: [0.6, 0, 0.2, 1],
    });
    covered.current = false;
    setCovering(false);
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

  /** Holds a link click until the paper is out, then clicks it again for real. */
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
    setCovering(true);
    await animate(turn, 1, { duration: 0.65, ease: [0.5, 0, 0.2, 1] });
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
    <StudioContext value={context}>
      <MotionConfig reducedMotion="user" transition={SPRING}>
        <div
          data-slot="architecture-studio"
          onClickCapture={onClickCapture}
          style={{ ...PALETTE, ...style }}
          className={cn(
            "bg-background text-foreground flex min-h-svh flex-col overflow-x-clip",
            className
          )}
          {...props}
        >
          {children}
          {covering && (
            <div
              aria-hidden
              className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
            >
              <PaperRoll turn={turn} />
            </div>
          )}
        </div>
      </MotionConfig>
    </StudioContext>
  );
};

const NAV = [
  { label: "Projects", page: "projects" },
  { label: "Studio", page: "studio" },
  { label: "Services", page: "services" },
];

export const Header = ({
  current,
  light = false,
}: {
  /** The page in the navigation this one belongs to. */
  current?: string;
  /** White, for use over a photo. */
  light?: boolean;
}) => {
  const { arrive } = React.useContext(StudioContext);

  React.useEffect(() => {
    arrive();
  }, [arrive]);

  return (
    <header
      className={cn(
        "flex items-center justify-between gap-4 pt-5 text-sm",
        GUTTER
      )}
    >
      <nav aria-label="Studio" className="flex gap-4 md:gap-7">
        {!light && (
          <StudioLink
            page=""
            className={cn("rounded-sm font-medium max-sm:sr-only", FOCUS)}
          >
            {STUDIO.name}
          </StudioLink>
        )}
        {NAV.map(({ label, page }) => (
          <StudioLink
            key={page}
            page={page}
            aria-current={current === page ? "page" : undefined}
            className={cn(
              "rounded-sm underline-offset-4 hover:underline aria-[current=page]:underline",
              light && "focus-visible:ring-white/70",
              FOCUS
            )}
          >
            {label}
          </StudioLink>
        ))}
      </nav>
      <StudioLink
        page="contact"
        aria-current={current === "contact" ? "page" : undefined}
        className={cn(
          "rounded-full px-4 py-2 font-medium whitespace-nowrap transition-opacity hover:opacity-85",
          light
            ? "bg-white text-[#142019] focus-visible:ring-white/70"
            : "bg-foreground text-background",
          FOCUS
        )}
      >
        Start a project
      </StudioLink>
    </header>
  );
};

const Letter = ({
  children,
  index,
  progress,
}: {
  children: string;
  index: number;
  progress: MotionValue<number>;
}) => {
  const from = 0.2 + index * 0.08;
  const y = useTransform(progress, [from, from + 0.35], ["100%", "0%"]);
  return (
    <motion.span
      style={{ y }}
      className="inline-block motion-reduce:!transform-none"
    >
      {children}
    </motion.span>
  );
};

/** The name, letter by letter, standing on the bottom edge. */
export const Signature = () => {
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    offset: ["start end", "end end"],
    target: ref,
  });
  return (
    <div
      ref={ref}
      aria-hidden
      className="h-[22vw] overflow-hidden text-[34vw] leading-[0.76] font-medium tracking-[-0.07em] select-none"
    >
      {[...STUDIO.name].map((letter, index) => (
        <Letter
          // oxlint-disable-next-line react/no-array-index-key -- fixed text, letters repeat
          key={index}
          index={index}
          progress={scrollYProgress}
        >
          {letter}
        </Letter>
      ))}
    </div>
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
  <footer className={cn("mt-auto overflow-hidden pt-24 md:pt-36", GUTTER)}>
    <div className="grid gap-x-8 gap-y-14 pb-16 md:grid-cols-12 md:pb-24">
      <div className="md:col-span-8">
        <h2 className="text-[clamp(2.25rem,6.4vw,6.5rem)] leading-[0.98] font-medium tracking-[-0.055em] text-balance">
          {title}
        </h2>
        <StudioLink
          page={page}
          className={cn(
            "group bg-foreground text-background mt-10 inline-flex items-center gap-2 rounded-full py-3 pr-4 pl-5 font-medium transition-opacity hover:opacity-85",
            FOCUS
          )}
        >
          {action}
          <ArrowUpRightIcon
            aria-hidden
            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </StudioLink>
      </div>
      <address className="flex flex-col gap-1 text-sm not-italic md:col-span-4 md:items-end md:text-right">
        <a
          href={`mailto:${STUDIO.email}`}
          className={cn("rounded-sm hover:underline", FOCUS)}
        >
          {STUDIO.email}
        </a>
        <span>{STUDIO.phone}</span>
        <span className="text-muted-foreground mt-4">
          {STUDIO.address}
          <br />
          {STUDIO.hours}
        </span>
      </address>
    </div>
    <Signature />
  </footer>
);
