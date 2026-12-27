"use client";

import { Plane, Ship, Truck } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  motionValue,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.18, duration: 0.5, type: "spring" } as const;
const GROUND = 200;
const DEPART = 330;
const ARRIVE = 270;
const ICONS = { air: Plane, road: Truck, sea: Ship };
const TRIPS = {
  air: { length: 1900, seconds: 3.4 },
  road: { length: 1500, seconds: 3.4 },
  sea: { length: 1300, seconds: 4 },
};

type CourierMode = keyof typeof TRIPS;

interface CourierOption {
  id: string;
  label: string;
  mode: CourierMode;
  /** Days in transit. */
  days: number;
  /** 0 is shown as "Free". */
  price: number;
  /** One short line, such as "Signature on delivery". */
  note?: string;
}

interface Trip {
  id: number;
  mode: CourierMode;
  progress: MotionValue<number>;
}

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

const ridge = (base: number, height: number, stretch: number) => {
  const points = Array.from({ length: 80 }, (_, index) => {
    const x = index * 40 - 100;
    const y =
      base -
      height *
        (0.5 +
          0.32 * Math.sin(x / stretch) +
          0.18 * Math.sin(x / (stretch * 0.43) + 2));
    return `${x} ${y.toFixed(1)}`;
  });
  return `M-100 260L${points.join("L")}L3060 260Z`;
};

const swell = (base: number, height: number) =>
  `M-200 ${base}${Array.from({ length: 16 }, () => `q15 ${-height} 30 0t30 0`).join("")}V260H-200Z`;

const FAR_HILLS = ridge(168, 58, 150);
const NEAR_HILLS = ridge(196, 48, 96);
const BACK_SWELL = swell(196, 5);
const FRONT_SWELL = swell(210, 7);

const Layer = ({
  camera,
  depth,
  children,
}: {
  camera: MotionValue<number>;
  depth: number;
  children: React.ReactNode;
}) => {
  const x = useTransform(camera, (value) => -value * depth);
  return <motion.g style={{ x }}>{children}</motion.g>;
};

const Swell = ({
  camera,
  depth,
  ...props
}: Omit<React.ComponentProps<typeof motion.path>, "style"> & {
  camera: MotionValue<number>;
  depth: number;
}) => {
  const x = useTransform(camera, (value) => -((value * depth) % 60));
  return <motion.path style={{ x }} {...props} />;
};

const Tree = ({ x, size = 1 }: { x: number; size?: number }) => (
  <g transform={`translate(${x} ${GROUND}) scale(${size})`}>
    <rect
      x={-2}
      y={-16}
      width={4}
      height={16}
      className="fill-stone-500 dark:fill-stone-700"
    />
    <ellipse
      cy={-30}
      rx={13}
      ry={18}
      className="fill-emerald-600 dark:fill-emerald-900"
    />
    <path
      d="M0-48A13 18 0 0 1 0-12 20 24 0 0 0 0-48Z"
      className="fill-emerald-700/50 dark:fill-black/20"
    />
  </g>
);

const Pine = ({ x, size = 1 }: { x: number; size?: number }) => (
  <g transform={`translate(${x} ${GROUND}) scale(${size})`}>
    <path
      d="M0-58 12-34H7L17-8H-17L-7-34H-12Z"
      className="fill-teal-700 dark:fill-teal-950"
    />
    <rect
      x={-2}
      y={-8}
      width={4}
      height={8}
      className="fill-stone-600 dark:fill-stone-800"
    />
  </g>
);

const Barn = ({ x }: { x: number }) => (
  <g transform={`translate(${x} ${GROUND})`}>
    <path
      d="M-34 0V-34L0-56 34-34V0Z"
      className="fill-red-600 dark:fill-red-950"
    />
    <path
      d="M-39-31 0-57 39-31"
      fill="none"
      strokeWidth={5}
      strokeLinejoin="round"
      className="stroke-stone-100 dark:stroke-stone-600"
    />
    <path
      d="M-13 0V-25H13V0M-13-25 13 0M13-25-13 0"
      fill="none"
      strokeWidth={2}
      className="stroke-red-100 dark:stroke-stone-500"
    />
    <rect
      x={48}
      y={-50}
      width={20}
      height={50}
      className="fill-stone-300 dark:fill-stone-700"
    />
    <path
      d="M48-50A10 11 0 0 1 68-50Z"
      className="fill-stone-400 dark:fill-stone-600"
    />
  </g>
);

