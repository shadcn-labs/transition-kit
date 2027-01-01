"use client";

import { ConcertinaMenu } from "@/registry/motion/concertina-menu";

const LINKS = [
  { current: true, href: "#rooms", label: "Rooms", note: "14" },
  { href: "#table", label: "The table", note: "From 7pm" },
  { href: "#walks", label: "Walks", note: "6 routes" },
  { href: "#journal", label: "Journal" },
  { href: "#find-us", label: "Find us" },
];

export const ConcertinaMenuDemo = () => (
  <div className="flex h-[25.5rem] w-full items-start justify-center pt-2">
    <ConcertinaMenu
      items={LINKS}
      brand="Harbour Inn"
      footer={
        <>
          <span className="text-muted-foreground">Open all winter</span>
          <a
            href="#book"
            className="bg-foreground text-background focus-visible:ring-ring/50 inline-flex h-8 items-center rounded-lg px-3 font-medium outline-none transition-opacity hover:opacity-90 focus-visible:ring-[3px]"
          >
            Book a room
          </a>
        </>
      }
      onClick={(event) => {
        if ((event.target as Element).closest("a")) {
          event.preventDefault();
        }
      }}
    />
  </div>
);
