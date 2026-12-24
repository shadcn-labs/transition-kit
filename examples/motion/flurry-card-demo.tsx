"use client";

import { useState } from "react";

import {
  FlurryCard,
  FlurryCardGlobe,
  FlurryCardText,
  FlurryCardTitle,
} from "@/registry/motion/flurry-card";
import type { FlurrySceneName } from "@/registry/motion/flurry-card";

interface Feature {
  facts: { label: string; value: string }[];
  scene: FlurrySceneName;
  text: string;
  title: string;
}

const FEATURES: Feature[] = [
  {
    facts: [
      { label: "to go live", value: "9s" },
      { label: "cities served", value: "42" },
      { label: "deploys a day", value: "18k" },
    ],
    scene: "city",
    text: "Push a branch and it runs close to the people who use it.",
    title: "Live in every city",
  },
  {
    facts: [
      { label: "uptime", value: "99.99%" },
      { label: "response time", value: "12ms" },
      { label: "peak traffic", value: "30×" },
    ],
    scene: "peaks",
    text: "Traffic climbs, servers follow, and nobody has to resize a thing.",
    title: "Steady at the peak",
  },
  {
    facts: [
      { label: "someone awake", value: "24/7" },
      { label: "first reply", value: "4min" },
      { label: "alerts last night", value: "0" },
    ],
    scene: "cabin",
    text: "We watch the logs overnight and only wake you if it matters.",
    title: "Quiet nights in",
  },
];

const FeatureCard = ({ facts, scene, text, title }: Feature) => {
  const [index, setIndex] = useState(0);
  return (
    <FlurryCard className="min-w-64 flex-1 snap-start">
      <FlurryCardGlobe
        scene={scene}
        {...facts[index]}
        onShake={() => setIndex((current) => (current + 1) % facts.length)}
      />
      <FlurryCardTitle>{title}</FlurryCardTitle>
      <FlurryCardText>{text}</FlurryCardText>
    </FlurryCard>
  );
};

export const FlurryCardDemo = () => (
  <div className="flex w-full max-w-5xl snap-x gap-4 overflow-x-auto [scrollbar-width:none]">
    {FEATURES.map((feature) => (
      <FeatureCard key={feature.scene} {...feature} />
    ))}
  </div>
);