const Windmill = ({ x, spin }: { x: number; spin: MotionValue<number> }) => (
  <g transform={`translate(${x} ${GROUND})`}>
    <path
      d="M-3 0-1.2-88H1.2L3 0Z"
      className="fill-stone-100 dark:fill-slate-500"
    />
    <g transform="translate(0 -88)">
      <motion.g style={{ rotate: spin }}>
        <circle r={36} fill="none" />
        {[0, 120, 240].map((angle) => (
          <path
            key={angle}
            d="M-1.5 0C-4-12-2-28 0-36 2-28 2.5-12 1.5 0Z"
            transform={`rotate(${angle})`}
            className="fill-white dark:fill-slate-400"
          />
        ))}
      </motion.g>
      <circle r={3} className="fill-stone-300 dark:fill-slate-600" />
    </g>
  </g>
);

const PlaceName = ({
  x,
  y,
  children,
}: {
  x: number;
  y: number;
  children: string;
}) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    paintOrder="stroke"
    strokeWidth={5}
    strokeLinejoin="round"
    className="fill-foreground stroke-background text-[13px] font-medium"
  >
    {children}
  </text>
);

const Studio = ({ x, name }: { x: number; name: string }) => (
  <g transform={`translate(${x} ${GROUND})`}>
    <rect
      x={-48}
      y={-74}
      width={96}
      height={74}
      className="fill-stone-100 dark:fill-stone-700"
    />
    <rect
      x={-52}
      y={-80}
      width={104}
      height={8}
      rx={1}
      className="fill-stone-700 dark:fill-stone-900"
    />
    {[-36, -8, 20].map((left) => (
      <rect
        key={left}
        x={left}
        y={-62}
        width={16}
        height={18}
        rx={1}
        className="fill-sky-300 dark:fill-amber-200"
      />
    ))}
    <rect
      x={-38}
      y={-32}
      width={36}
      height={32}
      className="fill-stone-300 dark:fill-stone-900"
    />
    <path
      d="M-38-24H-2M-38-16H-2M-38-8H-2"
      strokeWidth={1.5}
      className="stroke-stone-400 dark:stroke-stone-700"
    />
    <path d="M6-34H44L48-24H2Z" className="fill-(--courier-route-accent)" />
    <rect
      x={8}
      y={-24}
      width={32}
      height={16}
      className="fill-sky-200 dark:fill-amber-200/90"
    />
    <PlaceName x={0} y={-92}>
      {name}
    </PlaceName>
  </g>
);

const Home = ({
  x,
  name,
  arrived,
}: {
  x: number;
  name: string;
  arrived: boolean;
}) => {
  const glow = arrived
    ? "fill-amber-200 dark:fill-amber-200"
    : "fill-sky-300 dark:fill-slate-800";
  return (
    <g transform={`translate(${x} ${GROUND})`}>
      <rect
        x={18}
        y={-78}
        width={11}
        height={26}
        className="fill-stone-500 dark:fill-stone-800"
      />
      <rect
        x={-38}
        y={-46}
        width={76}
        height={46}
        className="fill-orange-50 dark:fill-stone-600"
      />
      <path
        d="M-47-44 0-80 47-44Z"
        className="fill-stone-700 dark:fill-stone-900"
      />
      <circle
        cy={-57}
        r={6}
        className={cn("transition-colors duration-500", glow)}
      />
      <rect
        x={-29}
        y={-36}
        width={20}
        height={18}
        rx={1}
        className={cn("transition-colors duration-500", glow)}
      />
      <path
        d="M-19-36V-18M-29-27H-9"
        strokeWidth={1.5}
        className="stroke-orange-50 dark:stroke-stone-600"
      />
      <rect
        x={6}
        y={-32}
        width={19}
        height={32}
        rx={1}
        className="fill-(--courier-route-accent)"
      />
      <circle cx={21} cy={-15} r={1.5} className="fill-amber-100" />
      <AnimatePresence>
        {arrived ? (
          <motion.g
            key="parcel"
            initial={{ opacity: 0, y: -34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ bounce: 0.4, duration: 0.6, type: "spring" }}
          >
            <rect
              x={-12}
              y={-15}
              width={17}
              height={15}
              rx={1}
              className="fill-amber-600 dark:fill-amber-700"
            />
            <rect
              x={-6}
              y={-15}
              width={5}
              height={15}
              className="fill-amber-200 dark:fill-amber-400"
            />
          </motion.g>
        ) : null}
      </AnimatePresence>
      <PlaceName x={0} y={-92}>
        {name}
      </PlaceName>
    </g>
  );
};

