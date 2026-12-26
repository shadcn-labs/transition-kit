"use client";

import Lenis from "lenis";
import { MotionConfig, useReducedMotion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { PERSON } from "@/registry/templates/linework/data";
import { ThemeToggleButton } from "@/registry/ui/theme-toggle-button";

export const FOCUS =
  "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
export const CELL = "px-4 sm:px-8";
export const HEADING = "font-normal tracking-[-0.035em] text-balance";
const RAIL = "relative mx-auto w-full max-w-4xl";

export interface LineLinkProps {
  "aria-current"?: "page";
  "aria-label"?: string;
  children?: React.ReactNode;
  className?: string;
  href: string;
}

interface LineContextValue {
  /** Stops the scroll glide, so a new page starts still. */
  arrive: () => void;
  basePath: string;
  link?: React.ComponentType<LineLinkProps>;
}

const LineContext = React.createContext<LineContextValue>({
  arrive: () => null,
  basePath: "",
});

/** Links to a page of the site, such as `work` or `work/nudge`. */
export const PageLink = ({
  page,
  children,
  ...props
}: Omit<LineLinkProps, "href"> & { page: string }) => {
  const { basePath, link } = React.useContext(LineContext);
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
  return halt;
};

/** Wraps every page. Keep it mounted between pages, as a root layout. */
export const LineLayout = ({
  basePath = "",
  link,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  /** Where the site lives, such as `/portfolio`. Empty for the root. */
  basePath?: string;
  /** Your router's link. It receives `href`; a plain `<a>` is used without it. */
  link?: React.ComponentType<LineLinkProps>;
}) => {
  const arrive = useSmoothScroll();
  const context = React.useMemo(
    () => ({ arrive, basePath, link }),
    [arrive, basePath, link]
  );

  return (
    <LineContext value={context}>
      <MotionConfig reducedMotion="user">
        <div
          data-slot="linework"
          onClickCapture={arrive}
          className={cn(
            "bg-background text-foreground flex min-h-svh flex-col",
            className
          )}
          {...props}
        >
          {children}
        </div>
      </MotionConfig>
    </LineContext>
  );
};

/** A row of the page between the two rails, with a line across the whole screen under it. */
export const Row = ({
  children,
  className,
  ...props
}: React.ComponentProps<"section">) => (
  <div className="border-border border-b">
    <section
      className={cn(RAIL, "border-border border-x", className)}
      {...props}
    >
      {children}
    </section>
  </div>
);

export const Title = ({
  as: Tag = "h2",
  children,
  title,
}: {
  as?: "h1" | "h2";
  children: React.ReactNode;
  title: string;
}) => (
  <Row className="sm:divide-border grid sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] sm:divide-x">
    <Tag
      className={cn(
        CELL,
        HEADING,
        "pt-10 pb-2 sm:py-9",
        Tag === "h1" ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"
      )}
    >
      {title}
    </Tag>
    <p
      className={cn(
        CELL,
        "text-muted-foreground flex items-end pb-10 text-pretty sm:py-9"
      )}
    >
      {children}
    </p>
  </Row>
);

const NAV = [
  { label: "Work", page: "work" },
  { label: "Notes", page: "notes" },
];

export const Header = ({
  current,
}: {
  /** The page in the navigation this one belongs to. */
  current?: string;
}) => {
  const { arrive } = React.useContext(LineContext);

  React.useEffect(() => {
    arrive();
  }, [arrive]);

  return (
    <header className="bg-background/90 border-border sticky top-0 z-20 border-b backdrop-blur-md">
      <div
        className={cn(
          RAIL,
          "border-border divide-border flex h-14 items-stretch divide-x border-x"
        )}
      >
        <PageLink
          page=""
          className={cn(CELL, "flex items-center font-medium", FOCUS)}
        >
          {PERSON.name}
        </PageLink>
        <nav
          aria-label="Main"
          className="divide-border border-border flex flex-1 divide-x"
        >
          {NAV.map(({ label, page }) => (
            <PageLink
              key={page}
              page={page}
              aria-current={current === page ? "page" : undefined}
              className={cn(
                "text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground relative flex items-center px-4 transition-colors last:border-r last:border-border sm:px-6",
                FOCUS
              )}
            >
              {label}
              {current === page && (
                <span
                  aria-hidden
                  className="bg-foreground absolute inset-x-0 -bottom-px h-px"
                />
              )}
            </PageLink>
          ))}
        </nav>
        <ThemeToggleButton className="h-full w-14 rounded-none border-y-0 border-r-0 border-l-0 bg-transparent dark:bg-transparent" />
      </div>
    </header>
  );
};

export const Footer = () => (
  <footer className={cn(RAIL, "border-border flex-1 border-x")}>
    <div
      className={cn(
        CELL,
        "flex flex-wrap items-center justify-between gap-x-8 gap-y-5 pt-14 pb-28"
      )}
    >
      <p className={cn(HEADING, "text-2xl sm:text-3xl")}>
        Have something in mind?
      </p>
      <a
        href={`mailto:${PERSON.email}`}
        className={cn(
          "bg-foreground text-background inline-flex h-10 items-center rounded-lg px-4 font-medium transition-opacity hover:opacity-85",
          FOCUS
        )}
      >
        Email me
      </a>
    </div>
  </footer>
);
