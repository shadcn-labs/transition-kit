"use client";

import { ParallaxCarousel } from "@/registry/motion/parallax-carousel";

const places = [
  {
    alt: "A cliff road above the ocean",
    id: "big-sur",
    src: "/images/motion/coast-aerial.webp",
  },
  {
    alt: "A row of painted beach huts",
    id: "brighton",
    src: "/images/motion/coast-huts.webp",
  },
  {
    alt: "A lighthouse at the end of a harbour wall",
    id: "torshavn",
    src: "/images/motion/coast-harbour.webp",
  },
  {
    alt: "White houses around a quiet bay",
    id: "mykonos",
    src: "/images/motion/coast-white.webp",
  },
  {
    alt: "A fishing town at sunset",
    id: "positano",
    src: "/images/motion/coast-sunset.webp",
  },
];

export const ParallaxCarouselDemo = () => (
  <div className="@container w-full max-w-2xl">
    <ParallaxCarousel
      items={places}
      aria-label="Coastal trips"
      cardClassName="w-40 @md:w-52"
    />
  </div>
);