const Wheel = ({ x, spin }: { x: number; spin: MotionValue<number> }) => (
  <g transform={`translate(${x} 0)`}>
    <motion.g style={{ rotate: spin }}>
      <circle r={8} className="fill-stone-800 dark:fill-stone-950" />
      <circle r={3.6} className="fill-stone-300 dark:fill-stone-500" />
      <path
        d="M-3.6 0H3.6M0-3.6V3.6"
        strokeWidth={1.2}
        className="stroke-stone-600"
      />
    </motion.g>
  </g>
);

const TruckArt = ({ camera }: { camera: MotionValue<number> }) => {
  const spin = useTransform(camera, (value) => (value / 8) * (180 / Math.PI));
  const bob = useTransform(camera, (value) => Math.sin(value / 23) * 0.9);
  return (
    <g transform={`translate(0 ${GROUND + 3})`}>
      <path
        d="M50-14 150-30V14L50-8Z"
        className="hidden fill-amber-100/15 dark:block"
      />
      <ellipse cy={8} rx={56} ry={3} className="fill-black/15" />
      <motion.g style={{ y: bob }}>
        <rect
          x={-54}
          y={-50}
          width={70}
          height={46}
          rx={3}
          className="fill-white dark:fill-stone-200"
        />
        <rect
          x={-54}
          y={-18}
          width={70}
          height={6}
          className="fill-(--courier-route-accent)"
        />
        <path
          d="M-31-41H-9V-25H-31ZM-20-41V-25"
          fill="none"
          strokeWidth={2}
          strokeLinejoin="round"
          className="stroke-(--courier-route-accent)"
        />
        <path
          d="M19-38H35C39-38 41-36 43-32L48-21C51-20 52-18 52-15V-4H19Z"
          className="fill-(--courier-route-accent)"
        />
        <path
          d="M25-32H34C36-32 37-31 38-29L42-20H25Z"
          className="fill-sky-100 dark:fill-slate-700"
        />
        <rect
          x={47}
          y={-15}
          width={5}
          height={5}
          rx={1.5}
          className="fill-amber-200"
        />
        <rect
          x={-54}
          y={-6}
          width={106}
          height={5}
          rx={1}
          className="fill-stone-700 dark:fill-stone-800"
        />
      </motion.g>
      <Wheel x={-36} spin={spin} />
      <Wheel x={34} spin={spin} />
    </g>
  );
};

const altitude = (progress: number) =>
  108 * (smooth(0.1, 0.36, progress) - smooth(0.66, 0.93, progress));

