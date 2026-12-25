"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import {
  animate,
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { MotionValue, PanInfo } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const GLIDE = { bounce: 0.1, duration: 0.75, type: "spring" } as const;
const ROLL = { bounce: 0.12, duration: 0.9, type: "spring" } as const;
/** With fewer cards than this, a looping row would show gaps. */
const LOOP_FROM = 5;
const GAP = 12;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const wrapIndex = (value: number, count: number) =>
  ((value % count) + count) % count;

const wrapOffset = (value: number, count: number) =>
  wrapIndex(value + count / 2, count) - count / 2;

interface CustomerStoryStat {
  label: string;
  value: string;
}

interface CustomerStory {
  id: string;
  name: string;
  /** Job and company, such as "Owner, Bar Lumen". */
  role: string;
  quote: string;
  photo: string;
  /** Moves the photo inside its card, such as `"40% 50%"`. */
  photoPosition?: string;
  stats: CustomerStoryStat[];
}

type CustomerStoriesProps = Omit<
  React.ComponentProps<"section">,
  "children" | "onChange"
> & {
  stories: CustomerStory[];
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
};

const Digit = ({ digit }: { digit: number }) => (
  <span className="relative inline-block h-[1.2em] overflow-hidden mask-[linear-gradient(transparent,#000_18%,#000_82%,transparent)] align-bottom">
    <span className="invisible">0</span>
    <motion.span
      className="absolute inset-x-0 top-0 flex flex-col text-center"
      initial={false}
      animate={{ y: `${digit * -10}%` }}
    >
      {DIGITS.map((option) => (
        <span key={option} className="h-[1.2em]">
          {option}
        </span>
      ))}
    </motion.span>
  </span>
);

/** Rolls each digit to its new value. Characters line up from the right. */
const RollingValue = ({ value }: { value: string }) => {
  const characters = [...value];
  return (
    <span className="inline-flex leading-[1.2] tabular-nums">
      <span className="sr-only">{value}</span>
      <span aria-hidden className="inline-flex">
        <AnimatePresence initial={false}>
          {characters.map((character, index) => {
            const digit = /\d/u.test(character);
            return (
              <motion.span
                key={`${characters.length - index}-${digit ? "digit" : character}`}
                className="inline-block overflow-clip whitespace-pre"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
              >
                {digit ? <Digit digit={Number(character)} /> : character}
              </motion.span>
            );
          })}
        </AnimatePresence>
      </span>
    </span>
  );
};

interface CardProps {
  story: CustomerStory;
  index: number;
  count: number;
  active: boolean;
  loop: boolean;
  position: MotionValue<number>;
  onPick: () => void;
}

const Card = ({
  story,
  index,
  count,
  active,
  loop,
  position,
  onPick,
}: CardProps) => {
  const offset = useTransform(position, (at) =>
    loop ? wrapOffset(index - at, count) : index - at
  );
  return (
    <motion.div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}`}
      aria-hidden={!active || undefined}
      data-slot="customer-stories-card"
      data-active={active || undefined}
      className="absolute inset-y-0 left-0 overflow-hidden rounded-3xl bg-neutral-900 text-white [--near:max(0,1-max(var(--offset),-1*var(--offset)))]"
      style={
        {
          "--offset": offset,
          transform:
            "translateX(calc(50cqw - var(--wide) / 2 + var(--offset) * (var(--slim) + var(--gap)) + clamp(0, var(--offset), 1) * (var(--wide) - var(--slim))))",
          width:
            "calc(var(--slim) + var(--near) * (var(--wide) - var(--slim)))",
        } as unknown as React.ComponentProps<typeof motion.div>["style"]
      }
    >
      <img
        src={story.photo}
        alt=""
        draggable={false}
        className="pointer-events-none absolute top-0 left-1/2 h-full w-(--wide) max-w-none object-cover select-none"
        style={{
          objectPosition: story.photoPosition,
          transform:
            "translateX(calc(-50% - clamp(-2, var(--offset), 2) * 0.75rem)) scale(1.06)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-black/65 to-transparent" />
      <div
        className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-black/75 via-black/35 to-transparent"
        style={{ opacity: "var(--near)" }}
      />
      <figure className="absolute inset-x-0 bottom-0 p-4 @xl:p-6">
        <blockquote
          className="pointer-events-none absolute bottom-full left-4 w-[calc(var(--wide)-2rem)] text-lg leading-snug font-medium tracking-tight text-pretty @xl:left-6 @xl:w-[calc(var(--wide)-3rem)] @3xl:text-2xl"
          style={{
            opacity: "calc((var(--near) - 0.75) * 4)",
            transform: "translateY(calc((1 - var(--near)) * 1.5rem))",
          }}
        >
          {story.quote}
        </blockquote>
        <figcaption className="text-sm">
          <span className="block truncate font-medium">{story.name}</span>
          <span className="block truncate text-white/75">{story.role}</span>
        </figcaption>
      </figure>
      {!active && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Show ${story.name}`}
          onClick={onPick}
          className="absolute inset-0 cursor-pointer"
        />
      )}
    </motion.div>
  );
};

const ARROW =
  "border-border hover:bg-muted focus-visible:ring-ring/50 grid size-10 cursor-pointer place-items-center rounded-full border transition-colors outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-40";

