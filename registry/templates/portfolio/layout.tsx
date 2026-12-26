"use client";

import Lenis from "lenis";
import {
  MotionConfig,
  animate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PERSON } from "@/registry/templates/portfolio/data";
import { Tide } from "@/registry/templates/portfolio/tide";

export const SPRING = { bounce: 0.12, duration: 0.7, type: "spring" } as const;
export const EASE = [0.2, 0.8, 0.2, 1] as const;
export const FOCUS =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
export const DISPLAY =
  "text-[clamp(2.4rem,9.6vw,11rem)] leading-[0.96] font-medium tracking-[-0.055em]";

export interface PortfolioLinkProps {
  "aria-current"?: "page";
  "aria-label"?: string;
  children?: React.ReactNode;
  className?: string;
  href: string;
}

interface PortfolioContextValue {
  /** Lets the water out once the next page is on screen. */
  arrive: () => void;
  basePath: string;
  link?: React.ComponentType<PortfolioLinkProps>;
}

const PortfolioContext = React.createContext<PortfolioContextValue>({
  arrive: () => null,
  basePath: "",
});

/** Links to a page of the portfolio, such as `work` or `work/off-season`. */
export const PortfolioLink = ({
  page,
  children,
  ...props
}: Omit<PortfolioLinkProps, "href"> & { page: string }) => {
  const { basePath, link } = React.useContext(PortfolioContext);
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
      // The lightbox locks the page this way, which Lenis would scroll past.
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
 * Wraps every page. Keep it mounted between pages (a root layout), so the tide
 * can cover the old page and drain off the new one.
 */
export const PortfolioLayout = ({
  basePath = "",
  link,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  /** Where the portfolio lives, such as `/portfolio`. Empty for the site root. */
  basePath?: string;
  /** Your router's link. It receives `href`; a plain `<a>` is used without it. */
  link?: React.ComponentType<PortfolioLinkProps>;
}) => {
  const reduced = useReducedMotion();
  const { halt, hold } = useSmoothScroll();
  const rise = useMotionValue(0);
  const [washing, setWashing] = React.useState(false);
  const raised = React.useRef(false);
  const passing = React.useRef(false);
  const giveUp = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const arrive = React.useCallback(async () => {
    halt();
    if (!raised.current) {
      return;
    }
    clearTimeout(giveUp.current ?? 0);
    await animate(rise, 0, {
      delay: 0.1,
      duration: 0.95,
      ease: [0.6, 0, 0.2, 1],
    });
    raised.current = false;
    setWashing(false);
  }, [halt, rise]);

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

  /** Holds a link click until the water is up, then clicks it again for real. */
  const onClickCapture = async (event: React.MouseEvent<HTMLDivElement>) => {
    if (passing.current || reduced) {
      return;
    }
    if (!raised.current) {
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
    if (raised.current) {
      return;
    }
    raised.current = true;
    hold();
    setWashing(true);
    await animate(rise, 1, { duration: 0.6, ease: [0.5, 0, 0.3, 1] });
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
    <PortfolioContext value={context}>
      <MotionConfig reducedMotion="user" transition={SPRING}>
        <div
          data-slot="portfolio"
          onClickCapture={onClickCapture}
          className={cn(
            "bg-background text-foreground flex min-h-svh flex-col overflow-x-clip",
            className
          )}
          {...props}
        >
          {children}
          <div
            aria-hidden
            className={cn(
              "pointer-events-none fixed inset-0 z-30",
              !washing && "hidden"
            )}
          >
            <Tide level={1.15} rise={rise} />
          </div>
        </div>
      </MotionConfig>
    </PortfolioContext>
  );
};

export const LocalTime = () => {
  const [time, setTime] = React.useState("");

  React.useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: PERSON.timeZone,
    });
    const tick = () => setTime(format.format(new Date()));
    tick();
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="tabular-nums">
      {PERSON.city} {time}
    </span>
  );
};

const NAV = [
  { label: "Work", page: "work" },
  { label: "About", page: "about" },
  { label: "Contact", page: "contact" },
];

export const Header = ({
  current,
  intro = false,
}: {
  /** The page in the navigation this one belongs to. */
  current?: string;
  intro?: boolean;
}) => {
  const { arrive } = React.useContext(PortfolioContext);

  React.useEffect(() => {
    arrive();
  }, [arrive]);

  return (
    <header className="grid grid-cols-2 gap-x-4 gap-y-6 px-4 pt-5 text-sm leading-snug md:grid-cols-12 md:px-6">
      <PortfolioLink
        page=""
        className={cn("w-fit rounded-sm font-medium md:col-span-3", FOCUS)}
      >
        {PERSON.name}
      </PortfolioLink>
      {intro && (
        <p className="order-last col-span-2 max-w-sm md:order-none md:col-span-4">
          {PERSON.intro}
        </p>
      )}
      <div
        className={cn(
          "text-muted-foreground hidden md:col-span-3 md:block",
          !intro && "md:col-start-8"
        )}
      >
        <LocalTime />
      </div>
      <nav
        aria-label="Portfolio"
        className="flex justify-end gap-4 md:col-span-2 md:gap-5"
      >
        {NAV.map(({ label, page }) => (
          <PortfolioLink
            key={page}
            page={page}
            aria-current={current === page ? "page" : undefined}
            className={cn(
              "text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground rounded-sm transition-colors",
              FOCUS
            )}
          >
            {label}
          </PortfolioLink>
        ))}
      </nav>
    </header>
  );
};