const PlaneArt = ({ progress }: { progress: MotionValue<number> }) => {
  const y = useTransform(progress, (value) => GROUND - 11 - altitude(value));
  const rotate = useTransform(
    progress,
    (value) => (altitude(value - 0.012) - altitude(value + 0.012)) * 1.2
  );
  const gear = useTransform(progress, [0.16, 0.24, 0.76, 0.84], [1, 0, 0, 1]);
  const shadow = useTransform(progress, (value) => 0.2 - altitude(value) / 760);
  return (
    <>
      <motion.ellipse
        cy={GROUND + 5}
        rx={58}
        ry={3}
        className="fill-black"
        style={{ opacity: shadow }}
      />
      <motion.g style={{ y }}>
        <motion.g style={{ rotate }}>
          <motion.g style={{ opacity: gear }}>
            <path
              d="M-6 0V11M40 0V11"
              strokeWidth={2.5}
              className="stroke-stone-500"
            />
            <circle
              cx={-6}
              cy={12}
              r={4}
              className="fill-stone-800 dark:fill-stone-950"
            />
            <circle
              cx={40}
              cy={12}
              r={3.4}
              className="fill-stone-800 dark:fill-stone-950"
            />
          </motion.g>
          <path
            d="M-58-12-74-42H-60L-36-14Z"
            className="fill-(--courier-route-accent)"
          />
          <path
            d="M-66-12C-50-18-30-19 0-19H36C52-19 64-11 68-5 62 2 50 4 34 4H-22C-40 4-56-2-66-12Z"
            className="fill-white dark:fill-stone-200"
          />
          <path
            d="M-46 1C-20 4 50 6 67-5 62 2 50 4 34 4H-22C-32 4-40 3-46 1Z"
            className="fill-(--courier-route-accent)"
          />
          <path
            d="M46-15C54-14 59-11 62-8H46Z"
            className="fill-sky-200 dark:fill-slate-700"
          />
          <path
            d="M-24-15H-4V-3H-24ZM-14-15V-3"
            fill="none"
            strokeWidth={1.8}
            strokeLinejoin="round"
            className="stroke-(--courier-route-accent)"
          />
          <path
            d="M22-3-16 20H-30L-8-3Z"
            className="fill-stone-300 dark:fill-stone-400"
          />
          <rect
            x={-12}
            y={5}
            width={20}
            height={8}
            rx={4}
            className="fill-stone-600 dark:fill-stone-700"
          />
          <path
            d="M-60-12-76-17H-66L-46-12Z"
            className="fill-stone-300 dark:fill-stone-400"
          />
        </motion.g>
      </motion.g>
    </>
  );
};

const CONTAINERS = [
  { id: "a", tint: "fill-(--courier-route-accent)", x: -50, y: -32 },
  { id: "b", tint: "fill-sky-600 dark:fill-sky-800", x: -24, y: -32 },
  { id: "c", tint: "fill-amber-400 dark:fill-amber-600", x: 2, y: -32 },
  { id: "d", tint: "fill-emerald-600 dark:fill-emerald-800", x: 28, y: -32 },
  { id: "e", tint: "fill-amber-400 dark:fill-amber-600", x: -50, y: -46 },
  { id: "f", tint: "fill-(--courier-route-accent)", x: -24, y: -46 },
  { id: "g", tint: "fill-sky-600 dark:fill-sky-800", x: 2, y: -46 },
];

const calm = (value: number) => smooth(0, 0.1, value) - smooth(0.9, 1, value);

const ShipArt = ({ progress }: { progress: MotionValue<number> }) => {
  const y = useTransform(
    progress,
    (value) => GROUND - 2 + Math.sin(value * 34) * 2.4 * calm(value)
  );
  const rotate = useTransform(
    progress,
    (value) => Math.cos(value * 34) * 1.6 * calm(value)
  );
  return (
    <motion.g style={{ y }}>
      <motion.g style={{ rotate }}>
        <rect
          x={-80}
          y={-60}
          width={24}
          height={44}
          rx={1.5}
          className="fill-white dark:fill-stone-300"
        />
        <path
          d="M-77-54H-59V-48H-77Z"
          className="fill-sky-300 dark:fill-amber-200"
        />
        <path
          d="M-76-41H-60M-76-34H-60M-76-27H-60"
          strokeWidth={2}
          strokeDasharray="3 3"
          className="stroke-stone-400 dark:stroke-amber-200/70"
        />
        <rect
          x={-74}
          y={-73}
          width={10}
          height={14}
          className="fill-(--courier-route-accent)"
        />
        {CONTAINERS.map(({ id, tint, x, y: top }) => (
          <g key={id}>
            <rect x={x} y={top} width={25} height={13} className={tint} />
            <path
              d={`M${x + 6} ${top + 2}v9m4.5-9v9m4.5-9v9m4.5-9v9`}
              className="stroke-black/15"
            />
          </g>
        ))}
        <path
          d="M-88-19H64L92-26C88-10 82 4 72 16H-76C-84 6-87-6-88-19Z"
          className="fill-stone-800 dark:fill-stone-950"
        />
        <path
          d="M-87-13-88-19H64L92-26 90-19 66-13Z"
          className="fill-(--courier-route-accent)"
        />
      </motion.g>
    </motion.g>
  );
};

