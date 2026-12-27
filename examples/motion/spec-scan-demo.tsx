"use client";

import { SpecScan } from "@/registry/motion/spec-scan";
import type { SpecScanItem } from "@/registry/motion/spec-scan";

const SPECS: SpecScanItem[] = [
  { id: "roof", label: "Roof pitch", value: "24°", x: 0.55, y: 0.27 },
  { id: "larch", label: "Larch cladding", value: "28 mm", x: 0.36, y: 0.44 },
  { id: "glass", label: "Triple glazing", value: "0.8 U", x: 0.33, y: 0.7 },
  { id: "wall", label: "Garden wall", value: "9.6 m", x: 0.8, y: 0.72 },
];

export const SpecScanDemo = () => (
  <SpecScan
    src="/images/templates/timber-house.webp"
    alt="A timber house with a tilted roof, tall windows and a long black garden wall"
    aspect={3 / 2}
    items={SPECS}
    className="mx-auto max-w-5xl"
  />
);
