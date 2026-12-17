"use client";

import { ParallaxCarousel } from "@/registry/motion/parallax-carousel";

const places = [
  {
    alt: "A cliff road above the ocean",
    id: "big-sur",
    meta: "California · 6 nights",
    src: "/images/motion/coast-aerial.webp",
    title: "Big Sur",
  },
  {
    alt: "A row of painted beach huts",
    id: "brighton",
    meta: "England · 3 nights",
    src: "/images/motion/coast-huts.webp",
    title: "Brighton",
  },
  {
    alt: "A lighthouse at the end of a harbour wall",
    id: "torshavn",
    meta: "Faroe Islands · 5 nights",
    src: "/images/motion/coast-harbour.webp",
    title: "Tórshavn",
  },
  {
    alt: "White houses around a quiet bay",
    id: "mykonos",
    meta: "Greece · 7 nights",
    src: "/images/motion/coast-white.webp",
    title: "Mykonos",
  },
  {
    alt: "A fishing town at sunset",
    id: "positano",
    meta: "Italy · 4 nights",
    src: "/images/motion/coast-sunset.webp",
    title: "Positano",
  },
];

export const ParallaxCarouselDemo = () => (
  <div className="@container w-full max-w-2xl">
    <ParallaxCarousel
      items={places}
      aria-label="Coastal trips"
      cardClassName="w-28 @md:w-36"
    />
  </div>
);
