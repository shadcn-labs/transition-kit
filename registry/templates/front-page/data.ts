export const PAPER = {
  city: "Porto",
  designer: "June Harlow",
  edition: "No. 214",
  email: "june@example.com",
  name: "The Daily Harlow",
  phone: "+351 555 0142",
};

export const LEAD = {
  caption: "June Harlow in Porto on Tuesday, on the way to buy more pencils.",
  headline: "Designer takes one client at a time, finishes early",
  text: [
    "June Harlow has one desk, one chair on the far side of it and one client in the chair. When the work is done the client stands up, and only then does the next one sit down. There's a list. It's kept in pencil.",
    "Most studios would call this a bottleneck. Harlow, who spent ten years in them, calls it Tuesday. In a large studio a logo waits for a meeting, the meeting waits for a person and the person is in another meeting. Here nothing waits, because there is nobody to wait for.",
    "A job starts with a name, or with the reason the old one stopped working. Then come sketches, always by hand, pinned to the wall in the order they were drawn. Clients are asked to live with them for a night. The ones still standing in the morning get drawn properly.",
    "What leaves the desk is small on purpose: a name people can say, a mark they can draw from memory and a few plain rules that fit on one sheet. The test comes on the first Monday, when somebody who has never met Harlow has to make a poster with it.",
    "Five of those clients tell their own stories in this edition. None was paid to be kind, although one did send cheese.",
  ],
};

/** One-paragraph news. */
export const BRIEFS = [
  {
    text: "The studio has sharpened its last blue pencil. A replacement is expected by Thursday. Clients who need blue before then should say so.",
    title: "Pencil shortage",
  },
  {
    text: "A letter R fell from a shop front on Rua das Flores. Nobody was hurt. The shop now sells lamps under a new name and reports brisk trade.",
    title: "Letter falls, business rises",
  },
  {
    text: "Harlow has again declined to make the logo bigger. Talks continue.",
    title: "Logo stays the same size",
  },
];

/** Page numbers printed in the paper. */
export const PAGES = { about: 8, contact: 9, work: 2 };

export interface Story {
  id: string;
  /** Short enough to print across the whole page. */
  name: string;
  headline: string;
  summary: string;
  client: string;
  work: string;
  year: string;
  image: string;
  alt: string;
  body: string[];
  quote: string;
  source: string;
  results: { label: string; value: string }[];
}

export const STORIES: Story[] = [
  {
    alt: "The owner of a bistro in a pale blue jacket, seated at the bar",
    body: [
      "For eleven years the menu at Pippa began with a paragraph about the building. Guests read it, nodded and asked the waiter what was good. The waiter always said the same four things.",
      "So the new menu is those four things, set as large as the card allows. Everything else moved to the back in small type, where regulars go looking for it and feel clever when they find it.",
      "The logo is the owner's own handwriting, taken from an order pad. It appears on the door, the matches and the bill, which people have started to keep.",
    ],
    client: "Bistro Pippa",
    headline: "Bistro prints four dishes, sells out of all of them",
    id: "pippa",
    image: "/images/stories/bistro.webp",
    name: "Pippa",
    quote: "People stopped asking what's good. They just point.",
    results: [
      { label: "Dishes on the front", value: "4" },
      { label: "Bills taken home", value: "1 in 3" },
      { label: "Weeks from sketch to door", value: "7" },
    ],
    source: "Hugo, owner",
    summary: "A new menu with nothing to explain.",
    work: "Identity, menu, signs",
    year: "2026",
  },
  {
    alt: "A small harbour town with red roofs above a calm blue sea",
    body: [
      "The island ferry had four logos: one on the boat, one on the ticket, one on the website and one that nobody could explain. Visitors regularly boarded the fishing charter by mistake.",
      "We kept one thing, the waterline. Every sign, ticket and timetable now carries a single stripe at the same height, and the stripe on the quay lines up with the stripe on the hull.",
      "You follow the line and you end up on the boat. The timetable was redrawn to match, with the last sailing in red.",
    ],
    client: "Saltline Ferries",
    headline: "Island ferry found by its own passengers",
    id: "saltline",
    image: "/images/motion/coast-harbour.webp",
    name: "Saltline",
    quote: "Nobody has boarded the fishing boat since May.",
    results: [
      { label: "Logos before", value: "4" },
      { label: "Logos after", value: "1" },
      { label: "Missed last boats", value: "Down 60%" },
    ],
    source: "Inês, harbour office",
    summary: "One painted stripe replaces nineteen signs.",
    work: "Identity, wayfinding, timetable",
    year: "2026",
  },
  {
    alt: "A row of white and green beach huts on a lawn under heavy cloud",
    body: [
      "Hutton rents forty beach huts on a stretch of coast where it rains for half the summer. Their old brochure showed sunshine. Their reviews mentioned this.",
      "The new campaign shows the huts on the worst day we could find, with the kettle on. The line underneath reads: bring a jumper. Bookings opened on a Tuesday and closed on the Thursday.",
      "Each hut has a number drawn by a different sign painter, so guests ask for theirs by the shape of the seven.",
    ],
    client: "Hutton Beach Huts",
    headline: "Forty huts booked out on a promise of rain",
    id: "hutton",
    image: "/images/motion/coast-huts.webp",
    name: "Hutton",
    quote: "We've never been thanked for the weather before.",
    results: [
      { label: "Huts", value: "40" },
      { label: "Sign painters", value: "40" },
      { label: "Days to sell the season", value: "2" },
    ],
    source: "Ruth and Dev, keepers",
    summary: "Honest weather turns out to be good for trade.",
    work: "Campaign, numerals, website",
    year: "2025",
  },
  {
    alt: "A doctor with curly hair and a striped jacket smiling in a bright clinic",
    body: [
      "Kindly is a neighbourhood clinic that wanted to look less like one. The first meeting lasted three hours and nobody mentioned a logo. We talked about the waiting room.",
      "Every letter the clinic sends was rewritten before anything was drawn. The first line now says what will happen, the second says when, and the third says who to call if you're worried.",
      "The typeface came last. It's large, round and easy to read without glasses, because half the people reading it have just been asked to take theirs off.",
    ],
    client: "Kindly Clinic",
    headline: "Clinic rewrites its letters, phones fall silent",
    id: "kindly",
    image: "/images/stories/clinic.webp",
    name: "Kindly",
    quote: "The calls we get now are the ones we should be getting.",
    results: [
      { label: "Letters rewritten", value: "126" },
      { label: "Worried calls", value: "Down 41%" },
      { label: "Smallest type size", value: "14 pt" },
    ],
    source: "Dr. Alma Reis",
    summary: "What changes when the first line says what happens next.",
    work: "Voice, letters, identity",
    year: "2025",
  },
  {
    alt: "White arches repeating down a bright corridor above a flight of steps",
    body: [
      "Hush is a museum with eleven rooms and, until last spring, two hundred and six panels of text. Visitors spent more time reading than looking.",
      "We took down every panel and printed a small newspaper instead. You pick it up at the door, read it in the café and walk the rooms with your hands in your pockets.",
      "The identity is mostly empty space. The name is set small, low and to the left, and the guards report that people have begun to whisper.",
    ],
    client: "Hush Museum",
    headline: "Museum takes down 206 signs and gains an hour",
    id: "hush",
    image: "/images/templates/arches.webp",
    name: "Hush",
    quote: "They stay longer, and they look up.",
    results: [
      { label: "Panels removed", value: "206" },
      { label: "Average visit", value: "+58 min" },
      { label: "Rooms", value: "11" },
    ],
    source: "Tomás, head of visits",
    summary: "The words move to a paper you take home.",
    work: "Identity, newspaper, exhibition",
    year: "2024",
  },
];