const Cloud = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <path
    d="M-32 10C-42 10-42-4-30-4-28-18-8-20-3-9 6-16 20-10 19-1 32-3 34 10 24 10Z"
    transform={`translate(${x} ${y}) scale(${size})`}
    className="fill-white/90 dark:fill-slate-600/70"
  />
);

const Sky = () => (
  <>
    <circle
      cx={440}
      cy={46}
      r={16}
      className="fill-amber-300 dark:fill-slate-200"
    />
    <circle
      cx={433}
      cy={41}
      r={14}
      className="hidden fill-slate-900 dark:block"
    />
    <g className="hidden fill-white/70 dark:block">
      {[
        [122, 30],
        [168, 66],
        [214, 24],
        [262, 52],
        [318, 20],
        [366, 60],
        [396, 28],
        [486, 78],
        [60, 48],
        [544, 34],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={1.1} />
      ))}
    </g>
  </>
);

const Land = ({ width }: { width: number }) => (
  <rect
    x={-100}
    y={GROUND - 1}
    width={width}
    height={70}
    className="fill-emerald-500/75 dark:fill-emerald-950"
  />
);

const Journey = React.memo(
  ({
    trip,
    from,
    to,
    arrived,
  }: {
    trip: Trip;
    from: string;
    to: string;
    arrived: boolean;
  }) => {
    const { mode, progress } = trip;
    const { length } = TRIPS[mode];
    const camera = useTransform(progress, (value) => value * length);
    const screenX = useTransform(progress, [0, 1], [DEPART, ARRIVE]);
    const spin = useTransform(camera, (value) => value * 0.7);
    const end = length + 430;
    const trees = Array.from(
      { length: Math.floor(length / 150) },
      (_, index) => ({
        size: 0.75 + ((index * 7) % 5) * 0.1,
        x: 330 + index * 150 + ((index * 53) % 60),
      })
    );

    return (
      <svg
        aria-hidden
        viewBox="0 0 600 250"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        <Sky />
        <Layer camera={camera} depth={0.12}>
          {[90, 260, 420, 640, 800].map((x, index) => (
            <Cloud
              key={x}
              x={x}
              y={34 + ((index * 29) % 48)}
              size={0.6 + (index % 3) * 0.15}
            />
          ))}
        </Layer>
        <Layer camera={camera} depth={0.2}>
          <path
            d={FAR_HILLS}
            className="fill-emerald-100 dark:fill-slate-800"
          />
        </Layer>

        {mode === "sea" ? (
          <>
            <Layer camera={camera} depth={0.45}>
              <path
                d="M430 200C450 170 480 176 500 160 530 150 560 176 590 200Z"
                className="fill-emerald-400 dark:fill-emerald-950"
              />
              <g transform="translate(505 162)">
                <path
                  d="M-6 0-4-40H4L6 0Z"
                  className="fill-white dark:fill-stone-400"
                />
                <path
                  d="M-5-14H5L5.6-4H-5.6ZM-4.4-34H4.4V-27H-4.6Z"
                  className="fill-red-500 dark:fill-red-900"
                />
                <path d="M-6-40V-49H6V-40Z" className="fill-amber-300" />
                <path
                  d="M-8-49 0-57 8-49Z"
                  className="fill-red-600 dark:fill-red-900"
                />
              </g>
              {[690, 860].map((x) => (
                <g key={x} transform={`translate(${x} 196)`}>
                  <path
                    d="M-1-6V-46L-20-8ZM2-6V-40L18-8Z"
                    className="fill-white dark:fill-slate-400"
                  />
                  <path
                    d="M-22-5H22L15 5H-15Z"
                    className="fill-red-500 dark:fill-red-900"
                  />
                </g>
              ))}
            </Layer>
            <Swell
              camera={camera}
              depth={0.8}
              d={BACK_SWELL}
              className="fill-sky-400 dark:fill-sky-950"
            />
          </>
        ) : (
          <>
            <Layer camera={camera} depth={0.45}>
              <path
                d={NEAR_HILLS}
                className="fill-emerald-300/80 dark:fill-slate-700/80"
              />
              {[260, 480, 540, 740, 900, 960].map((x) => (
                <Pine key={x} x={x} size={0.7} />
              ))}
              <Windmill x={640} spin={spin} />
              <Windmill x={715} spin={spin} />
            </Layer>
          </>
        )}

        <Layer camera={camera} depth={1}>
          {mode === "sea" ? (
            <>
              <path
                d={`M-100 ${GROUND - 1}H232V260H-100Z`}
                className="fill-stone-400 dark:fill-stone-800"
              />
              <path
                d={`M${length + 368} ${GROUND - 1}H${length + 900}V260H${length + 368}Z`}
                className="fill-stone-400 dark:fill-stone-800"
              />
              {[0, length + 368].map((x) => (
                <rect
                  key={x}
                  x={x || -100}
                  y={GROUND - 1}
                  width={x ? 532 : 332}
                  height={6}
                  className="fill-stone-300 dark:fill-stone-600"
                />
              ))}
              {[620, 1010, 1330].map((x) => (
                <g key={x} transform={`translate(${x} 203)`}>
                  <path
                    d="M-9 0-4-22H4L9 0Z"
                    className="fill-red-500 dark:fill-red-800"
                  />
                  <circle cy={-25} r={3.5} className="fill-amber-300" />
                </g>
              ))}
            </>
          ) : (
            <Land width={length + 900} />
          )}
          {mode === "road" ? (
            <>
              {trees.map((tree) => (
                <Tree key={tree.x} {...tree} />
              ))}
              <Barn x={820} />
              <rect
                x={-100}
                y={GROUND + 4}
                width={length + 900}
                height={20}
                className="fill-stone-600 dark:fill-stone-800"
              />
              <path
                d={`M-100 ${GROUND + 15}H${length + 800}`}
                strokeWidth={2}
                strokeDasharray="22 20"
                className="stroke-stone-100 dark:stroke-stone-500"
              />
            </>
          ) : null}
          {mode === "air" ? (
            <>
              {trees.slice(3, -3).map((tree) => (
                <Tree key={tree.x} x={tree.x} size={tree.size * 0.75} />
              ))}
              <Barn x={1080} />
              {[230, length + 40 - 400].map((x) => (
                <g key={x}>
                  <rect
                    x={x}
                    y={GROUND + 2}
                    width={x > 400 ? 740 : 520}
                    height={14}
                    className="fill-stone-600 dark:fill-stone-800"
                  />
                  <path
                    d={`M${x + 16} ${GROUND + 9}h${x > 400 ? 700 : 480}`}
                    strokeWidth={2}
                    strokeDasharray="26 18"
                    className="stroke-stone-100 dark:stroke-stone-500"
                  />
                </g>
              ))}
            </>
          ) : null}
          <Studio x={172} name={from} />
          <Home x={end} name={to} arrived={arrived} />
        </Layer>

        <motion.g style={{ x: screenX }}>
          {mode === "road" ? <TruckArt camera={camera} /> : null}
          {mode === "air" ? <PlaneArt progress={progress} /> : null}
          {mode === "sea" ? <ShipArt progress={progress} /> : null}
        </motion.g>

        {mode === "air" ? (
          <Layer camera={camera} depth={1.35}>
            {[980, 1330, 1640, 1960].map((x, index) => (
              <Cloud key={x} x={x} y={66 + (index % 2) * 42} size={1.2} />
            ))}
          </Layer>
        ) : null}
        {mode === "sea" ? (
          <Swell
            camera={camera}
            depth={1.2}
            d={FRONT_SWELL}
            className="fill-sky-500 dark:fill-sky-900"
          />
        ) : null}
        {mode === "road" ? (
          <Layer camera={camera} depth={1.5}>
            {Array.from({ length: 18 }, (_, index) => (
              <path
                key={index}
                d="M-16 0C-14-9-10-12-9-2-6-14-1-18 0-2 3-15 8-14 8-2 11-9 14-7 16 0Z"
                transform={`translate(${60 + index * 167} 252)`}
                className="fill-emerald-700/70 dark:fill-emerald-900"
              />
            ))}
          </Layer>
        ) : null}
      </svg>
    );
  }
);
Journey.displayName = "Journey";

