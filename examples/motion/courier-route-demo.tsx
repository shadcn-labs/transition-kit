"use client";

import { CourierRoute } from "@/registry/motion/courier-route";
import type { CourierOption } from "@/registry/motion/courier-route";

const OPTIONS: CourierOption[] = [
  {
    days: 4,
    id: "standard",
    label: "Standard",
    mode: "road",
    note: "Left at your door",
    price: 9,
  },
  {
    days: 2,
    id: "express",
    label: "Express",
    mode: "air",
    note: "Signed for",
    price: 24,
  },
  {
    days: 12,
    id: "slow",
    label: "Slow boat",
    mode: "sea",
    note: "Lowest footprint",
    price: 0,
  },
];

export const CourierRouteDemo = () => (
  <CourierRoute
    options={OPTIONS}
    from="Halden Pottery"
    to="Your door"
    className="mx-auto max-w-2xl"
  />
);