export const RESULTS = [
  { client: "Hush Museum", prize: "Best printed matter", year: "2025" },
  { client: "Hutton", prize: "Campaign of the year", year: "2025" },
  { client: "Kindly Clinic", prize: "Plain language award", year: "2025" },
  { client: "Saltline", prize: "Wayfinding, gold", year: "2024" },
  { client: "Local quiz, team of four", prize: "Third", year: "2023" },
];

/** Crossword words by the row and column of their first letter. */
export const WORDS = [
  {
    answer: "KERNING",
    clue: "The space between letters, and most arguments about them (7)",
    column: 0,
    direction: "across",
    row: 2,
  },
  {
    answer: "BOLD",
    clue: "Heavier than regular, or braver (4)",
    column: 3,
    direction: "across",
    row: 5,
  },
  {
    answer: "INK",
    clue: "It's under June's fingernails (3)",
    column: 0,
    direction: "down",
    row: 0,
  },
  {
    answer: "SERIF",
    clue: "A letter with feet (5)",
    column: 2,
    direction: "down",
    row: 0,
  },
  {
    answer: "PIN",
    clue: "Holds the sketch to the wall (3)",
    column: 4,
    direction: "down",
    row: 1,
  },
  {
    answer: "GRID",
    clue: "Lines you draw first and hide last (4)",
    column: 6,
    direction: "down",
    row: 2,
  },
] as const;

export const NOTICES = [
  {
    text: "One drawing table, solid oak. Has heard everything. Buyer collects, bring two friends.",
    title: "For sale",
  },
  {
    text: "The second letter E from a hotel sign. Sentimental value only. Reward: coffee.",
    title: "Lost",
  },
  {
    text: "A pencil, chewed at one end, outside the print shop. Describe the end to claim it.",
    title: "Found",
  },
  {
    text: "Beginners' lettering, Thursdays at six. No talent needed. Aprons are provided.",
    title: "Lessons",
  },
  {
    text: "To the client who said make it pop: it popped. Thank you for your patience.",
    title: "Notices",
  },
  {
    text: "Printer's cat, black and white, answers to Bodoni. Needs a windowsill.",
    title: "Free to a good home",
  },
  {
    text: "Dry until lunch. Scattered revisions from two o'clock, clearing by Friday.",
    title: "Weather",
  },
];

/** What a new client can ask for, and the first line of their ad. */
export const WANTED = [
  { label: "A logo", text: "Bakery seeks a mark that looks good in flour." },
  {
    label: "A website",
    text: "Family vineyard, five generations, no website. Would like one before the sixth.",
  },
  {
    label: "Packaging",
    text: "Small tea company needs a tin that people refuse to throw away.",
  },
  {
    label: "Something odd",
    text: "Lighthouse for rent. Needs a name, a sign and a reason to visit in winter.",
  },
];