const Roll = ({ value, className }: { value: string; className?: string }) => (
  <span className={cn("inline-grid", className)}>
    <AnimatePresence initial={false}>
      <motion.span
        key={value}
        className="[grid-area:1/1] whitespace-pre"
        initial={{ opacity: 0, y: "0.5em" }}
        animate={{ opacity: 1, y: 0 }}
        exit={{
          opacity: 0,
          transition: { duration: 0.12 },
          y: "-0.5em",
        }}
        transition={{ duration: 0.2 }}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  </span>
);

const Digit = ({ digit }: { digit: number }) => (
  <span className="inline-block h-[1.2em] overflow-hidden leading-[1.2]">
    <motion.span
      className="flex flex-col"
      initial={false}
      animate={{ y: `${digit * -10}%` }}
    >
      {Array.from({ length: 10 }, (_, value) => (
        <span key={value}>{value}</span>
      ))}
    </motion.span>
  </span>
);

const Price = ({ text }: { text: string }) => (
  <span className="inline-flex items-center leading-[1.2]">
    {[...text].map((letter, index) => {
      const key = text.length - index;
      return /\d/.test(letter) ? (
        <Digit key={key} digit={Number(letter)} />
      ) : (
        <span key={key} className="whitespace-pre">
          {letter}
        </span>
      );
    })}
  </span>
);

