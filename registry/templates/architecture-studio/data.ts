export const STUDIO = {
  address: "Boathouse 3, Bergen",
  email: "studio@example.com",
  hours: "Monday to Thursday",
  name: "Fjelde",
  phone: "+47 555 0142",
  tagline:
    "Houses and small public buildings, drawn around what already grows there.",
};

export const STATEMENT =
  "We start with the site: its trees, its slope, the hour the sun leaves the kitchen. Then we draw the smallest building that does the job, and we stay until the last door closes properly.";

export const FACTS = [
  { label: "Buildings finished", value: "46" },
  { label: "People, one table", value: "6" },
  { label: "Trees felled since 2019", value: "0" },
];

/** A box of the building, in metres. */
export interface Block {
  x: number;
  y: number;
  /** Height of the underside above the ground. */
  base: number;
  width: number;
  depth: number;
  height: number;
  label?: string;
  /** Where it moves when the building is pulled apart: right, front, up. */
  apart?: [number, number, number];
  /** Drawn in red pencil: the part that is new. */
  isNew?: boolean;
}

export interface Project {
  id: string;
  name: string;
  year: string;
  detail: string;
  place: string;
  material: string;
  /** Length of the front, as measured on the drawing. */
  width: string;
  note: string;
  story: string;
  image: string;
  alt: string;
  /** Width divided by height. */
  ratio: number;
  /** From back to front. */
  blocks: Block[];
  /** Trees that stayed: position and height in metres. */
  trees: { x: number; y: number; height: number }[];
}

export const PROJECTS: Project[] = [
  {
    alt: "A dark timber house wrapped around an old eucalyptus at dusk",
    blocks: [
      {
        apart: [0, 0, 0],
        base: 0,
        depth: 6,
        height: 3.2,
        label: "Kitchen and long table",
        width: 18.4,
        x: 0,
        y: 0,
      },
      {
        apart: [0, 0, 5],
        base: 3.2,
        depth: 6.6,
        height: 3,
        label: "Bedrooms, under one roof",
        width: 11,
        x: 0,
        y: 0,
      },
      {
        apart: [0, 6, 0],
        base: 0,
        depth: 8,
        height: 3.2,
        label: "Living wing",
        width: 7,
        x: 0,
        y: 6,
      },
    ],
    detail: "Family house, 240 m²",
    id: "gum-court",
    image: "/images/templates/tree-house.webp",
    material: "Charred larch, brass",
    name: "Gum Court",
    note: "Two wings step around a ninety-year-old tree. No root was cut.",
    place: "Outside Bergen",
    ratio: 3 / 2,
    story:
      "The tree was here first, so it got the best spot. We mapped its roots before we drew a wall, then let the house bend around them. Every room looks at the trunk.",
    trees: [{ height: 11, x: 12.5, y: 11 }],
    width: "18.4 m",
    year: "2026",
  },
  {
    alt: "A low house clad in pale timber boards",
    blocks: [
      {
        apart: [0, 0, 0],
        base: 0,
        depth: 7,
        height: 3,
        label: "House",
        width: 22,
        x: 0,
        y: 0,
      },
      {
        apart: [0, 0, 5],
        base: 3,
        depth: 6,
        height: 2.8,
        label: "Reading loft",
        width: 9,
        x: 4,
        y: 0,
      },
      {
        apart: [3, 5, 0],
        base: 0,
        depth: 6,
        height: 3,
        label: "Workshop",
        width: 7,
        x: 15,
        y: 7,
      },
    ],
    detail: "House and workshop, 310 m²",
    id: "board-house",
    image: "/images/templates/timber-house.webp",
    material: "Untreated pine, zinc",
    name: "Board House",
    note: "Boards from one local mill, left to turn silver.",
    place: "Voss",
    ratio: 3 / 2,
    story:
      "A furniture maker wanted to walk to work in slippers. House and workshop share one roofline and one pile of boards, cut nine kilometres away.",
    trees: [{ height: 7, x: 5, y: 11 }],
    width: "22.0 m",
    year: "2025",
  },
  {
    alt: "A white cubic house with small windows",
    blocks: [
      {
        apart: [0, 0, 0],
        base: 0,
        depth: 9,
        height: 3.2,
        label: "Rooms from 1964",
        width: 14.6,
        x: 0,
        y: 0,
      },
      {
        apart: [0, 0, 5],
        base: 3.2,
        depth: 9,
        height: 3.2,
        label: "Upper floor, kept",
        width: 6.4,
        x: 0,
        y: 0,
      },
      {
        apart: [2, 5, 0],
        base: 0,
        depth: 4,
        height: 3.2,
        isNew: true,
        label: "New garden room",
        width: 5,
        x: 9,
        y: 9,
      },
    ],
    detail: "Renovation, 180 m²",
    id: "villa-sal",
    image: "/images/templates/white-house.webp",
    material: "Lime plaster, oak",
    name: "Villa Sal",
    note: "A 1960s villa opened to its garden and little else.",
    place: "Stavanger",
    ratio: 1,
    story:
      "The owners asked for an extension. We measured the house and found they needed a door. One garden room later, the villa is lighter and only twenty square metres larger.",
    trees: [{ height: 9, x: 17, y: 3 }],
    width: "14.6 m",
    year: "2024",
  },
  {
    alt: "White arches receding above a stair",
    blocks: [
      {
        apart: [0, -4, 0],
        base: 0,
        depth: 5,
        height: 6.4,
        label: "Garden room",
        width: 6.2,
        x: 0,
        y: 0,
      },
      {
        apart: [0, 0, 0],
        base: 0,
        depth: 6,
        height: 6.4,
        label: "Hall of nine arches",
        width: 6.2,
        x: 0,
        y: 5,
      },
      {
        apart: [0, 4, 0],
        base: 0,
        depth: 4,
        height: 4.4,
        label: "Porch and stair",
        width: 6.2,
        x: 0,
        y: 11,
      },
    ],
    detail: "Chapel and garden, 90 m²",
    id: "quiet-hall",
    image: "/images/templates/arches.webp",
    material: "Cast lime, nothing else",
    name: "Quiet Hall",
    note: "Nine arches, one material, no electric light by day.",
    place: "Lofthus",
    ratio: 4 / 5,
    story:
      "A place to sit after a funeral, or before one. The arches get narrower as you walk in, so the room feels longer than it is and footsteps slow down.",
    trees: [
      { height: 6, x: 10, y: 4 },
      { height: 5, x: 11, y: 10 },
    ],
    width: "6.2 m",
    year: "2023",
  },
  {
    alt: "A white apartment building with deep window frames",
    blocks: [
      {
        apart: [0, 0, 0],
        base: 0,
        depth: 12,
        height: 4,
        label: "Workshops on the street",
        width: 41,
        x: 0,
        y: 0,
      },
      {
        apart: [0, 0, 5],
        base: 4,
        depth: 12,
        height: 9,
        label: "24 family flats",
        width: 41,
        x: 0,
        y: 0,
      },
      {
        apart: [0, 0, 10],
        base: 13,
        depth: 9,
        height: 6,
        label: "8 flats behind a terrace",
        width: 30,
        x: 0,
        y: 0,
      },
    ],
    detail: "32 apartments",
    id: "north-block",
    image: "/images/templates/facade.webp",
    material: "White concrete, ash",
    name: "North Block",
    note: "Deep frames shade each flat in summer and let winter in.",
    place: "Oslo",
    ratio: 4 / 5,
    story:
      "Thirty-two homes with windows a forearm deep. In July the frame is a parasol; in January the low sun reaches the back wall. The heating bill is half the street's.",
    trees: [
      { height: 8, x: 6, y: 17 },
      { height: 9, x: 30, y: 17 },
    ],
    width: "41.0 m",
    year: "2022",
  },
];

