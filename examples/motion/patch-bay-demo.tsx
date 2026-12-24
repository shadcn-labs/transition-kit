"use client";

import {
  MailIcon,
  MessagesSquareIcon,
  PackageOpenIcon,
  ShoppingBagIcon,
  SmartphoneIcon,
  StarIcon,
  TableIcon,
  Undo2Icon,
} from "lucide-react";
import { useState } from "react";

import { PatchBay } from "@/registry/motion/patch-bay";
import type { PatchBayValue } from "@/registry/motion/patch-bay";

const ALERTS = [
  {
    color: "#f97316",
    icon: <ShoppingBagIcon />,
    id: "order",
    label: "New order",
    note: "About 40 a day",
  },
  {
    color: "#3b82f6",
    icon: <Undo2Icon />,
    id: "refund",
    label: "Refund",
    note: "2 this week",
  },
  {
    color: "#ec4899",
    icon: <PackageOpenIcon />,
    id: "stock",
    label: "Low stock",
    note: "Under 5 left",
  },
  {
    color: "#10b981",
    icon: <StarIcon />,
    id: "review",
    label: "New review",
    note: "Any rating",
  },
];

const CHANNELS = [
  {
    icon: <MessagesSquareIcon />,
    id: "chat",
    label: "Team chat",
    note: "Shop floor",
  },
  { icon: <MailIcon />, id: "email", label: "Email", note: "Daily digest" },
  {
    icon: <SmartphoneIcon />,
    id: "phone",
    label: "Phone",
    note: "Mira and Tom",
  },
  {
    icon: <TableIcon />,
    id: "sheet",
    label: "Spreadsheet",
    note: "Adds a row",
  },
];

export const PatchBayDemo = () => {
  const [value, setValue] = useState<PatchBayValue>({
    order: "sheet",
    refund: "chat",
  });
  const plugged = ALERTS.filter(({ id }) => value[id]).length;

  return (
    <div className="w-full max-w-2xl pb-8">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h3 className="text-sm font-medium">Shop alerts</h3>
        <p className="text-muted-foreground text-xs tabular-nums">
          {plugged} of {ALERTS.length} plugged in
        </p>
      </div>
      <PatchBay
        sources={ALERTS}
        targets={CHANNELS}
        value={value}
        onValueChange={setValue}
        aria-label="Where shop alerts go"
      />
    </div>
  );
};
