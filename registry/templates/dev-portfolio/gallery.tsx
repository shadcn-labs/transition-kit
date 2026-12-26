"use client";

import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { animate, useReducedMotion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { CARDS } from "@/registry/templates/dev-portfolio/card";
import {
  Cover,
  usePlayOnHover,
} from "@/registry/templates/dev-portfolio/cover";
import { EXPERIMENTS, SKILLS } from "@/registry/templates/dev-portfolio/data";
import type { Experiment } from "@/registry/templates/dev-portfolio/data";
import {
  FOCUS,
  Footer,
  Header,
  SPRING,
  Title,
  WRAP,
} from "@/registry/templates/dev-portfolio/layout";

const ROUND =
  "hover:bg-muted grid size-9 cursor-pointer place-items-center rounded-lg transition-colors";

const Tile = ({
  experiment,
  onOpen,
}: {
  experiment: Experiment;
  onOpen: () => void;
}) => {
  const { handlers, playing } = usePlayOnHover();
  return (
    <button
      {...handlers}
      type="button"
      aria-label={`Open ${experiment.title}`}
      data-tile={experiment.cover}
      onClick={onOpen}
      className={cn(
        "group block w-full cursor-zoom-in rounded-2xl text-left",
        FOCUS
      )}
    >
      <Cover
        alt=""
        cover={experiment.cover}
        playing={playing}
        className="rounded-2xl"
      />
      <span className="flex items-baseline justify-between gap-4 pt-3">
        <span className="text-lg font-semibold tracking-[-0.02em]">
          {experiment.title}
        </span>
        <span className="text-muted-foreground truncate text-sm">
          {SKILLS[experiment.stack.at(-1) ?? "react"]}
        </span>
      </span>
    </button>
  );
};

/** Grows out of the tile that opened it, and shrinks back into the one on show. */
const Viewer = ({
  index,
  onClose,
  onStep,
}: {
  index: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}) => {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const frame = React.useRef<HTMLDivElement>(null);
  const closing = React.useRef(false);
  const reduced = useReducedMotion();
  const experiment = EXPERIMENTS[index];

  const offset = React.useCallback(() => {
    const box = frame.current?.getBoundingClientRect();
    const cover = frame.current?.dataset.cover;
    const tile = document
      .querySelector(`[data-tile="${cover}"] > span`)
      ?.getBoundingClientRect();
    if (!box || !tile) {
      return { scale: 0.9, x: 0, y: 0 };
    }
    return {
      scale: tile.width / box.width,
      x: tile.left + tile.width / 2 - box.left - box.width / 2,
      y: tile.top + tile.height / 2 - box.top - box.height / 2,
    };
  }, []);

  React.useLayoutEffect(() => {
    const element = dialog.current;
    const root = document.documentElement;
    const { overflow } = root.style;
    element?.showModal();
    root.style.overflow = "hidden";
    if (frame.current && !reduced) {
      const { scale, x, y } = offset();
      animate(
        frame.current,
        { scale: [scale, 1], x: [x, 0], y: [y, 0] },
        SPRING
      );
    }
    return () => {
      root.style.overflow = overflow;
      element?.close();
    };
  }, [offset, reduced]);

  const close = async () => {
    if (closing.current) {
      return;
    }
    closing.current = true;
    if (dialog.current) {
      dialog.current.dataset.closing = "";
    }
    if (frame.current && !reduced) {
      await animate(frame.current, offset(), { ...SPRING, bounce: 0 });
    }
    dialog.current?.close();
    document
      .querySelector<HTMLElement>(`[data-tile="${experiment.cover}"]`)
      ?.focus({ preventScroll: true });
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      aria-label={experiment.title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          onStep(-1);
        } else if (event.key === "ArrowRight") {
          onStep(1);
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
      className="group/viewer text-foreground m-auto w-[min(56rem,100vw,93svh)] max-w-none overflow-visible bg-transparent p-4 outline-none backdrop:bg-black/50 backdrop:transition-opacity backdrop:duration-300 data-closing:backdrop:opacity-0 starting:backdrop:opacity-0"
    >
      <div ref={frame} data-cover={experiment.cover}>
        <Cover
          key={experiment.cover}
          alt={experiment.title}
          cover={experiment.cover}
          playing={!reduced}
          eager
          className="w-full rounded-xl shadow-[0_24px_80px_rgb(0_0_0/0.35)]"
        />
      </div>
      <div className="bg-background mt-3 flex items-center gap-4 rounded-xl p-3 pl-4 transition-opacity duration-200 group-data-closing/viewer:opacity-0">
        <div className="min-w-0 flex-1" aria-live="polite">
          <h2 className="font-medium">{experiment.title}</h2>
          <p className="text-muted-foreground text-sm text-pretty">
            {experiment.note}
          </p>
        </div>
        <div className="flex shrink-0">
          <button
            type="button"
            aria-label="Previous"
            onClick={() => onStep(-1)}
            className={cn(ROUND, FOCUS)}
          >
            <ChevronLeftIcon aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={() => onStep(1)}
            className={cn(ROUND, FOCUS)}
          >
            <ChevronRightIcon aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className={cn(ROUND, FOCUS)}
          >
            <XIcon aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </dialog>
  );
};

export const DevGallery = () => {
  const [open, setOpen] = React.useState<number | null>(null);

  return (
    <>
      <Header current="gallery" />
      <main className={cn(WRAP, "pt-14 sm:pt-20")}>
        <Title as="h1" title="Gallery">
          Small things I made to find out how they work.
        </Title>
        <ul className={cn(CARDS, "pt-12")}>
          {EXPERIMENTS.map((experiment, index) => (
            <li key={experiment.cover}>
              <Tile experiment={experiment} onOpen={() => setOpen(index)} />
            </li>
          ))}
        </ul>
      </main>
      {open !== null && (
        <Viewer
          index={open}
          onClose={() => setOpen(null)}
          onStep={(delta) =>
            setOpen((open + delta + EXPERIMENTS.length) % EXPERIMENTS.length)
          }
        />
      )}
      <Footer />
    </>
  );
};
