"use client";

import { Globe, Lock, Users } from "lucide-react";
import * as React from "react";

import { Select } from "@/registry/motion/select";

const visibility = [
  { icon: <Lock />, label: "Only me", value: "private" },
  { icon: <Users />, label: "My team", value: "team" },
  { icon: <Globe />, label: "Anyone with the link", value: "public" },
];

const regions = [
  { label: "Frankfurt", value: "fra" },
  { label: "London", value: "lhr" },
  { label: "Mumbai", value: "bom" },
  { label: "Singapore", value: "sin" },
  { disabled: true, label: "São Paulo", value: "gru" },
  { label: "Virginia", value: "iad" },
];

export const SelectDemo = () => {
  const [access, setAccess] = React.useState("team");

  return (
    <div className="flex w-full max-w-60 flex-col gap-3">
      <Select
        aria-label="Who can view"
        options={visibility}
        value={access}
        onValueChange={setAccess}
        className="w-full"
      />
      <Select
        aria-label="Region"
        options={regions}
        placeholder="Choose a region"
        className="w-full in-data-[slot=item-card]:hidden"
      />
    </div>
  );
};
