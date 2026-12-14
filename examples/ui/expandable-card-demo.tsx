"use client";

import {
  ExpandableCard,
  ExpandableCardBody,
  ExpandableCardContent,
  ExpandableCardDescription,
  ExpandableCardMedia,
  ExpandableCardTitle,
  ExpandableCardTrigger,
} from "@/registry/ui/expandable-card";

const TRIPS = [
  {
    body: "Four nights above the ocean on a cliff road outside the city. Mornings on the terrace, afternoons at quiet beaches you reach on foot.",
    image: "/images/motion/coast-aerial.webp",
    place: "Cape Town · 4 days",
    title: "Cliffside Villa",
  },
  {
    body: "A loft in a converted lighthouse keeper's house on the old harbour. Watch the fishing boats come in, then eat whatever they brought back.",
    image: "/images/motion/coast-harbour.webp",
    place: "Old harbour · 3 days",
    title: "Lighthouse Loft",
  },
  {
    body: "A row of painted huts right on the sand. Swim before breakfast, borrow a bike for the coast path and fall asleep to the tide.",
    image: "/images/motion/coast-huts.webp",
    place: "South coast · 2 days",
    title: "Beach Hut Row",
  },
];

export const ExpandableCardDemo = () => (
  <div className="grid w-full max-w-2xl grid-cols-1 gap-4 @md:grid-cols-3">
    {TRIPS.map(({ body, image, place, title }) => (
      <ExpandableCard key={title}>
        <ExpandableCardTrigger>
          <ExpandableCardMedia>
            <img
              src={image}
              alt=""
              draggable={false}
              className="size-full object-cover select-none"
            />
          </ExpandableCardMedia>
          <span className="flex flex-col gap-0.5">
            <ExpandableCardTitle>{title}</ExpandableCardTitle>
            <ExpandableCardDescription>{place}</ExpandableCardDescription>
          </span>
        </ExpandableCardTrigger>
        <ExpandableCardContent>
          <ExpandableCardMedia className="aspect-video">
            <img
              src={image}
              alt=""
              draggable={false}
              className="size-full object-cover select-none"
            />
          </ExpandableCardMedia>
          <div className="flex flex-col gap-1">
            <ExpandableCardTitle>{title}</ExpandableCardTitle>
            <ExpandableCardDescription>{place}</ExpandableCardDescription>
          </div>
          <ExpandableCardBody>{body}</ExpandableCardBody>
        </ExpandableCardContent>
      </ExpandableCard>
    ))}
  </div>
);
