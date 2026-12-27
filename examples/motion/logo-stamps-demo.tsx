"use client";

import { useRef } from "react";
import type { ReactNode } from "react";

import { LogoStamps } from "@/registry/motion/logo-stamps";
import type { LogoStampsItem } from "@/registry/motion/logo-stamps";

const Brand = ({
  children,
  className = "",
  mark,
}: {
  children: ReactNode;
  className?: string;
  mark?: ReactNode;
}) => (
  <span
    className={`flex items-center gap-[0.4em] leading-none whitespace-nowrap ${className}`}
  >
    {mark ? (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="size-[1.35em] shrink-0"
      >
        {mark}
      </svg>
    ) : null}
    <span>{children}</span>
  </span>
);

const CLIENTS: LogoStampsItem[] = [
  {
    logo: (
      <Brand
        className="font-semibold tracking-tight"
        mark={<path d="M1 21 9 5l4.2 8.2L15.5 9 23 21Z" />}
      >
        Northpeak
      </Brand>
    ),
    name: "Northpeak",
    result: "Northpeak sets a new climbing wall in a morning, not a weekend.",
    shape: "box",
  },
  {
    logo: (
      <Brand className="font-serif text-[1.15em] italic">Halden & Rye</Brand>
    ),
    name: "Halden & Rye",
    result: "Halden & Rye bakes to order and throws away 40% less bread.",
    shape: "oval",
  },
  {
    logo: (
      <Brand
        className="font-medium"
        mark={<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7Z" />}
      >
        Vela Clinic
      </Brand>
    ),
    name: "Vela Clinic",
    result: "Vela Clinic sees nine more patients a day.",
    shape: "double",
  },
  {
    logo: (
      <Brand className="text-[0.95em] font-bold tracking-[0.18em] uppercase">
        Kiosk 9
      </Brand>
    ),
    name: "Kiosk 9",
    result: "Kiosk 9 opened its second stand without a second manager.",
    shape: "box",
  },
  {
    logo: (
      <Brand
        className="font-semibold"
        mark={
          <path d="M12 22C4 20 2 13 3 4c7 0 10 4 9 11 0-6 3-9 9-9 1 8-2 14-9 16Z" />
        }
      >
        fernway
      </Brand>
    ),
    name: "Fernway",
    result: "Fernway keeps 12 greenhouses staffed from one phone.",
    shape: "pill",
  },
  {
    logo: (
      <Brand className="font-serif text-[1.1em] font-bold tracking-tight">
        Otterby Post
      </Brand>
    ),
    name: "Otterby Post",
    result: "Otterby Post gets the Sunday paper out two hours earlier.",
    shape: "double",
  },
  {
    logo: (
      <Brand
        className="font-black tracking-tighter"
        mark={
          <path
            fillRule="evenodd"
            d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm0 5a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"
          />
        }
      >
        brio
      </Brand>
    ),
    name: "Brio",
    result: "Brio swaps a shift in under a minute.",
    shape: "oval",
  },
  {
    logo: (
      <Brand className="font-mono text-[0.95em] font-medium">
        lumen/dental
      </Brand>
    ),
    name: "Lumen Dental",
    result: "Lumen Dental cut no-shows by a third.",
    shape: "box",
  },
];

export const LogoStampsDemo = () => {
  const scroller = useRef<HTMLElement>(null);

  return (
    <section
      ref={scroller}
      aria-label="Customers, scrollable"
      tabIndex={0}
      className="focus-visible:ring-ring/50 relative h-[30rem] w-full overflow-y-auto rounded-xl outline-none [scrollbar-width:none] in-data-[slot=component-preview-fullscreen]:h-dvh in-data-[slot=component-preview-fullscreen]:rounded-none focus-visible:ring-[3px]"
    >
      <LogoStamps
        items={CLIENTS}
        container={scroller}
        aria-label="Our customers"
        statement="Bakeries, clinics and climbing gyms plan their week with us."
        caption="And 900 more small teams."
        className="[--logo-stamps-height:30rem] [--logo-stamps-ink:oklch(0.48_0.2_264)] in-data-[slot=component-preview-fullscreen]:[--logo-stamps-height:100dvh] dark:[--logo-stamps-ink:oklch(0.74_0.13_264)]"
      >
        <button
          type="button"
          className="bg-foreground text-background focus-visible:ring-ring/50 h-9 cursor-pointer rounded-lg px-4 text-sm font-medium transition-opacity outline-none hover:opacity-90 focus-visible:ring-[3px]"
        >
          Start free
        </button>
      </LogoStamps>
    </section>
  );
};