export const TEAM = [
  {
    image: "/images/people/mira.webp",
    name: "Mira Fjelde",
    role: "Founder. Draws in pencil, still.",
  },
  {
    image: "/images/people/tom.webp",
    name: "Tom Aas",
    role: "Site. Knows every builder by first name.",
  },
  {
    image: "/images/people/priya.webp",
    name: "Priya Nair",
    role: "Houses. Asks where you drop your keys.",
  },
  {
    image: "/images/people/diego.webp",
    name: "Diego Ruiz",
    role: "Structure. Takes out one more beam.",
  },
  {
    image: "/images/people/ava.webp",
    name: "Ava Lind",
    role: "Interiors. Has opinions on handles.",
  },
  {
    image: "/images/people/marcus.webp",
    name: "Marcus Bell",
    role: "Models. Card, glue and patience.",
  },
];

export const SERVICES = [
  {
    id: "houses",
    image: "/images/templates/living-room.webp",
    text: "From the first walk on the plot to the day you move in. One architect stays with you throughout.",
    title: "New houses",
  },
  {
    id: "renovation",
    image: "/images/templates/white-house.webp",
    text: "We measure, keep what works, and take out only what blocks the light.",
    title: "Renovation",
  },
  {
    id: "interiors",
    image: "/images/templates/staircase.webp",
    text: "Stairs, kitchens, built-in furniture. Drawn at full size and made by joiners we know.",
    title: "Interiors",
  },
  {
    id: "planning",
    image: "/images/templates/drafting.webp",
    text: "A clear answer on what you may build, what it costs and how long it takes, in four weeks.",
    title: "Feasibility",
  },
];

export type ServiceId = "houses" | "renovation" | "interiors" | "planning";

/** What the estimator on the services page works with. Replace with your own numbers. */
export const RATES: Record<
  ServiceId,
  {
    label: string;
    perMetre: number;
    phases: { label: string; weeks: number }[];
  }
> = {
  houses: {
    label: "New house",
    perMetre: 4200,
    phases: [
      { label: "Walk", weeks: 2 },
      { label: "Draw", weeks: 14 },
      { label: "Permit", weeks: 10 },
      { label: "Build", weeks: 44 },
    ],
  },
  interiors: {
    label: "Interiors",
    perMetre: 1300,
    phases: [
      { label: "Walk", weeks: 1 },
      { label: "Draw", weeks: 7 },
      { label: "Make", weeks: 10 },
      { label: "Fit", weeks: 4 },
    ],
  },
  planning: {
    label: "Feasibility",
    perMetre: 28,
    phases: [
      { label: "Walk", weeks: 1 },
      { label: "Measure", weeks: 1 },
      { label: "Answer", weeks: 2 },
    ],
  },
  renovation: {
    label: "Renovation",
    perMetre: 2600,
    phases: [
      { label: "Measure", weeks: 3 },
      { label: "Draw", weeks: 10 },
      { label: "Permit", weeks: 6 },
      { label: "Build", weeks: 24 },
    ],
  },
};
