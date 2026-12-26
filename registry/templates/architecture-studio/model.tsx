"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import type { Block } from "@/registry/templates/architecture-studio/data";

type Point = [x: number, y: number];

const INK = "#142019";
const PENCIL = "#cf4326";
const toPath = (points: Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;
/** Rounded, so the server and the browser write the same numbers. */
const round = (value: number) => Math.round(value * 1000) / 1000;
const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/**
 * A building in metres, drawn as anything between a floor plan (`tilt` 0) and
 * a model seen from the corner (`tilt` 1).
 */
export const Model = ({
  blocks,
  trees = [],
  span,
  aspect = 1,
  tilt = 1,
  rise = 1,
  apart = 0,
  numbered = false,
  person = false,
  className,
  ...props
}: React.ComponentProps<"svg"> & {
  blocks: Block[];
  trees?: { x: number; y: number; height: number }[];
  /** Metres shown from left to right. The same span means the same scale. */
  span: number;
  /** Height of the drawing divided by its width. */
  aspect?: number;
  tilt?: number;
  /** How far the walls are up, from 0 to 1. */
  rise?: number;
  /** How far the blocks are pulled apart, from 0 to 1. */
  apart?: number;
  numbered?: boolean;
  /** Someone standing outside, for scale. */
  person?: boolean;
}) => {
  const east = Math.max(...blocks.map(({ width, x }) => x + width), 1);
  const south = Math.max(...blocks.map(({ depth, y }) => y + depth), 1);
  const west = Math.min(...blocks.map(({ x }) => x), east);
  const north = Math.min(...blocks.map(({ y }) => y), south);
  const angle = (tilt * Math.PI) / 4;
  const flat = 1 - tilt * 0.5;
  const up = tilt * 0.82;
  const at = (x: number, y: number, z = 0): Point => {
    const dx = x - (east + west) / 2;
    const dy = y - (south + north) / 2;
    return [
      round(dx * Math.cos(angle) - dy * Math.sin(angle)),
      round((dx * Math.sin(angle) + dy * Math.cos(angle)) * flat - z * up),
    ];
  };
  const box = (x: number, y: number, width: number, depth: number, z = 0) =>
    toPath([
      at(x, y, z),
      at(x + width, y, z),
      at(x + width, y + depth, z),
      at(x, y + depth, z),
    ]);
  const plan = clamp(1 - tilt * 2.2);
  const solid = clamp(tilt * 1.6);
  const height = span * aspect;

  return (
    <svg
      aria-hidden
      viewBox={`${-span / 2} ${-height * (0.5 + 0.12 * tilt)} ${span} ${height}`}
      strokeLinejoin="round"
      className={cn("overflow-visible", className)}
      {...props}
    >
      {blocks
        .filter(({ base }) => base === 0)
        .map((block) => {
          const [dx = 0, dy = 0] = block.apart ?? [];
          const reach = block.height * 0.7 * rise * tilt;
          return (
            <path
              key={`shade-${block.x},${block.y}`}
              fill={INK}
              opacity={0.13}
              d={toPath([
                at(block.x + dx * apart, block.y + dy * apart),
                at(block.x + dx * apart + block.width, block.y + dy * apart),
                at(
                  block.x + dx * apart + block.width + reach,
                  block.y + dy * apart + reach * 0.35
                ),
                at(
                  block.x + dx * apart + block.width + reach,
                  block.y + dy * apart + block.depth + reach * 0.35
                ),
                at(
                  block.x + dx * apart + reach,
                  block.y + dy * apart + block.depth + reach * 0.35
                ),
                at(block.x + dx * apart, block.y + dy * apart + block.depth),
              ])}
            />
          );
        })}
      {blocks.map((block, index) => {
        const [dx = 0, dy = 0, dz = 0] = block.apart ?? [];
        const x = block.x + dx * apart;
        const y = block.y + dy * apart;
        const base = block.base * rise + dz * apart;
        const top = base + block.height * rise;
        const right = x + block.width;
        const front = y + block.depth;
        const line = block.isNew ? PENCIL : INK;
        const storeys = Math.max(Math.round(block.height / 3.1), 1);
        const panes = Math.max(Math.round(block.width / 2.4), 1);
        const pane = block.width / panes;
        const tall = (top - base) / storeys;
        const glass = Array.from({ length: storeys }, (_, floor) => ({
          from: base + tall * (floor + 0.2),
          to: base + tall * (floor + 0.8),
        }));
        const wall = 0.34;
        const middle = at(x + block.width / 2, y + block.depth / 2, top);
        return (
          <g
            key={`${block.x},${block.y},${block.base}`}
            stroke={line}
            strokeWidth={1}
          >
            <path
              vectorEffect="non-scaling-stroke"
              fill={block.isNew ? "#e9a18f" : "#aeb8ab"}
              d={toPath([
                at(right, y, base),
                at(right, front, base),
                at(right, front, top),
                at(right, y, top),
              ])}
            />
            <path
              vectorEffect="non-scaling-stroke"
              fill={block.isNew ? "#f4c8bb" : "#d9dfd4"}
              d={toPath([
                at(x, front, base),
                at(right, front, base),
                at(right, front, top),
                at(x, front, top),
              ])}
            />
            {rise > 0.05 &&
              tilt > 0.05 &&
              glass.map(({ from, to }) => (
                <React.Fragment key={from}>
                  {Array.from({ length: panes }, (_, item) => (
                    <path
                      // oxlint-disable-next-line react/no-array-index-key -- windows have no identity
                      key={item}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth={0.6}
                      fill="#3d5650"
                      d={toPath([
                        at(x + pane * item + pane * 0.16, front, from),
                        at(x + pane * item + pane * 0.84, front, from),
                        at(x + pane * item + pane * 0.84, front, to),
                        at(x + pane * item + pane * 0.16, front, to),
                      ])}
                    />
                  ))}
                  <path
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={0.6}
                    fill="#2b3f39"
                    d={toPath([
                      at(right, y + block.depth * 0.14, from),
                      at(right, y + block.depth * 0.86, from),
                      at(right, y + block.depth * 0.86, to),
                      at(right, y + block.depth * 0.14, to),
                    ])}
                  />
                </React.Fragment>
              ))}
            <path
              vectorEffect="non-scaling-stroke"
              fill={block.isNew ? "#fbe6df" : "#f7f8f4"}
              fillOpacity={0.35 + 0.65 * solid}
              strokeWidth={1 + plan}
              d={box(x, y, block.width, block.depth, top)}
            />
            {plan > 0 && (
              <g opacity={plan} fill="none" strokeWidth={0.8}>
                <path
                  vectorEffect="non-scaling-stroke"
                  d={box(
                    x + wall,
                    y + wall,
                    block.width - wall * 2,
                    block.depth - wall * 2,
                    top
                  )}
                />
                {Array.from(
                  {
                    length:
                      block.base > 0
                        ? 0
                        : Math.max(Math.round(block.width / 5) - 1, 0),
                  },
                  (_, item) => {
                    const rooms = Math.round(block.width / 5);
                    const wallX = x + (block.width / rooms) * (item + 1);
                    const [ax, ay] = at(wallX, y + wall, top);
                    const [bx, by] = at(wallX, y + block.depth * 0.62, top);
                    const [cx, cy] = at(wallX, y + block.depth * 0.8, top);
                    const [ex, ey] = at(
                      wallX + block.depth * 0.18,
                      y + block.depth * 0.62,
                      top
                    );
                    const swing = block.depth * 0.18;
                    return (
                      <path
                        // oxlint-disable-next-line react/no-array-index-key -- walls have no identity
                        key={item}
                        vectorEffect="non-scaling-stroke"
                        d={`M${ax} ${ay}L${bx} ${by}L${ex} ${ey}A${swing} ${swing * flat} 0 0 1 ${cx} ${cy}`}
                      />
                    );
                  }
                )}
              </g>
            )}
            {numbered && (
              <g opacity={clamp(apart * 2 - 0.6)} stroke="none">
                <circle
                  cx={middle[0]}
                  cy={middle[1]}
                  r={span * 0.022}
                  fill={PENCIL}
                />
                <text
                  x={middle[0]}
                  y={middle[1]}
                  dy="0.35em"
                  textAnchor="middle"
                  fill="white"
                  fontSize={span * 0.024}
                  fontWeight={600}
                >
                  {index + 1}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {trees.map((tree) => {
        const crown = tree.height * 0.3;
        const [x, y] = at(tree.x, tree.y);
        const [, topY] = at(tree.x, tree.y, tree.height - crown);
        return (
          <g
            key={`${tree.x},${tree.y}`}
            stroke={INK}
            strokeWidth={0.8}
            opacity={1 - apart * 0.75}
          >
            <line
              x1={x}
              x2={x}
              y1={y}
              y2={topY}
              strokeWidth={2.5}
              vectorEffect="non-scaling-stroke"
            />
            {[
              [0, 0, 1],
              [-0.5, 0.3, 0.6],
              [0.55, 0.2, 0.64],
            ].map(([shiftX, shiftY, size]) => (
              <circle
                key={shiftX}
                cx={x + shiftX * crown}
                cy={topY + shiftY * crown}
                r={crown * size}
                fill="#8fa684"
                fillOpacity={0.3 + solid * 0.6}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        );
      })}
      {person && (
        <g
          stroke={PENCIL}
          fill={PENCIL}
          strokeWidth={2}
          opacity={solid * (1 - apart)}
          transform={`translate(${at(east * 0.55, south + 2.6).join(" ")})`}
        >
          <line y1={0} y2={-1.2} vectorEffect="non-scaling-stroke" />
          <circle cy={-1.55} r={0.26} stroke="none" />
        </g>
      )}
    </svg>
  );
};
