"use client";

import { SlideReel } from "@/registry/motion/slide-reel";

const SLIDES = [
  {
    alt: "Cliffs dropping into the sea",
    caption: "Four hours on foot from the car park, and worth all of them.",
    src: "coast-aerial",
    title: "The long headland",
  },
  {
    alt: "A white town above a beach",
    caption: "Lunch was sardines, twice.",
    src: "coast-white",
    title: "White town at noon",
  },
  {
    alt: "A row of painted beach huts",
    caption: "Number nine has been in one family since 1961.",
    src: "coast-huts",
    title: "Out of season",
  },
  {
    alt: "Red roofs beside a harbour",
    caption: "The ferry leaves when it is full.",
    src: "coast-harbour",
    title: "Waiting for the ferry",
  },
  {
    alt: "Sunset over a quiet bay",
    caption: "The last frame on the roll.",
    src: "coast-sunset",
    title: "Last light",
  },
].map((slide) => ({ ...slide, src: `/images/motion/${slide.src}.webp` }));

export const SlideReelDemo = () => (
  <SlideReel
    slides={SLIDES}
    label="Coast road, summer"
    aria-label="Coast road, summer"
    className="h-[30rem] rounded-xl in-data-[slot=component-preview-fullscreen]:h-dvh in-data-[slot=component-preview-fullscreen]:rounded-none"
  />
);