const CustomerStories = ({
  stories,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  className,
  ...props
}: CustomerStoriesProps) => {
  const reduced = useReducedMotion();
  const viewRef = React.useRef<HTMLDivElement>(null);
  const count = stories.length;
  const loop = count >= LOOP_FROM;
  const [uncontrolled, setUncontrolled] = React.useState(defaultIndex);
  const index = Math.max(0, Math.min(count - 1, indexProp ?? uncontrolled));
  const story = stories[index];
  const position = useMotionValue(index);
  const targetRef = React.useRef(index);
  const dragRef = React.useRef<{ from: number; step: number } | null>(null);
  const countRef = React.useRef(count);
  const draggedRef = React.useRef(false);
  const [commits, setCommits] = React.useState(0);
  const [firstId, setFirstId] = React.useState(story?.id);
  const [announce, setAnnounce] = React.useState(false);
  if (story && firstId === undefined) {
    setFirstId(story.id);
  } else if (story && !announce && story.id !== firstId) {
    setAnnounce(true);
  }

  const glide = React.useCallback(
    (to: number, velocity?: number) => {
      targetRef.current = to;
      if (reduced) {
        position.jump(to);
      } else {
        animate(position, to, { ...GLIDE, velocity });
      }
    },
    [position, reduced]
  );

  const commit = (to: number, velocity?: number) => {
    const target = loop ? to : Math.min(count - 1, Math.max(0, to));
    glide(target, velocity);
    const next = wrapIndex(target, count);
    if (next !== index) {
      setCommits((made) => made + 1);
      setUncontrolled(next);
      onIndexChange?.(next);
    }
  };

  // Runs after every commit too, so a parent that keeps its index wins.
  React.useEffect(() => {
    if (countRef.current !== count) {
      countRef.current = count;
      targetRef.current = index;
      position.jump(index);
      return;
    }
    if (count === 0) {
      return;
    }
    const at = wrapIndex(targetRef.current, count);
    if (at !== index) {
      const away = loop ? wrapOffset(index - at, count) : index - at;
      glide(targetRef.current + away);
    }
  }, [commits, index, count, loop, glide, position]);

  const handlePanStart = () => {
    const width = viewRef.current?.clientWidth ?? 0;
    const slim =
      viewRef.current?.querySelector<HTMLElement>(
        '[data-slot="customer-stories-measure"]'
      )?.offsetWidth ?? width / 3;
    position.stop();
    draggedRef.current = true;
    dragRef.current = { from: position.get(), step: slim + GAP };
  };

  const handlePan = (_event: PointerEvent, { offset }: PanInfo) => {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }
    let next = drag.from - offset.x / drag.step;
    if (!loop) {
      const kept = Math.min(count - 1, Math.max(0, next));
      next = kept + (next - kept) * 0.3;
    }
    position.set(next);
  };

  const handlePanEnd = (_event: PointerEvent, { velocity }: PanInfo) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) {
      return;
    }
    const speed = -velocity.x / drag.step;
    const landing = position.get() + speed * 0.18;
    const furthest = Math.min(
      Math.ceil(drag.from) + 2,
      Math.max(Math.floor(drag.from) - 2, Math.round(landing))
    );
    commit(furthest, reduced ? undefined : speed);
  };

  if (!story) {
    return null;
  }

  return (
    <MotionConfig
      reducedMotion="user"
      transition={reduced ? { duration: 0 } : ROLL}
    >
      <section
        aria-roledescription="carousel"
        aria-label="Customer stories"
        data-slot="customer-stories"
        className={cn("@container mx-auto w-full max-w-5xl", className)}
        {...props}
      >
        <motion.div
          ref={viewRef}
          data-slot="customer-stories-view"
          onPointerDownCapture={() => {
            draggedRef.current = false;
          }}
          onClickCapture={(event) => {
            if (draggedRef.current) {
              event.stopPropagation();
              event.preventDefault();
            }
          }}
          onPanStart={handlePanStart}
          onPan={handlePan}
          onPanEnd={handlePanEnd}
          className="relative h-96 cursor-grab touch-pan-y overflow-hidden rounded-3xl select-none [--slim:min(11.5rem,30cqw)] [--wide:min(30rem,max(62cqw,min(100cqw-3rem,17rem)))] active:cursor-grabbing @3xl:h-116"
          style={{ "--gap": `${GAP}px` } as React.CSSProperties}
        >
          <span
            aria-hidden
            data-slot="customer-stories-measure"
            className="invisible absolute w-(--slim)"
          />
          {stories.map((item, at) => (
            <Card
              key={item.id}
              active={at === index}
              count={count}
              index={at}
              loop={loop}
              position={position}
              story={item}
              onPick={() => {
                const here = wrapIndex(targetRef.current, count);
                commit(
                  targetRef.current +
                    (loop ? wrapOffset(at - here, count) : at - here)
                );
              }}
            />
          ))}
        </motion.div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <dl className="grid min-w-0 flex-1 basis-64 grid-cols-3 gap-4">
            {story.stats.map((stat, at) => (
              <div
                key={stories[0].stats[at]?.label ?? stat.label}
                className="flex min-w-0 flex-col-reverse justify-end"
              >
                <dt className="text-muted-foreground grid text-xs @xl:text-sm">
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={stat.label}
                      className="col-start-1 row-start-1"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      {stat.label}
                    </motion.span>
                  </AnimatePresence>
                </dt>
                <dd className="text-2xl font-semibold tracking-tight @xl:text-3xl">
                  <RollingValue value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Previous story"
              disabled={!loop && index === 0}
              onClick={() => commit(targetRef.current - 1)}
              className={ARROW}
            >
              <ArrowLeftIcon aria-hidden className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next story"
              disabled={!loop && index === count - 1}
              onClick={() => commit(targetRef.current + 1)}
              className={ARROW}
            >
              <ArrowRightIcon aria-hidden className="size-4" />
            </button>
          </div>
        </div>
        <span role="status" className="sr-only">
          {announce && `${story.name}, ${story.role}. ${story.quote}`}
        </span>
      </section>
    </MotionConfig>
  );
};

export { CustomerStories };
export type { CustomerStoriesProps, CustomerStory, CustomerStoryStat };
