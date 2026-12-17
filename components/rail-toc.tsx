"use client";

import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/utils";

export interface RailTocItem {
  id: string;
  label: React.ReactNode;
  depth?: number;
}

const RAIL_X = 5;
const LABEL_GAP = 14;
const TRAVEL_SPRING = { damping: 26, mass: 0.6, stiffness: 140 };
const TURN_SPRING = { damping: 30, stiffness: 260 };
// how far the plane must back up before it turns around, so scroll jitter can't flip it
const TURN_SLACK = 2;
const PLANE = "M12 2 20.5 21 12 17.5 3.5 21z";
const PLANE_HOLE = 4;

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

interface Point {
  x: number;
  y: number;
}

interface Geometry {
  nodes: Point[];
  d: string;
  width: number;
  height: number;
}

const buildPath = (nodes: Point[]) => {
  const points: Point[] = [{ x: nodes[0].x, y: 0 }, nodes[0]];
  for (let i = 1; i < nodes.length; i += 1) {
    const from = nodes[i - 1];
    const to = nodes[i];
    if (from.x !== to.x) {
      const bend = (to.y - from.y) * 0.3;
      points.push({ x: from.x, y: from.y + bend }, { x: to.x, y: to.y - bend });
    }
    points.push(to);
  }
  return points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
};

// the rail only runs downward, so y is monotonic along its length
const lengthAtY = (path: SVGPathElement, total: number, y: number) => {
  let lo = 0;
  let hi = total;
  for (let i = 0; i < 24; i += 1) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).y < y) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return hi;
};

const maskBox = (geometry: Geometry) => ({
  height: geometry.height + 16,
  width: geometry.width + 16,
  x: -8,
  y: -8,
});

