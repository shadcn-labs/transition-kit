export const PERSON = {
  city: "Aarhus",
  email: "noa@example.com",
  intro:
    "Photographer working on coastlines and with the people who live along them. Available for magazines, tourism boards and small brands.",
  name: "Noa Vester",
  timeZone: "Europe/Copenhagen",
};

export const HEADLINE = ["Coastlines, and the", "people who stay."];

export type Kind = "Coast" | "People";

export interface Photo {
  id: string;
  title: string;
  place: string;
  year: number;
  /** Slug of the series it belongs to. */
  series: string;
  /** Shown in the viewfinder while the photo is hovered. */
  exposure: string;
  note: string;
  coordinates: string;
  /** The photo's main colours, dark to light. */
  palette: string[];
  /** Where it is pinned on the work chart, in percent. */
  chart: { left: number; top: number; width: number };
  src: string;
  alt: string;
  /** Width divided by height. */
  ratio: number;
}

export interface Series {
  slug: string;
  title: string;
  kind: Kind;
  years: string;
  summary: string;
  story: string;
}

export const SERIES: Series[] = [
  {
    kind: "Coast",
    slug: "headlands",
    story:
      "Two walks to the edge of the map, a year apart. I went without a list, slept near the path and photographed whatever the weather left behind.",
    summary: "Where the land runs out",
    title: "Headlands",
    years: "2024 to 2026",
  },
  {
    kind: "People",
    slug: "day-shift",
    story:
      "Portraits made in the first ten minutes of a working day, before anyone has settled into the face they use for customers.",
    summary: "The first ten minutes of work",
    title: "Day Shift",
    years: "2024 to 2025",
  },
  {
    kind: "Coast",
    slug: "off-season",
    story:
      "Seaside towns after the visitors leave. The huts are locked, the harbour is quiet, and the people who live there get their beach back.",
    summary: "Seaside towns with nobody in them",
    title: "Off Season",
    years: "2023 to 2025",
  },
  {
    kind: "People",
    slug: "after-hours",
    story:
      "Strangers I met on the way home and asked for one frame. Nobody was styled and nothing was lit. Most of them said yes.",
    summary: "One frame on the way home",
    title: "After Hours",
    years: "2023 to 2026",
  },
];

