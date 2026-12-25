"use client";

import { CustomerStories } from "@/registry/motion/customer-stories";
import type { CustomerStory } from "@/registry/motion/customer-stories";

const STORIES: CustomerStory[] = [
  {
    id: "lumen",
    name: "Theo Marsh",
    photo: "/images/stories/bistro.webp",
    quote:
      "Friday nights used to be chaos. Now I sit down and eat with my guests.",
    role: "Owner, Bar Lumen",
    stats: [
      { label: "tables a week", value: "412" },
      { label: "repeat guests", value: "38%" },
      { label: "saved a day", value: "2.5h" },
    ],
  },
  {
    id: "harbour",
    name: "Elena Cruz",
    photo: "/images/stories/clinic.webp",
    quote:
      "Patients book themselves, and my front desk finally gets to look up.",
    role: "Director, Harbour Clinic",
    stats: [
      { label: "visits a week", value: "960" },
      { label: "booked online", value: "81%" },
      { label: "saved a day", value: "4.0h" },
    ],
  },
  {
    id: "offcut",
    name: "Juno Park",
    photo: "/images/stories/street.webp",
    quote:
      "We went from a market stall to three shops without hiring an office.",
    role: "Founder, Offcut Denim",
    stats: [
      { label: "orders a week", value: "275" },
      { label: "repeat buyers", value: "46%" },
      { label: "saved a day", value: "3.2h" },
    ],
  },
  {
    id: "vale",
    name: "Adrian Vale",
    photo: "/images/stories/law.webp",
    quote:
      "Every case file is where I left it. That alone was worth the switch.",
    role: "Partner, Vale & Orr",
    stats: [
      { label: "open matters", value: "138" },
      { label: "less admin", value: "52%" },
      { label: "saved a day", value: "1.8h" },
    ],
  },
  {
    id: "amber",
    name: "Hannah Lind",
    photo: "/images/stories/studio.webp",
    quote: "Clients see progress as it happens, so they stopped asking for it.",
    role: "Producer, Amber Room",
    stats: [
      { label: "live projects", value: "64" },
      { label: "on schedule", value: "97%" },
      { label: "saved a day", value: "2.1h" },
    ],
  },
];

export const CustomerStoriesDemo = () => (
  <CustomerStories stories={STORIES} className="max-sm:pt-6" />
);