const inDays = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

const unsubscribe = () => null;
const subscribeNever = () => unsubscribe;
let today = 0;
const readToday = () => {
  today ||= Date.now();
  return today;
};

const addDays = (time: number, days: number) => {
  const date = new Date(time);
  date.setDate(date.getDate() + days);
  return date;
};

type CourierRouteProps = Omit<
  React.ComponentProps<"div">,
  "children" | "defaultValue"
> & {
  options: CourierOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Written over the building the parcel leaves. */
  from?: string;
  /** Written over the house it arrives at. */
  to?: string;
  /** The day the parcel leaves. Defaults to today. */
  start?: Date;
  locale?: string;
  currency?: string;
  /** Submits the chosen id with a form. */
  name?: string;
};

const CourierRoute = ({
  options,
  value,
  defaultValue,
  onValueChange,
  from = "Our studio",
  to = "Your door",
  start,
  locale = "en-US",
  currency = "USD",
  name,
  className,
  "aria-label": label = "Delivery",
  ...props
}: CourierRouteProps) => {
  const id = React.useId();
  const reduced = useReducedMotion();
  const scene = React.useRef<HTMLDivElement>(null);
  const inView = useInView(scene, { amount: 0.4, once: true });
  const now = React.useSyncExternalStore(subscribeNever, readToday, () => 0);
  const leaves = start?.getTime() ?? now;

  const [inner, setInner] = React.useState(defaultValue ?? options[0]?.id);
  const selected = value ?? inner;
  const option = options.find((entry) => entry.id === selected) ?? options[0];
  const { days, mode } = option;

  const [trip, setTrip] = React.useState<Trip>(() => ({
    id: 0,
    mode,
    progress: motionValue(0),
  }));
  const [tripOption, setTripOption] = React.useState(option.id);
  const [day, setDay] = React.useState(0);
  const [arrived, setArrived] = React.useState(false);
  if (tripOption !== option.id) {
    setTripOption(option.id);
    setTrip({ id: trip.id + 1, mode, progress: motionValue(0) });
    setDay(0);
    setArrived(false);
  }

  React.useEffect(() => {
    if (reduced) {
      trip.progress.jump(1);
      setDay(days);
      setArrived(true);
      return;
    }
    if (!inView) {
      return;
    }
    const controls = animate(trip.progress, 1, {
      delay: trip.id ? 0.15 : 0.5,
      duration: TRIPS[trip.mode].seconds,
      ease: [0.5, 0.05, 0.3, 1],
      onComplete: () => setArrived(true),
    });
    return () => controls.stop();
  }, [days, inView, reduced, trip]);

  useMotionValueEvent(trip.progress, "change", (progress) =>
    setDay(Math.min(days, Math.floor(progress * days + 0.02)))
  );

  const money = (price: number) =>
    price === 0
      ? "Free"
      : new Intl.NumberFormat(locale, {
          currency,
          minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
          style: "currency",
        }).format(price);
  const date = addDays(leaves, arrived ? days : day);
  const part = (format: Intl.DateTimeFormatOptions) =>
    leaves ? date.toLocaleDateString(locale, format) : "\u00A0";
  const lands = leaves
    ? addDays(leaves, days).toLocaleDateString(locale, {
        day: "numeric",
        month: "long",
        weekday: "long",
      })
    : "";

  const choose = (next: string) => {
    if (next !== option.id) {
      setInner(next);
      onValueChange?.(next);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const index = options.findIndex((entry) => entry.id === option.id);
    const target = {
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index - 1,
      End: options.length - 1,
      Home: 0,
    }[event.key];
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    const next = (target + options.length) % options.length;
    choose(options[next].id);
    const radios =
      event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
    radios[next]?.focus();
  };

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        data-slot="courier-route"
        className={cn(
          "border-border/60 bg-muted/50 dark:bg-card @container w-full rounded-2xl border p-1 [--courier-route-accent:var(--color-orange-600)]",
          className
        )}
        {...props}
      >
        <div className="bg-card dark:bg-background overflow-hidden rounded-xl shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:shadow-none">
          <div
            ref={scene}
            data-slot="courier-route-scene"
            className="relative aspect-[5/3] overflow-hidden bg-linear-to-b from-sky-200 to-sky-50 @lg:aspect-[12/5] dark:from-slate-950 dark:to-slate-800"
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={trip.id}
                className="absolute inset-0 bg-linear-to-b from-sky-200 to-sky-50 dark:from-slate-950 dark:to-slate-800"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 1, transition: { duration: 0.4 } }}
                transition={{ duration: 0.35 }}
              >
                <Journey trip={trip} from={from} to={to} arrived={arrived} />
              </motion.div>
            </AnimatePresence>
          </div>
          <div
            data-slot="courier-route-summary"
            className="flex items-end justify-between gap-4 px-4 py-3.5"
          >
            <div className="min-w-0" aria-hidden>
              <p className="text-muted-foreground text-sm">
                <Roll value={arrived ? "Arrives" : "On its way"} />
              </p>
              <p className="mt-0.5 flex gap-[0.3em] text-2xl font-semibold tracking-tight tabular-nums">
                <Roll value={part({ day: "numeric", month: "short" })} />
                <Roll
                  className="text-muted-foreground font-medium"
                  value={part({ weekday: "short" })}
                />
              </p>
            </div>
            <div className="shrink-0 text-right" aria-hidden>
              <p className="text-muted-foreground text-sm">
                <Roll
                  className="justify-items-end"
                  value={option.note ?? inDays(days)}
                />
              </p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums">
                {option.price === 0 ? (
                  "Free"
                ) : (
                  <Price text={money(option.price)} />
                )}
              </p>
            </div>
            <p role="status" className="sr-only">
              {`${option.label}, arrives ${lands}, ${money(option.price)}.`}
            </p>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label={label}
          tabIndex={-1}
          className="mt-1 grid gap-1 outline-none @lg:auto-cols-fr @lg:grid-flow-col"
          onKeyDown={onKeyDown}
        >
          {options.map((entry) => {
            const Icon = ICONS[entry.mode];
            const checked = entry.id === option.id;
            return (
              <button
                key={entry.id}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                data-slot="courier-route-option"
                className={cn(
                  "focus-visible:ring-ring/50 relative flex min-h-13 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm outline-none transition-colors focus-visible:ring-[3px]",
                  checked
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => choose(entry.id)}
              >
                {checked ? (
                  <motion.span
                    layoutId={`${id}-chosen`}
                    aria-hidden
                    className="bg-card absolute inset-0 rounded-xl shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-neutral-800"
                  />
                ) : null}
                <Icon
                  aria-hidden
                  className={cn(
                    "relative size-5 shrink-0 transition-colors",
                    checked && "text-(--courier-route-accent)"
                  )}
                  strokeWidth={1.75}
                />
                <span className="relative min-w-0 flex-1">
                  <span className="text-foreground block truncate font-medium">
                    {entry.label}
                  </span>
                  <span className="text-muted-foreground block text-xs">
                    {inDays(entry.days)}
                  </span>
                </span>
                <span className="relative tabular-nums">
                  {money(entry.price)}
                </span>
              </button>
            );
          })}
        </div>
        {name ? <input type="hidden" name={name} value={option.id} /> : null}
      </div>
    </MotionConfig>
  );
};

export { CourierRoute };
export type { CourierMode, CourierOption, CourierRouteProps };