export const PHOTOS: Photo[] = [
  {
    alt: "Cliffs dropping into the sea, seen from the air",
    chart: { left: 3, top: 16, width: 13.6 },
    coordinates: "33.9° S  18.4° E",
    exposure: "f/8  1/500",
    id: "headland",
    note: "The cloud came over the ridge and was gone in four minutes.",
    palette: ["#0b1518", "#3b4b53", "#6886a1", "#9aaebb", "#766756"],
    place: "Western Cape",
    ratio: 3 / 4,
    series: "headlands",
    src: "/images/motion/coast-aerial.webp",
    title: "Headland",
    year: 2026,
  },
  {
    alt: "A laughing woman in a denim jacket against a blue wall",
    chart: { left: 17.5, top: 56, width: 9.2 },
    coordinates: "38.7° N  9.1° W",
    exposure: "f/2  1/250",
    id: "blue-wall",
    note: "She was laughing at my hat.",
    palette: ["#063c53", "#19435a", "#066389", "#5591b1", "#95aec1"],
    place: "Lisbon",
    ratio: 1,
    series: "after-hours",
    src: "/images/stories/street.webp",
    title: "Blue Wall",
    year: 2026,
  },
  {
    alt: "A row of green and white beach huts",
    chart: { left: 25, top: 9, width: 9.6 },
    coordinates: "50.7° N  3.5° W",
    exposure: "f/11  1/125",
    id: "beach-huts",
    note: "Forty huts, all locked until May.",
    palette: ["#4c5830", "#746c4e", "#b1a89b", "#cdc2b7", "#e8e1d9"],
    place: "Devon",
    ratio: 3 / 4,
    series: "off-season",
    src: "/images/motion/coast-huts.webp",
    title: "Locked Until May",
    year: 2025,
  },
  {
    alt: "A restaurant owner sitting at his bar",
    chart: { left: 35, top: 50, width: 11.2 },
    coordinates: "55.7° N  12.6° E",
    exposure: "f/1.8  1/80",
    id: "first-service",
    note: "Doors in six minutes. He gave me five.",
    palette: ["#2f261b", "#785b41", "#ae7b54", "#b8bec7"],
    place: "Copenhagen",
    ratio: 1,
    series: "day-shift",
    src: "/images/stories/bistro.webp",
    title: "First Service",
    year: 2025,
  },
  {
    alt: "A harbour wall under a clear sky",
    chart: { left: 43, top: 8, width: 8.8 },
    coordinates: "38.9° N  121.6° E",
    exposure: "f/8  1/320",
    id: "breakwater",
    note: "Taken from the hill, waiting for a ferry that didn't come.",
    palette: ["#2b3129", "#5b503f", "#80726a", "#2f6278", "#92b6d4"],
    place: "Dalian",
    ratio: 3 / 4,
    series: "off-season",
    src: "/images/motion/coast-harbour.webp",
    title: "Breakwater",
    year: 2025,
  },
  {
    alt: "Boats in a bay at dusk",
    chart: { left: 52, top: 42, width: 11.6 },
    coordinates: "37.1° N  8.3° W",
    exposure: "f/4  1/30",
    id: "last-boats",
    note: "The last light I could still hold by hand.",
    palette: ["#0e0e0a", "#343029", "#676866", "#a49c7f"],
    place: "Albufeira",
    ratio: 3 / 4,
    series: "headlands",
    src: "/images/motion/coast-sunset.webp",
    title: "Last Boats",
    year: 2024,
  },
  {
    alt: "A woman in a grey blazer beside an orange wall",
    chart: { left: 59.5, top: 7, width: 8.8 },
    coordinates: "41.9° N  87.6° W",
    exposure: "f/2.8  1/160",
    id: "third-floor",
    note: "The wall was the only warm thing on that street.",
    palette: ["#271d18", "#60391d", "#e68641", "#aa8972", "#665f59"],
    place: "Chicago",
    ratio: 1,
    series: "day-shift",
    src: "/images/stories/studio.webp",
    title: "Third Floor",
    year: 2024,
  },
  {
    alt: "A white town above an empty beach",
    chart: { left: 70, top: 34, width: 10.8 },
    coordinates: "37.0° N  8.0° W",
    exposure: "f/11  1/400",
    id: "long-shadow",
    note: "By four the cliff has the whole beach to itself.",
    palette: ["#162227", "#007f9d", "#519fa8", "#85684c", "#a78564"],
    place: "Algarve",
    ratio: 3 / 4,
    series: "off-season",
    src: "/images/motion/coast-white.webp",
    title: "Long Shadow",
    year: 2023,
  },
  {
    alt: "A man in a dark suit with his arms crossed",
    chart: { left: 79, top: 8, width: 8.4 },
    coordinates: "43.7° N  79.4° W",
    exposure: "f/2  1/60",
    id: "night-court",
    note: "He had just won. He didn't mention it until later.",
    palette: ["#140d0b", "#322725", "#8f7875"],
    place: "Toronto",
    ratio: 1,
    series: "after-hours",
    src: "/images/stories/law.webp",
    title: "Night Court",
    year: 2023,
  },
  {
    alt: "A smiling woman in a striped jacket in a bright corridor",
    chart: { left: 84.5, top: 50, width: 10.4 },
    coordinates: "55.6° N  13.0° E",
    exposure: "f/2.8  1/200",
    id: "early-rounds",
    note: "Her second coffee, my first.",
    palette: ["#402d24", "#6d8583", "#8ea09b", "#c69e88", "#c6bfbf"],
    place: "Malmö",
    ratio: 1,
    series: "day-shift",
    src: "/images/stories/clinic.webp",
    title: "Early Rounds",
    year: 2024,
  },
];

export const photosIn = (slug: string) =>
  PHOTOS.filter((photo) => photo.series === slug);

export const WORK_WITH = [
  { detail: "Stories, covers, travel features", label: "Editorial" },
  { detail: "Coast, hotels, small towns", label: "Places" },
  { detail: "Founders, crews, families", label: "Portraits" },
  { detail: "Signed editions of 25", label: "Prints" },
];

export const RECORD = [
  { detail: "Solo show, Harbour Hall", year: "2026" },
  { detail: "Book: Off Season, 144 pages", year: "2025" },
  { detail: "Residency, North Sea Station", year: "2024" },
  { detail: "Group show, Salt and Paper", year: "2022" },
];

/** A day at work, told by the hour it starts. */
export const DAY = [
  { hour: 0, text: "Asleep. The boat isn't." },
  { hour: 4, text: "Kettle, boots, tide table." },
  { hour: 5.5, text: "First light. Forty minutes that decide the day." },
  { hour: 8, text: "Coffee with whoever is on the quay." },
  { hour: 10.5, text: "Portraits, indoors, near a window." },
  { hour: 13, text: "Hard light. I scout and I don't shoot." },
  { hour: 16.5, text: "Back to the water before it turns." },
  { hour: 19, text: "Last light. One more frame, always." },
  { hour: 21, text: "Contact sheets and a cold dinner." },
];

export const SOCIALS = [
  { href: "https://www.instagram.com", label: "Instagram" },
  { href: "https://www.are.na", label: "Are.na" },
];
