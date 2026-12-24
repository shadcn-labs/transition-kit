"use client";

import {
  motion,
  MotionConfig,
  useAnimationFrame,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.3, duration: 0.45, type: "spring" } as const;
const CARRY = { damping: 46, stiffness: 900 } as const;
const SEAT = { damping: 27, stiffness: 420 } as const;
const HANG = { damping: 11, stiffness: 150 } as const;

const POINTS = 16;
const STEP = 1 / 120;
const PASSES = 14;
const GRAVITY = 2300;
const AIR = 0.986;
const DANGLE = 27;
const STIFFNESS = 0.09;
const STUB = 10;
const PLUG = { height: 14, seated: 23, width: 34 } as const;
const SLOT = 16;
const REACH = 46;
const GRASP = 22;
const CLICK_SLACK = 5;
const BEAD = 12;
const BEAD_GAP = 96;
const BEAD_SPEED = 95;

interface PatchBayItem {
  id: string;
  label: string;
  note?: string;
  icon?: React.ReactNode;
}

interface PatchBaySource extends PatchBayItem {
  /** Any CSS colour for this cable. */
  color?: string;
}

/** Target id by source id. A source that is missing is unplugged. */
type PatchBayValue = Record<string, string | undefined>;

interface Point {
  x: number;
  y: number;
}

interface Knot extends Point {
  lastX: number;
  lastY: number;
}

interface Spring {
  value: number;
  speed: number;
}

interface Pose {
  angle: Spring;
  x: Spring;
  y: Spring;
}

interface Cable {
  knots: Knot[];
  length: number;
  /** Where the cord meets the plug, and which way the plug points. */
  plug: Pose;
}

interface Goal extends Point {
  tuning: { damping: number; stiffness: number };
}

interface Held {
  id: string;
  /** Socket the plug would go into if released now. */
  over: string | null;
  /** Dragged by a pointer, or lifted by a tap or key press. */
  by: "drag" | "lift";
}

interface Bench {
  cables: Map<string, Cable>;
  calm: number;
  grip: (Point & { id: string; moved: number; pointer: number }) | null;
  jacks: Map<string, Point>;
  ports: Map<string, Point>;
  visible: boolean;
}

interface CableNodes {
  bead: SVGPathElement | null;
  group: SVGGElement | null;
  plug: HTMLButtonElement | null;
}

const createBench = (): Bench => ({
  cables: new Map(),
  calm: 0,
  grip: null,
  jacks: new Map(),
  ports: new Map(),
  visible: true,
});

const pull = (
  spring: Spring,
  target: number,
  { damping, stiffness }: { damping: number; stiffness: number }
) => {
  spring.speed +=
    ((target - spring.value) * stiffness - spring.speed * damping) * STEP;
  spring.value += spring.speed * STEP;
};

const createCable = (jack: Point): Cable => ({
  knots: Array.from({ length: POINTS }, (_, index) => {
    const x = jack.x + Math.min(index * 3, STUB);
    const y = jack.y + Math.max(0, index - 3) * 3;
    return { lastX: x, lastY: y, x, y };
  }),
  length: DANGLE,
  plug: {
    angle: { speed: 0, value: Math.PI / 2 },
    x: { speed: 0, value: jack.x + STUB },
    y: { speed: 0, value: jack.y + DANGLE - STUB },
  },
});

const pin = (knot: Knot, x: number, y: number) => {
  knot.x = x;
  knot.y = y;
  knot.lastX = x;
  knot.lastY = y;
};

const swingKnots = (knots: Knot[], until: number) => {
  for (const knot of knots.slice(2, until)) {
    const x = knot.x + (knot.x - knot.lastX) * AIR;
    const y = knot.y + (knot.y - knot.lastY) * AIR + GRAVITY * STEP * STEP;
    knot.lastX = knot.x;
    knot.lastY = knot.y;
    knot.x = x;
    knot.y = y;
  }
};

