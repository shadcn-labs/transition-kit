"use client";

import {
  ArrowUpRightIcon,
  PlusIcon,
  Trash2Icon,
  Undo2Icon,
} from "lucide-react";
import { motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { STUDIO } from "@/registry/templates/architecture-studio/data";
import type { Block } from "@/registry/templates/architecture-studio/data";
import {
  FOCUS,
  GUTTER,
  Header,
  Signature,
} from "@/registry/templates/architecture-studio/layout";
import { Model } from "@/registry/templates/architecture-studio/model";

/** The sheet, in metres. */
const SHEET = { depth: 12, width: 18 };
const NAMES = [
  "Kitchen",
  "Living",
  "Bedroom",
  "Bath",
  "Study",
  "Bedroom",
  "Porch",
  "Store",
];

interface Room {
  id: number;
  x: number;
  y: number;
  width: number;
  depth: number;
}

const START: Room[] = [
  { depth: 5, id: 1, width: 8, x: 2, y: 2 },
  { depth: 4, id: 2, width: 5, x: 2, y: 7 },
];
const nameOf = (index: number) => NAMES[index % NAMES.length];

/** Floor area in square metres. Where rooms overlap, the floor counts once. */
const areaOf = (rooms: Room[]) => {
  const floor = new Set<string>();
  for (const { depth, width, x, y } of rooms) {
    for (let column = x; column < x + width; column += 1) {
      for (let row = y; row < y + depth; row += 1) {
        floor.add(`${column},${row}`);
      }
    }
  }
  return floor.size;
};

const spanning = (
  from: { x: number; y: number },
  to: { x: number; y: number }
) => ({
  depth: Math.abs(to.y - from.y),
  width: Math.abs(to.x - from.x),
  x: Math.min(from.x, to.x),
  y: Math.min(from.y, to.y),
});

const snap = (share: number, size: number) =>
  Math.min(Math.max(Math.round(share * size), 0), size);

/** Whether a 4 by 3 metre room at this corner would overlap another. */
const isTaken = (rooms: Room[], x: number, y: number) =>
  rooms.some(
    (room) =>
      x < room.x + room.width &&
      x + 4 > room.x &&
      y < room.y + room.depth &&
      y + 3 > room.y
  );

/** Draw rooms on squared paper; they stand up as a model next to it. */
const Sketchpad = () => {
  const [rooms, setRooms] = React.useState<Room[]>(START);
  const [draft, setDraft] = React.useState<Omit<Room, "id"> | null>(null);
  const from = React.useRef<{ x: number; y: number } | null>(null);
  const nextId = React.useRef(3);

  const add = (room: Omit<Room, "id">) => {
    const id = nextId.current;
    nextId.current += 1;
    setRooms((current) => [...current, { ...room, id }]);
  };
  const cornerAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: snap((event.clientX - box.left) / box.width, SHEET.width),
      y: snap((event.clientY - box.top) / box.height, SHEET.depth),
    };
  };
  const addNext = () => {
    for (let y = 1; y <= SHEET.depth - 3; y += 1) {
      for (let x = 1; x <= SHEET.width - 4; x += 1) {
        if (!isTaken(rooms, x, y)) {
          add({ depth: 3, width: 4, x, y });
          return;
        }
      }
    }
  };

  const area = areaOf(rooms);
  const blocks: Block[] = rooms
    .map((room) => ({ ...room, base: 0, height: 3 }))
    .toSorted((a, b) => a.x + a.y - b.x - b.y);
  const list = rooms
    .map(
      ({ depth, width }, index) => `${nameOf(index)}, ${width} by ${depth} m`
    )
    .join("\n");
  const mail = `mailto:${STUDIO.email}?subject=${encodeURIComponent(`A house of about ${area} m²`)}&body=${encodeURIComponent(`Hello,\n\nI sketched this on your site:\n\n${list}\n\nAbout ${area} m² in all. My plot is in `)}`;
  const tool = cn(
    "hover:bg-muted inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 transition-colors disabled:pointer-events-none disabled:opacity-35",
    FOCUS
  );

  return (
    <div className="grid border border-[#142019]/20 bg-[#f4f5f1] md:grid-cols-2">
      <div className="flex flex-col p-4 md:p-6">
        <div
          onPointerDown={(event) => {
            if (event.button !== 0) {
              return;
            }
            event.currentTarget.setPointerCapture(event.pointerId);
            from.current = cornerAt(event);
            setDraft(null);
          }}
          onPointerMove={(event) => {
            if (from.current) {
              setDraft(spanning(from.current, cornerAt(event)));
            }
          }}
          onPointerUp={() => {
            if (draft && draft.width >= 2 && draft.depth >= 2) {
              add(draft);
            }
            from.current = null;
            setDraft(null);
          }}
          onPointerCancel={() => {
            from.current = null;
            setDraft(null);
          }}
          className="relative w-full cursor-crosshair touch-none overflow-hidden border border-[#142019]/40 select-none"
          style={{ aspectRatio: SHEET.width / SHEET.depth }}
        >
          <div
            aria-hidden
            className="absolute inset-0 [background-image:linear-gradient(#142019_1px,transparent_1px),linear-gradient(90deg,#142019_1px,transparent_1px)] opacity-15"
            style={{
              backgroundSize: `${100 / SHEET.width}% ${100 / SHEET.depth}%`,
            }}
          />
          {rooms.map((room, index) => (
            <motion.div
              key={room.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute grid place-items-center border-2 border-[#142019] bg-white/75 text-center text-[0.7rem] leading-tight md:text-sm"
              style={{
                height: `${(room.depth / SHEET.depth) * 100}%`,
                left: `${(room.x / SHEET.width) * 100}%`,
                top: `${(room.y / SHEET.depth) * 100}%`,
                width: `${(room.width / SHEET.width) * 100}%`,
              }}
            >
              <span>
                <span className="block font-medium">{nameOf(index)}</span>
                <span className="font-mono text-[0.65rem] text-[var(--pencil)]">
                  {room.width} × {room.depth}
                </span>
              </span>
            </motion.div>
          ))}
          {draft && (
            <div
              aria-hidden
              className="absolute grid place-items-center border-2 border-dashed border-[var(--pencil)] bg-[var(--pencil)]/10 font-mono text-xs text-[var(--pencil)]"
              style={{
                height: `${(draft.depth / SHEET.depth) * 100}%`,
                left: `${(draft.x / SHEET.width) * 100}%`,
                top: `${(draft.y / SHEET.depth) * 100}%`,
                width: `${(draft.width / SHEET.width) * 100}%`,
              }}
            >
              {draft.width > 1 &&
                draft.depth > 1 &&
                `${draft.width} × ${draft.depth}`}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1 pt-3 text-sm">
          <button type="button" onClick={addNext} className={tool}>
            <PlusIcon aria-hidden className="size-4" />
            Add a room
          </button>
          <button
            type="button"
            disabled={rooms.length === 0}
            onClick={() => setRooms((current) => current.slice(0, -1))}
            className={tool}
          >
            <Undo2Icon aria-hidden className="size-4" />
            Undo
          </button>
          <button
            type="button"
            disabled={rooms.length === 0}
            onClick={() => setRooms([])}
            className={tool}
          >
            <Trash2Icon aria-hidden className="size-4" />
            Clear
          </button>
          <span className="text-muted-foreground ml-auto max-sm:hidden">
            1 square, 1 metre
          </span>
        </div>
      </div>
      <div className="relative flex min-h-[24rem] flex-col justify-between border-[#142019]/20 p-4 max-md:border-t md:border-l md:p-6">
        <div className="absolute inset-0 grid place-items-center pb-10">
          {rooms.length > 0 && (
            <Model
              blocks={blocks}
              span={28}
              aspect={0.72}
              person
              className="w-[94%]"
            />
          )}
        </div>
        <p
          aria-live="polite"
          className="relative text-5xl leading-none font-medium tracking-[-0.05em] tabular-nums md:text-7xl"
        >
          {area} m²
        </p>
        <a
          href={mail}
          className={cn(
            "bg-foreground text-background relative inline-flex w-fit items-center gap-2 rounded-full py-3 pr-4 pl-5 font-medium transition-opacity hover:opacity-85",
            FOCUS
          )}
        >
          Send us this sketch
          <ArrowUpRightIcon aria-hidden className="size-4" />
        </a>
      </div>
    </div>
  );
};

export const ArchitectureContact = () => (
  <>
    <Header current="contact" />
    <main className={cn("pt-14 pb-20 md:pt-20 md:pb-28", GUTTER)}>
      <h1 className="max-w-5xl text-[clamp(2.5rem,7.4vw,7.5rem)] leading-[0.94] font-medium tracking-[-0.055em] text-balance">
        Draw us the house you have in mind.
      </h1>
      <p className="max-w-md pt-6 pb-10 text-lg leading-snug text-pretty md:pb-14">
        Drag across the paper to draw a room. It won't be the final plan, but
        it's a better start than a form.
      </p>
      <Sketchpad />
      <address className="flex flex-wrap justify-between gap-x-10 gap-y-4 pt-10 text-sm not-italic">
        <a
          href={`mailto:${STUDIO.email}`}
          className={cn("rounded-sm hover:underline", FOCUS)}
        >
          {STUDIO.email}
        </a>
        <span>{STUDIO.phone}</span>
        <span>{STUDIO.address}</span>
        <span>{STUDIO.hours}</span>
      </address>
    </main>
    <footer className={cn("mt-auto overflow-hidden", GUTTER)}>
      <Signature />
    </footer>
  </>
);