export const RailToc = ({
  className,
  items,
  containerRef,
  offset = 96,
  indent = 14,
  title = "On This Page",
  onSelect,
  ...props
}: Omit<React.ComponentProps<"nav">, "onSelect"> & {
  items: RailTocItem[];
  containerRef?: React.RefObject<HTMLElement | null>;
  offset?: number;
  indent?: number;
  title?: string;
  onSelect?: (item: RailTocItem) => void;
}) => {
  const reduceMotion = useReducedMotion();
  const maskId = `rail-toc-${useId().replaceAll(/[^\w-]/g, "")}`;

  const listRef = useRef<HTMLUListElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const pathRef = useRef<SVGPathElement>(null);
  const holeRefs = useRef<(SVGCircleElement | null)[]>([]);

  const [geometry, setGeometry] = useState<Geometry>();
  const [reached, setReached] = useState(1);

  const lengths = useRef<number[]>([]);
  const total = useRef(0);
  const placed = useRef(false);
  const pinned = useRef<number | null>(null);
  const userScrolled = useRef(false);
  const facing = useRef<1 | -1>(1);
  const turnFrom = useRef(0);

  const target = useMotionValue(0);
  const travel = useSpring(target, TRAVEL_SPRING);
  const distance = reduceMotion ? target : travel;

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const heading = useMotionValue(180);
  const turn = useSpring(heading, TURN_SPRING);
  const filled = useMotionValue(0);

  const pose = useCallback(
    (l: number) => {
      const path = pathRef.current;
      const length = total.current;
      if (!path || !length) {
        return;
      }
      const at = path.getPointAtLength(l);
      const behind = path.getPointAtLength(Math.max(0, l - 1));
      const ahead = path.getPointAtLength(Math.min(length, l + 1));
      x.set(at.x);
      y.set(at.y);
      for (const hole of holeRefs.current) {
        hole?.setAttribute("cx", `${at.x}`);
        hole?.setAttribute("cy", `${at.y}`);
      }
      const angle =
        (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI +
        90 +
        (facing.current < 0 ? 180 : 0);
      const prev = heading.get();
      heading.set(angle + 360 * Math.round((prev - angle) / 360));
      filled.set(l / length);
      setReached(lengths.current.filter((n) => n <= l + 0.5).length);
    },
    [x, y, heading, filled]
  );

  useMotionValueEvent(distance, "change", pose);

  const aim = useCallback(
    (next: number) => {
      const from = turnFrom.current;
      if ((next - from) * facing.current > 0) {
        turnFrom.current = next;
      } else if (Math.abs(next - from) > TURN_SLACK) {
        facing.current = facing.current > 0 ? -1 : 1;
        turnFrom.current = next;
      }
      target.set(next);
    },
    [target]
  );

  const sync = useCallback(() => {
    const nodes = lengths.current;
    if (!nodes.length) {
      return;
    }

    // a clicked heading holds the plane until the reader scrolls: headings near the end can't reach the anchor
    if (pinned.current !== null) {
      aim(nodes[pinned.current] ?? nodes[0]);
      return;
    }

    const scroller = containerRef?.current;
    const scrollTop = scroller ? scroller.scrollTop : window.scrollY;
    const viewHeight = scroller ? scroller.clientHeight : window.innerHeight;
    const scrollHeight = scroller
      ? scroller.scrollHeight
      : document.documentElement.scrollHeight;
    const originTop = scroller ? scroller.getBoundingClientRect().top : 0;

    // the anchor sweeps from the top edge to the bottom near the end, so the first and last headings are both reachable
    const remaining = Math.max(0, scrollHeight - viewHeight - scrollTop);
    const line = Math.min(offset, scrollTop);
    const anchor = line + Math.max(0, viewHeight - line - remaining);

    const tops = items.map((item) => {
      const el = document.querySelector(`#${CSS.escape(item.id)}`);
      return el ? el.getBoundingClientRect().top - originTop : Infinity;
    });

    const index = tops.findLastIndex((top) => top <= anchor);
    let next: number;
    if (index === -1) {
      [next] = nodes;
    } else if (index === nodes.length - 1) {
      next = nodes[index];
    } else {
      const span = tops[index + 1] - tops[index];
      const progress = span > 0 ? (anchor - tops[index]) / span : 0;
      next =
        nodes[index] +
        Math.min(1, Math.max(0, progress)) * (nodes[index + 1] - nodes[index]);
    }

    aim(next);
    if (!placed.current) {
      placed.current = true;
      travel.jump(next);
      pose(next);
      turn.jump(heading.get());
    }
  }, [containerRef, items, offset, aim, travel, turn, heading, pose]);

  useIsoLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !items.length) {
      return;
    }

    const measure = () => {
      const nodes = items.map((item, i) => {
        const row = rowRefs.current[i];
        return {
          x: RAIL_X + (item.depth ?? 0) * indent,
          y: row ? row.offsetTop + row.offsetHeight / 2 : 0,
        };
      });
      setGeometry({
        d: buildPath(nodes),
        height: list.offsetHeight,
        nodes,
        width: Math.max(...nodes.map((n) => n.x)) + RAIL_X + 4,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    const remeasure = async () => {
      await document.fonts?.ready;
      measure();
    };
    remeasure();
    return () => observer.disconnect();
  }, [items, indent]);

  useIsoLayoutEffect(() => {
    const path = pathRef.current;
    if (!path || !geometry) {
      return;
    }
    total.current = path.getTotalLength();
    lengths.current = geometry.nodes.map((n) =>
      lengthAtY(path, total.current, n.y)
    );
    sync();
    pose(distance.get());
  }, [geometry, sync, pose, distance]);

  useEffect(() => {
    const scroller = containerRef?.current ?? window;
    const onIntent = () => {
      userScrolled.current = true;
    };
    const onScroll = () => {
      if (pinned.current !== null && userScrolled.current) {
        pinned.current = null;
      }
      sync();
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("wheel", onIntent, { passive: true });
    scroller.addEventListener("touchstart", onIntent, { passive: true });
    scroller.addEventListener("pointerdown", onIntent);
    window.addEventListener("keydown", onIntent);
    window.addEventListener("resize", sync);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("wheel", onIntent);
      scroller.removeEventListener("touchstart", onIntent);
      scroller.removeEventListener("pointerdown", onIntent);
      window.removeEventListener("keydown", onIntent);
      window.removeEventListener("resize", sync);
    };
  }, [containerRef, sync]);

  const select = (index: number) => {
    const item = items[index];
    const el = document.querySelector(`#${CSS.escape(item.id)}`);
    if (!el) {
      return;
    }
    onSelect?.(item);
    pinned.current = index;
    userScrolled.current = false;
    sync();
    const scroller = containerRef?.current;
    const top = scroller
      ? el.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop
      : el.getBoundingClientRect().top + window.scrollY;
    (scroller ?? window).scrollTo({
      behavior: reduceMotion ? "auto" : "smooth",
      top: top - offset,
    });
    history.replaceState(null, "", `#${item.id}`);
  };

  const active = Math.max(0, reached - 1);

  return (
    <nav
      data-slot="rail-toc"
      aria-label={title}
      className={cn(
        "text-sm [--rail:color-mix(in_oklab,var(--foreground)_45%,var(--background))]",
        className
      )}
      {...props}
    >
      <p
        data-slot="rail-toc-title"
        className="text-muted-foreground mb-3 flex items-center gap-2 text-xs font-medium"
      >
        <svg
          viewBox="0 0 16 16"
          className="-ml-0.5 size-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M2 4h12M2 8h8M2 12h10" />
        </svg>
        {title}
      </p>

      <ul ref={listRef} data-slot="rail-toc-list" className="relative">
        {geometry && (
          <svg
            className="pointer-events-none absolute top-0 left-0 overflow-visible"
            width={geometry.width}
            height={geometry.height}
            aria-hidden="true"
          >
            <linearGradient
              id={`${maskId}-fade`}
              gradientUnits="userSpaceOnUse"
              x1={0}
              y1={0}
              x2={0}
              y2={geometry.nodes[0].y - 4}
            >
              <stop offset="0" stopColor="black" />
              <stop offset="1" stopColor="white" />
            </linearGradient>
            <mask id={maskId} maskUnits="userSpaceOnUse" {...maskBox(geometry)}>
              <rect {...maskBox(geometry)} fill={`url(#${maskId}-fade)`} />
              {geometry.nodes.map((node) => (
                <circle
                  key={`${node.x}-${node.y}`}
                  cx={node.x}
                  cy={node.y}
                  r={4}
                  fill="black"
                />
              ))}
              <circle
                ref={(el) => {
                  holeRefs.current[0] = el;
                }}
                r={PLANE_HOLE}
                fill="black"
              />
            </mask>
            <mask
              id={`${maskId}-nodes`}
              maskUnits="userSpaceOnUse"
              {...maskBox(geometry)}
            >
              <rect {...maskBox(geometry)} fill="white" />
              <circle
                ref={(el) => {
                  holeRefs.current[1] = el;
                }}
                r={PLANE_HOLE}
                fill="black"
              />
            </mask>
            <g mask={`url(#${maskId})`}>
              <path
                ref={pathRef}
                d={geometry.d}
                fill="none"
                strokeWidth="1.25"
                strokeDasharray="2 5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-foreground/25"
              />
              <motion.path
                d={geometry.d}
                fill="none"
                strokeWidth="1.25"
                stroke="var(--rail)"
                strokeLinejoin="round"
                style={{ pathLength: filled }}
              />
            </g>
            <g mask={`url(#${maskId}-nodes)`}>
              {geometry.nodes.map((node, i) => {
                const covered = i < reached;
                return (
                  <circle
                    key={items[i]?.id ?? `${node.x}-${node.y}`}
                    cx={node.x}
                    cy={node.y}
                    r={covered ? 3 : 3.25}
                    strokeWidth="1.25"
                    className={cn(
                      "transition-[fill,stroke] duration-200",
                      covered
                        ? "fill-(--rail) stroke-(--rail)"
                        : "stroke-foreground/30 fill-transparent"
                    )}
                  />
                );
              })}
            </g>
          </svg>
        )}

        {geometry && (
          <motion.div
            data-slot="rail-toc-plane"
            className="text-foreground pointer-events-none absolute top-0 left-0 -mt-2 -ml-2 size-4 drop-shadow-[0_0_2px_rgb(0_0_0/0.35)]"
            style={{ rotate: reduceMotion ? heading : turn, x, y }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="size-4 overflow-visible">
              <path
                d={PLANE}
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </motion.div>
        )}

        {items.map((item, i) => {
          const isActive = i === active;
          return (
            <li
              key={item.id}
              ref={(el) => {
                rowRefs.current[i] = el;
              }}
            >
              <button
                type="button"
                onClick={() => select(i)}
                aria-current={isActive ? "location" : undefined}
                data-active={isActive}
                className="text-muted-foreground hover:text-foreground data-[active=true]:text-foreground focus-visible:ring-ring/50 block w-full rounded-md py-1.5 pr-2 text-left text-[0.8rem] leading-5 transition-colors duration-200 outline-none focus-visible:ring-[3px] data-[active=true]:font-medium"
                style={{
                  paddingLeft: RAIL_X + (item.depth ?? 0) * indent + LABEL_GAP,
                }}
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