/** Keeps every stretch of cord its own length, moving only the loose knots. */
const tightenKnots = (knots: Knot[], until: number, stretch: number) => {
  for (let pass = 0; pass < PASSES; pass += 1) {
    for (let index = 2; index < POINTS; index += 1) {
      const from = knots[index - 1];
      const to = knots[index];
      const across = to.x - from.x;
      const down = to.y - from.y;
      const span = Math.hypot(across, down) || 0.001;
      const slack = (span - stretch) / span;
      const fromLoose = index > 2 && index - 1 < until ? 1 : 0;
      const toLoose = index < until ? 1 : 0;
      const share = fromLoose + toLoose;
      if (share) {
        from.x += (across * slack * fromLoose) / share;
        from.y += (down * slack * fromLoose) / share;
        to.x -= (across * slack * toLoose) / share;
        to.y -= (down * slack * toLoose) / share;
      }
    }
  }
};

/** A cord resists sharp corners, so each loose knot leans towards its neighbours. */
const straightenKnots = (knots: Knot[], until: number) => {
  for (let index = 2; index < Math.min(until, POINTS - 1); index += 1) {
    const knot = knots[index];
    const before = knots[index - 1];
    const after = knots[index + 1];
    knot.x += ((before.x + after.x) / 2 - knot.x) * STIFFNESS;
    knot.y += ((before.y + after.y) / 2 - knot.y) * STIFFNESS;
  }
};

const nearestTurn = (angle: number, from: number) =>
  angle + Math.PI * 2 * Math.round((from - angle) / (Math.PI * 2));

const stepCable = (cable: Cable, jack: Point, goal: Goal | null) => {
  const { knots, plug } = cable;
  pin(knots[0], jack.x, jack.y);
  pin(knots[1], jack.x + STUB, jack.y);
  const chord = Math.hypot(plug.x.value - jack.x - STUB, plug.y.value - jack.y);
  const wanted = goal ? chord * 1.05 + 13 : DANGLE;
  cable.length += (wanted - cable.length) * (goal ? 0.14 : 0.075);
  const until = goal ? POINTS - 2 : POINTS;
  const stretch = cable.length / (POINTS - 2);

  if (goal) {
    pull(plug.x, goal.x, goal.tuning);
    pull(plug.y, goal.y, goal.tuning);
    pull(plug.angle, nearestTurn(0, plug.angle.value), goal.tuning);
    const { value: angle } = plug.angle;
    const boot = Math.min(stretch, 9);
    const last = knots[POINTS - 1];
    last.lastX = last.x;
    last.lastY = last.y;
    last.x = plug.x.value;
    last.y = plug.y.value;
    pin(
      knots[POINTS - 2],
      last.x - Math.cos(angle) * boot,
      last.y - Math.sin(angle) * boot
    );
  }
  swingKnots(knots, until);
  straightenKnots(knots, until);
  tightenKnots(knots, until, stretch);

  if (!goal) {
    const last = knots[POINTS - 1];
    const before = knots[POINTS - 4];
    const heading = Math.atan2(last.y - before.y, last.x - before.x);
    pull(plug.angle, nearestTurn(heading, plug.angle.value), HANG);
    plug.x.value = last.x;
    plug.y.value = last.y;
    plug.x.speed = (last.x - last.lastX) / STEP;
    plug.y.speed = (last.y - last.lastY) / STEP;
  }
};

const jolt = ({ knots }: Cable) => {
  for (const [index, knot] of knots.entries()) {
    const swell = Math.sin((index / (POINTS - 1)) * Math.PI);
    knot.lastY += swell * 3.4;
  }
};

const restlessnessOf = ({ knots, plug }: Cable) => {
  let most = Math.abs(plug.angle.speed) * 0.02;
  for (const { lastX, lastY, x, y } of knots) {
    most = Math.max(most, Math.abs(x - lastX), Math.abs(y - lastY));
  }
  return most;
};

const round = (value: number) => value.toFixed(1);

