"use client";

import { TrustLine } from "@/registry/motion/trust-line";

const ACTIONS = [
  { detail: "210 a week", id: "read", label: "Read support tickets" },
  { detail: "180 a week", id: "tag", label: "Tag and sort tickets" },
  { detail: "64 a week", id: "draft", label: "Draft a reply" },
  { detail: "41 a week", id: "send", label: "Send a reply" },
  { detail: "6 a week", id: "credit", label: "Give up to $20 credit" },
  { detail: "Always", id: "close", label: "Close an account", locked: true },
];

export const TrustLineDemo = () => (
  <TrustLine
    className="max-w-sm [--tone-foreground:#fff] [--tone-text:#0062db] [--tone:#0077ff] dark:[--tone-text:#3d95ff]"
    title="Support agent"
    actions={ACTIONS}
    defaultValue={3}
  />
);