const pathOf = (knots: Knot[]) => {
  let path = `M${round(knots[0].x)} ${round(knots[0].y)}`;
  for (let index = 1; index < POINTS - 1; index += 1) {
    const knot = knots[index];
    const next = knots[index + 1];
    path += `Q${round(knot.x)} ${round(knot.y)} ${round((knot.x + next.x) / 2)} ${round((knot.y + next.y) / 2)}`;
  }
  const last = knots[POINTS - 1];
  return `${path}L${round(last.x)} ${round(last.y)}`;
};

const drawCable = ({ knots, plug }: Cable, nodes: CableNodes) => {
  const path = pathOf(knots);
  for (const line of nodes.group?.children ?? []) {
    line.setAttribute("d", path);
  }
  if (nodes.plug) {
    nodes.plug.style.transform = `translate3d(${plug.x.value.toFixed(1)}px, ${(plug.y.value - PLUG.height / 2).toFixed(1)}px, 0) rotate(${plug.angle.value.toFixed(3)}rad)`;
    nodes.plug.style.opacity = "1";
  }
};

/** Cables that share a socket sit in source order, so they don't cross at the end. */
const slotOf = (
  id: string,
  target: string,
  wiring: PatchBayValue,
  sources: PatchBaySource[]
) => {
  const sharing = sources.filter((source) => wiring[source.id] === target);
  const place = sharing.findIndex((source) => source.id === id);
  return (place - (sharing.length - 1) / 2) * SLOT;
};

const socketAt = (point: Point, root: HTMLElement, bench: Bench) => {
  const frame = root.getBoundingClientRect();
  for (const row of root.querySelectorAll<HTMLElement>("[data-target]")) {
    const box = row.getBoundingClientRect();
    const inside =
      point.x > box.left - frame.left - REACH &&
      point.x < box.right - frame.left + 12 &&
      point.y > box.top - frame.top - 4 &&
      point.y < box.bottom - frame.top + 4;
    const { target = "" } = row.dataset;
    if (inside && bench.ports.has(target)) {
      return target;
    }
  }
  return null;
};

/** Plugs in one socket sit closer than their grab areas, so the nearest one wins. */
const plugNear = (point: Point, bench: Bench) => {
  let nearest: string | null = null;
  let least = GRASP;
  for (const [id, { plug }] of bench.cables) {
    const x = plug.x.value + Math.cos(plug.angle.value) * 11;
    const y = plug.y.value + Math.sin(plug.angle.value) * 11;
    const distance = Math.hypot(point.x - x, point.y - y);
    if (distance < least) {
      least = distance;
      nearest = id;
    }
  }
  return nearest;
};

const PlugArt = ({ color }: { color: string }) => (
  <svg
    viewBox="0 0 34 14"
    aria-hidden="true"
    className="block h-3.5 w-8.5 overflow-visible drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.3)]"
  >
    <rect
      x="22"
      y="4.5"
      width="11"
      height="5"
      rx="1.6"
      className="fill-zinc-400"
    />
    <rect
      x="22"
      y="5.3"
      width="10"
      height="1.2"
      rx="0.6"
      className="fill-white/70"
    />
    <rect x="27.5" y="4.5" width="1.2" height="5" className="fill-zinc-700" />
    <path d="M-1 4.6 6 2.4v9.2L-1 9.4Z" fill={color} />
    <rect
      x="5"
      y="0.5"
      width="18"
      height="13"
      rx="3.2"
      className="fill-zinc-800 dark:fill-zinc-200"
    />
    <rect x="9" y="0.5" width="3" height="13" fill={color} />
    <rect
      x="7"
      y="2"
      width="14"
      height="1.4"
      rx="0.7"
      className="fill-white/25 dark:fill-white/80"
    />
  </svg>
);

const CARD =
  "relative flex h-15 items-center gap-2.5 rounded-xl border border-border/60 bg-card px-3 shadow-[0_1px_2px_rgb(0_0_0/0.05)] dark:border-white/[0.07] dark:shadow-none @max-[30rem]:gap-2 @max-[30rem]:px-2";

const Face = ({ icon, label, note }: PatchBayItem) => (
  <>
    {icon ? (
      <span
        aria-hidden="true"
        className="bg-muted text-muted-foreground grid size-8 shrink-0 place-items-center rounded-lg transition-colors group-data-[live]:text-foreground @max-[30rem]:hidden [&_svg]:size-4"
      >
        {icon}
      </span>
    ) : null}
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-sm font-medium @max-[30rem]:text-xs">
        {label}
      </span>
      {note ? (
        <span className="text-muted-foreground block truncate text-xs @max-[30rem]:text-[11px]">
          {note}
        </span>
      ) : null}
    </span>
  </>
);

const TargetRow = ({
  item,
  carrying,
  hot,
  plugs,
  onPick,
}: {
  item: PatchBayItem;
  carrying: boolean;
  hot: boolean;
  plugs: number;
  onPick: () => void;
}) => {
  const [seen, setSeen] = React.useState(plugs);
  const [clicks, setClicks] = React.useState(0);
  if (seen !== plugs) {
    setSeen(plugs);
    if (plugs > seen) {
      setClicks(clicks + 1);
    }
  }
  return (
    <motion.li
      key={item.id}
      data-slot="patch-bay-target"
      data-target={item.id}
      data-live={plugs > 0 ? "" : undefined}
      initial={false}
      animate={{ x: hot ? 4 : 0 }}
      className={cn(
        CARD,
        "group pl-5 transition-[border-color,box-shadow] @max-[30rem]:pl-4",
        carrying && "border-foreground/20 dark:border-white/20",
        hot && "border-foreground/50 shadow-md dark:border-white/50"
      )}
    >
      <span
        data-port={item.id}
        aria-hidden="true"
        style={{ height: Math.max(1, plugs) * SLOT + 4 }}
        className="bg-background border-border pointer-events-none absolute top-1/2 -left-[5px] w-2.5 -translate-y-1/2 rounded-[5px] border shadow-[inset_0_1px_2px_rgb(0_0_0/0.25)] transition-[height] duration-200 dark:border-white/20"
      >
        {clicks > 0 ? (
          <motion.span
            key={clicks}
            initial={{ opacity: 0.7, scale: 0.4 }}
            animate={{ opacity: 0, scale: 2.4 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="border-foreground absolute top-1/2 left-1/2 -mt-3.5 -ml-3.5 size-7 rounded-full border-2"
          />
        ) : null}
      </span>
      <Face {...item} />
      <span
        aria-hidden="true"
        className="bg-foreground/15 size-1.5 shrink-0 rounded-full transition-colors duration-300 group-data-[live]:bg-emerald-500 group-data-[live]:shadow-[0_0_0_3px] group-data-[live]:shadow-emerald-500/20"
      />
      {carrying ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Plug into ${item.label}`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onPick}
          className="absolute inset-0 cursor-pointer rounded-xl"
        />
      ) : null}
    </motion.li>
  );
};

type PatchBayProps = Omit<
  React.ComponentProps<"div">,
  "children" | "defaultValue"
> & {
  sources: PatchBaySource[];
  targets: PatchBayItem[];
  value?: PatchBayValue;
  defaultValue?: PatchBayValue;
  onValueChange?: (value: PatchBayValue) => void;
  /** Runs light along the plugged cables. */
  flow?: boolean;
};

const nameOf = (list: PatchBayItem[], id?: string | null) =>
  list.find((item) => item.id === id)?.label ?? "";

const EMPTY: PatchBayValue = {};

const PatchBay = ({
  sources,
  targets,
  value: valueProp,
  defaultValue = EMPTY,
  onValueChange,
  flow = true,
  className,
  "aria-label": ariaLabel = "Connections",
  ref,
  ...props
}: PatchBayProps) => {
  const reduced = useReducedMotion() ?? false;
  const helpId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const nodes = React.useRef(new Map<string, CableNodes>());
  const benchRef = React.useRef<Bench | null>(null);
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const [held, setHeld] = React.useState<Held | null>(null);
  const [status, setStatus] = React.useState("");
  const askedRef = React.useRef<string | null>(null);
  const announcedRef = React.useRef(value);

  const wiring = held ? { ...value, [held.id]: held.over ?? undefined } : value;
  const wiringKey = JSON.stringify([wiring, held]);

  const getBench = React.useCallback(() => {
    benchRef.current ??= createBench();
    return benchRef.current;
  }, []);

  const nodesOf = (id: string) => {
    const known = nodes.current.get(id);
    if (known) {
      return known;
    }
    const fresh: CableNodes = { bead: null, group: null, plug: null };
    nodes.current.set(id, fresh);
    return fresh;
  };

  const connect = (id: string, target: string | null) => {
    setHeld(null);
    if ((value[id] ?? null) === target) {
      return;
    }
    const { [id]: _, ...rest } = value;
    const next = target ? { ...rest, [id]: target } : rest;
    const cable = getBench().cables.get(id);
    if (target && cable && !reduced) {
      jolt(cable);
    }
    askedRef.current = id;
    setStatus("");
    setUncontrolled(next);
    onValueChange?.(next);
  };

  const lift = (id: string) => {
    if (held?.id === id) {
      connect(id, held.over ?? value[id] ?? null);
      return;
    }
    askedRef.current = null;
    setHeld({ by: "lift", id, over: value[id] ?? null });
    setStatus(`${nameOf(sources, id)} picked up. Choose where to plug it in.`);
  };

  React.useLayoutEffect(() => {
    const { current: root } = rootRef;
    if (!root) {
      return;
    }
    const bench = getBench();
    const measure = () => {
      const frame = root.getBoundingClientRect();
      for (const [name, spots] of [
        ["jack", bench.jacks],
        ["port", bench.ports],
      ] as const) {
        spots.clear();
        for (const node of root.querySelectorAll<HTMLElement>(
          `[data-${name}]`
        )) {
          const card = node.parentElement?.getBoundingClientRect() ?? frame;
          spots.set(node.dataset[name] ?? "", {
            x: (name === "jack" ? card.right : card.left) - frame.left,
            y: card.top + card.height / 2 - frame.top,
          });
        }
      }
      bench.calm = 0;
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    const sight = new IntersectionObserver(([entry]) => {
      bench.visible = entry?.isIntersecting ?? true;
    });
    sight.observe(root);
    return () => {
      resize.disconnect();
      sight.disconnect();
    };
  }, [getBench, sources, targets]);

  React.useEffect(() => {
    getBench().calm = 0;
  }, [flow, getBench, reduced, wiringKey]);

  React.useEffect(() => {
    const { cables } = getBench();
    for (const id of cables.keys()) {
      if (!sources.some((source) => source.id === id)) {
        cables.delete(id);
      }
    }
  }, [getBench, sources]);

  React.useEffect(() => {
    const { current: id } = askedRef;
    const { current: before } = announcedRef;
    announcedRef.current = value;
    if (id === null || (before[id] ?? null) === (value[id] ?? null)) {
      return;
    }
    askedRef.current = null;
    const source = nameOf(sources, id);
    setStatus(
      value[id]
        ? `${source} plugged into ${nameOf(targets, value[id])}`
        : `${source} unplugged`
    );
  }, [sources, targets, value]);

  const goalFor = (id: string, jack: Point): Goal | null => {
    const { grip, ports } = getBench();
    const target = wiring[id];
    const port = target ? ports.get(target) : undefined;
    const carried = held?.id === id;
    if (carried && held.by === "drag" && grip) {
      const free = { x: grip.x - PLUG.width / 2, y: grip.y };
      if (!port || !target) {
        return { ...free, tuning: CARRY };
      }
      const near = {
        x: port.x - PLUG.width - 5,
        y: port.y + slotOf(id, target, wiring, sources),
      };
      return {
        tuning: CARRY,
        x: near.x + (free.x - near.x) * 0.14,
        y: near.y + (free.y - near.y) * 0.14,
      };
    }
    if (port && target) {
      const depth = carried ? PLUG.width + 8 : PLUG.seated;
      return {
        tuning: SEAT,
        x: port.x - depth,
        y: port.y + slotOf(id, target, wiring, sources),
      };
    }
    return carried ? { tuning: SEAT, x: jack.x + 34, y: jack.y } : null;
  };

  const runBeads = (time: number) => {
    for (const { id } of sources) {
      const line = nodesOf(id).bead;
      if (line) {
        const offset = ((time / 1000) * BEAD_SPEED) % (BEAD + BEAD_GAP);
        line.style.strokeDashoffset = String(-offset);
      }
    }
  };

  useAnimationFrame((time, delta) => {
    const bench = getBench();
    if (!bench.visible) {
      return;
    }
    runBeads(time);
    if (bench.calm > 30) {
      return;
    }
    const steps = reduced
      ? 260
      : Math.max(1, Math.round(Math.min(delta / 1000, 0.034) / STEP));
    let most = 0;
    for (const { id } of sources) {
      const jack = bench.jacks.get(id);
      if (jack) {
        const cable = bench.cables.get(id) ?? createCable(jack);
        bench.cables.set(id, cable);
        const goal = goalFor(id, jack);
        for (let step = 0; step < steps; step += 1) {
          stepCable(cable, jack, goal);
        }
        most = Math.max(most, restlessnessOf(cable));
        drawCable(cable, nodesOf(id));
      }
    }
    bench.calm = most < 0.012 ? bench.calm + 1 : 0;
  });

  const pointIn = (event: React.PointerEvent): Point => {
    const frame = rootRef.current?.getBoundingClientRect();
    return {
      x: event.clientX - (frame?.left ?? 0),
      y: event.clientY - (frame?.top ?? 0),
    };
  };

  const handlePointerDown = (event: React.PointerEvent, touched: string) => {
    const bench = getBench();
    if (event.button !== 0 || bench.grip) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointIn(event);
    bench.grip = {
      ...point,
      id: plugNear(point, bench) ?? touched,
      moved: 0,
      pointer: event.pointerId,
    };
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    const bench = getBench();
    const { grip } = bench;
    const { current: root } = rootRef;
    if (grip?.pointer !== event.pointerId || !root) {
      return;
    }
    const point = pointIn(event);
    grip.moved += Math.hypot(point.x - grip.x, point.y - grip.y);
    grip.x = point.x;
    grip.y = point.y;
    bench.calm = 0;
    if (grip.moved < CLICK_SLACK) {
      return;
    }
    const over = socketAt(point, root, bench);
    if (held?.id !== grip.id || held.by !== "drag" || held.over !== over) {
      setHeld({ by: "drag", id: grip.id, over });
    }
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    const bench = getBench();
    const { grip } = bench;
    if (grip?.pointer !== event.pointerId) {
      return;
    }
    bench.grip = null;
    bench.calm = 0;
    nodesOf(grip.id).plug?.focus({ preventScroll: true });
    if (grip.moved < CLICK_SLACK) {
      lift(grip.id);
    } else {
      connect(grip.id, held?.over ?? null);
    }
  };

  const cancel = () => {
    getBench().grip = null;
    setHeld(null);
  };

  const grabbing = (id: string) => ({
    onLostPointerCapture: () => {
      if (getBench().grip) {
        cancel();
      }
    },
    onPointerCancel: cancel,
    onPointerDown: (event: React.PointerEvent) => handlePointerDown(event, id),
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
  });

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    id: string
  ) => {
    const lifted = held?.id === id;
    const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === "Enter" || event.key === " ") {
      lift(id);
    } else if (event.key === "Escape" && held) {
      event.stopPropagation();
      cancel();
      setStatus("Put back");
    } else if (event.key === "Delete" || event.key === "Backspace") {
      connect(id, null);
    } else if (move && lifted && targets.length) {
      const at = targets.findIndex((target) => target.id === held.over);
      const from = at === -1 && move === -1 ? 0 : at;
      const next = targets[(from + move + targets.length) % targets.length];
      setHeld({ by: "lift", id, over: next.id });
      setStatus(next.label);
    } else {
      return;
    }
    event.preventDefault();
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        ref={rootRef}
        role="group"
        aria-label={ariaLabel}
        data-slot="patch-bay"
        data-carrying={held ? "" : undefined}
        {...props}
        className={cn(
          "@container text-foreground relative isolate w-full select-none",
          className
        )}
      >
        <div className="grid grid-cols-[1fr_minmax(6rem,0.85fr)_1fr]">
          <ul data-slot="patch-bay-sources" className="flex flex-col gap-3">
            {sources.map((source) => (
              <li
                key={source.id}
                data-slot="patch-bay-source"
                data-live={wiring[source.id] ? "" : undefined}
                className={cn(CARD, "group")}
              >
                <Face {...source} />
                <span
                  data-jack={source.id}
                  aria-hidden="true"
                  style={{ background: source.color ?? "currentColor" }}
                  className="absolute top-1/2 -right-1 h-3.5 w-2 -translate-y-1/2 rounded-[3px]"
                />
              </li>
            ))}
          </ul>
          <ul
            data-slot="patch-bay-targets"
            className="relative z-20 col-start-3 flex flex-col gap-3"
          >
            {targets.map((target) => (
              <TargetRow
                key={target.id}
                item={target}
                carrying={held?.by === "lift"}
                hot={held?.over === target.id}
                plugs={
                  sources.filter(({ id }) => wiring[id] === target.id).length
                }
                onPick={() => held && connect(held.id, target.id)}
              />
            ))}
          </ul>
        </div>

        <svg
          aria-hidden="true"
          data-slot="patch-bay-cables"
          className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible"
        >
          {sources.map(({ color = "currentColor", id }) => (
            <g
              key={id}
              ref={(node) => {
                nodesOf(id).group = node;
              }}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                transform="translate(0 7)"
                strokeWidth={5}
                className="stroke-black/[0.07] dark:stroke-black/40"
              />
              <path strokeWidth={7.5} className="stroke-background" />
              <path stroke={color} strokeWidth={4.5} />
              <path
                transform="translate(0 -1)"
                strokeWidth={1}
                className="stroke-white/35"
              />
              {flow && !reduced && value[id] && held?.id !== id ? (
                <path
                  ref={(node) => {
                    nodesOf(id).bead = node;
                  }}
                  strokeWidth={2.4}
                  strokeDasharray={`${BEAD} ${BEAD_GAP}`}
                  className="stroke-white"
                />
              ) : null}
              <path
                {...grabbing(id)}
                pointerEvents="stroke"
                stroke="transparent"
                strokeWidth={20}
                className="cursor-grab touch-none active:cursor-grabbing"
              />
            </g>
          ))}
        </svg>

        {sources.map(({ color = "currentColor", id, label }) => (
          <button
            key={id}
            ref={(node) => {
              nodesOf(id).plug = node;
            }}
            type="button"
            data-slot="patch-bay-plug"
            aria-label={
              value[id]
                ? `${label}, plugged into ${nameOf(targets, value[id])}`
                : `${label}, unplugged`
            }
            aria-describedby={helpId}
            aria-pressed={held?.id === id}
            {...grabbing(id)}
            onKeyDown={(event) => handleKeyDown(event, id)}
            onBlur={() => {
              if (held?.id === id && held.by === "lift") {
                setHeld(null);
              }
            }}
            onClick={(event) => {
              if (event.detail === 0) {
                lift(id);
              }
            }}
            style={{ opacity: 0, transformOrigin: "0 50%" }}
            className={cn(
              "focus-visible:ring-ring/50 absolute top-0 left-0 z-10 cursor-grab touch-none rounded-md outline-none before:absolute before:-inset-3 focus-visible:ring-[3px] active:cursor-grabbing",
              held?.id === id && "z-30"
            )}
          >
            <PlugArt color={color} />
          </button>
        ))}
        <p id={helpId} hidden>
          Press Enter to pick up the plug, the arrow keys to choose a socket and
          Enter to plug it in. Delete unplugs it.
        </p>
        <p role="status" className="sr-only">
          {status}
        </p>
      </div>
    </MotionConfig>
  );
};

export { PatchBay };
export type { PatchBayItem, PatchBayProps, PatchBaySource, PatchBayValue };
