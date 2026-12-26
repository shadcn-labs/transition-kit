import type { IconName } from "@/registry/templates/dev-portfolio/icons";

export const PERSON = {
  email: "hello@example.com",
  intro:
    "I'm Ishaan, an engineer in Bengaluru who cares how software feels in the hand. I like the last ten percent of a feature, the part most people ship without.",
  name: "Ishaan Verma",
  roles: ["Design Engineer", "Full-stack Developer", "Open Source Maintainer"],
  short: "Ishaan",
};

export const LINKS: { href: string; icon: IconName; label: string }[] = [
  { href: "https://github.com", icon: "github", label: "GitHub" },
  { href: "https://x.com", icon: "x", label: "X" },
  { href: "https://bsky.app", icon: "bluesky", label: "Bluesky" },
];

export const SKILLS = {
  cloudflare: "Cloudflare",
  docker: "Docker",
  drizzle: "Drizzle",
  figma: "Figma",
  go: "Go",
  graphql: "GraphQL",
  motion: "Motion",
  next: "Next.js",
  node: "Node.js",
  postgres: "PostgreSQL",
  react: "React",
  redis: "Redis",
  shadcn: "shadcn/ui",
  tailwind: "Tailwind",
  typescript: "TypeScript",
  vite: "Vite",
} satisfies Partial<Record<IconName, string>>;

export type Skill = keyof typeof SKILLS;

export const SKILL_ORDER: Skill[] = [
  "typescript",
  "react",
  "next",
  "tailwind",
  "motion",
  "shadcn",
  "vite",
  "node",
  "go",
  "postgres",
  "drizzle",
  "redis",
  "graphql",
  "docker",
  "cloudflare",
  "figma",
];

export interface Job {
  company: string;
  /** ISO dates, used to light up these weeks in the contribution graph. */
  from: string;
  period: string;
  role: string;
  summary: string;
  to?: string;
}

export const JOBS: Job[] = [
  {
    company: "Northbeam",
    from: "2026-08-03",
    period: "Aug 2026 to now",
    role: "Design Engineer",
    summary: "Own the dashboard's interface, from Figma to production.",
  },
  {
    company: "Fieldnote",
    from: "2025-06-02",
    period: "Jun 2025 to Jul 2026",
    role: "Frontend Engineer",
    summary: "Rebuilt the editor and cut its first load to a third.",
    to: "2026-07-31",
  },
  {
    company: "Freelance",
    from: "2023-03-01",
    period: "Mar 2023 to now",
    role: "Full-stack Developer",
    summary: "Sites and small tools for shops, studios and one ferry line.",
  },
];

export interface Commit {
  added: number;
  body: string;
  /** Leave empty for commits on main. */
  branch?: string;
  date: string;
  hash: string;
  message: string;
  removed: number;
}

export interface Project {
  /** Name of the still and clip in PREVIEWS. */
  cover: string;
  commits: Commit[];
  description: string;
  repo: string;
  site: string;
  slug: string;
  stack: Skill[];
  stars: number;
  title: string;
  year: string;
}

/** Each cover is <name>-light and <name>-dark, as a .webp still and an .mp4 clip. */
export const PREVIEWS = "/images/previews/";

export const PROJECTS: Project[] = [
  {
    commits: [
      {
        added: 412,
        body: "Every analytics page I used had the same line chart. I wanted to see where people were, so the first commit was just dots on a sphere.",
        date: "12 Jan",
        hash: "a41f09c",
        message: "Draw the world as 9,000 dots",
        removed: 0,
      },
      {
        added: 268,
        body: "Dragging felt dead until the globe kept some of your throw. Now it spins on and slows down by itself.",
        branch: "momentum",
        date: "20 Jan",
        hash: "7be2d13",
        message: "Let the globe keep spinning when you let go",
        removed: 94,
      },
      {
        added: 57,
        body: "The dots are now worked out once and only turned on each frame. A four-year-old phone holds a steady frame rate.",
        branch: "momentum",
        date: "2 Feb",
        hash: "e90c5a7",
        message: "Stop recalculating every dot on every frame",
        removed: 331,
      },
      {
        added: 720,
        body: "Visits arrive over one open connection and light up their city as they land.",
        date: "18 Feb",
        hash: "33d8f42",
        message: "Stream visits as they happen",
        removed: 120,
      },
      {
        added: 36,
        body: "Shipped on a Tuesday morning with the kettle on. Nothing broke until Thursday.",
        date: "3 Mar",
        hash: "f1a77b0",
        message: "Release 1.0",
        removed: 12,
      },
    ],
    cover: "traffic-globe",
    description:
      "Live site analytics on a globe you can spin. Visits light up their city as they arrive.",
    repo: "https://github.com",
    site: "https://example.com",
    slug: "meridian",
    stack: ["typescript", "react", "go", "redis"],
    stars: 1284,
    title: "Meridian",
    year: "2026",
  },
  {
    commits: [
      {
        added: 530,
        body: "Shop owners kept asking me which alert went where. A settings table never answered that, but a cable does.",
        date: "4 Apr",
        hash: "0c9b7e2",
        message: "Connect an alert to a channel with a cable",
        removed: 0,
      },
      {
        added: 184,
        body: "The first cables were straight lines and looked like a diagram. Adding weight made people want to pick them up.",
        branch: "cables",
        date: "11 Apr",
        hash: "5d21fa8",
        message: "Give the cables some slack",
        removed: 71,
      },
      {
        added: 226,
        body: "Tab to a socket, press Enter, choose where it goes. It turned out faster than dragging, so I use it myself.",
        branch: "cables",
        date: "19 Apr",
        hash: "b84e016",
        message: "Plug everything in from the keyboard",
        removed: 38,
      },
      {
        added: 641,
        body: "A failed delivery is now tried again for a day before the shop hears about it.",
        date: "6 May",
        hash: "91fc3dd",
        message: "Retry alerts that don't arrive",
        removed: 205,
      },
    ],
    cover: "patch-bay",
    description:
      "Alert routing for small shops. Drag a cable from an event to the place it should ring.",
    repo: "https://github.com",
    site: "https://example.com",
    slug: "switchboard",
    stack: ["typescript", "next", "postgres", "drizzle"],
    stars: 642,
    title: "Switchboard",
    year: "2026",
  },
  {
    commits: [
      {
        added: 388,
        body: "My notes for a week by the sea were in nine tabs. I wanted one thing that opened like a paper map.",
        date: "1 Jun",
        hash: "c7702be",
        message: "Fold a page along three creases",
        removed: 0,
      },
      {
        added: 142,
        body: "Each panel gets darker as it turns from the light. That one gradient did more than all the geometry.",
        branch: "paper",
        date: "8 Jun",
        hash: "2ab95e4",
        message: "Shade the folds",
        removed: 60,
      },
      {
        added: 95,
        body: "You can scroll halfway, stop, and the map stays half open. It never runs ahead of your hand.",
        branch: "paper",
        date: "15 Jun",
        hash: "d3f6018",
        message: "Tie the folding to the scroll",
        removed: 217,
      },
      {
        added: 504,
        body: "The whole guide is saved on first open. It has been tested in a train tunnel.",
        date: "30 Jun",
        hash: "68e1ca9",
        message: "Work without a signal",
        removed: 44,
      },
    ],
    cover: "map-fold",
    description:
      "Pocket travel guides that open like a paper map, and still open with no signal.",
    repo: "https://github.com",
    site: "https://example.com",
    slug: "foldout",
    stack: ["react", "motion", "vite", "cloudflare"],
    stars: 917,
    title: "Foldout",
    year: "2026",
  },
  {
    commits: [
      {
        added: 610,
        body: "A photographer friend sorted film on a light table and photos in a grid. The grid was slower.",
        date: "9 Jul",
        hash: "4e8d2f1",
        message: "Lay the frames out as film strips",
        removed: 0,
      },
      {
        added: 233,
        body: "The loupe bends the picture at its rim like real glass, and turns the negative into a positive.",
        branch: "loupe",
        date: "17 Jul",
        hash: "a90b6c3",
        message: "Add a magnifying glass",
        removed: 18,
      },
      {
        added: 71,
        body: "Frames load small and sharpen only under the glass, so a roll of 36 opens at once.",
        branch: "loupe",
        date: "25 Jul",
        hash: "1fd7e58",
        message: "Load full photos only under the glass",
        removed: 160,
      },
      {
        added: 349,
        body: "Share a roll with one link. The other person gets a loupe too.",
        date: "12 Aug",
        hash: "bc04a96",
        message: "Share a roll",
        removed: 87,
      },
    ],
    cover: "light-table",
    description:
      "A contact sheet for photographers. Slide the loupe over a negative to see the photo.",
    repo: "https://github.com",
    site: "https://example.com",
    slug: "loupe",
    stack: ["typescript", "react", "graphql", "postgres"],
    stars: 453,
    title: "Loupe",
    year: "2026",
  },
  {
    commits: [
      {
        added: 296,
        body: "Started as a text box for my own notes. It is still mostly a text box, and that is the point.",
        date: "2 Sep",
        hash: "e62a1d7",
        message: "Start with a text box",
        removed: 0,
      },
      {
        added: 318,
        body: "Type a slash and the menu opens where you are writing. Your hands never leave the keys.",
        branch: "commands",
        date: "10 Sep",
        hash: "08f5b9c",
        message: "Add commands behind a slash",
        removed: 52,
      },
      {
        added: 164,
        body: "Drop a file anywhere on the page. The box finds it.",
        branch: "commands",
        date: "21 Sep",
        hash: "7c3e4a0",
        message: "Accept files from anywhere",
        removed: 29,
      },
      {
        added: 88,
        body: "Three buttons did almost the same thing. Now there is one.",
        date: "5 Oct",
        hash: "d19f862",
        message: "Remove two buttons",
        removed: 402,
      },
    ],
    cover: "prompt-composer",
    description:
      "A writing box with commands, files and your choice of model, for any React app.",
    repo: "https://github.com",
    site: "https://example.com",
    slug: "slashbox",
    stack: ["typescript", "react", "shadcn", "tailwind"],
    stars: 2310,
    title: "Slashbox",
    year: "2026",
  },
  {
    commits: [
      {
        added: 445,
        body: "A ski town asked for a page with opening times. I asked whether the page could snow.",
        date: "16 Oct",
        hash: "93b0ce5",
        message: "Make it snow",
        removed: 0,
      },
      {
        added: 207,
        body: "Snow now settles on roofs, signs and the tops of letters, and slides off when it gets heavy.",
        branch: "snowfall",
        date: "28 Oct",
        hash: "5fa1d74",
        message: "Let the snow settle on things",
        removed: 66,
      },
      {
        added: 121,
        body: "The bakery edits its own hours from a phone. No one has called me since.",
        branch: "snowfall",
        date: "9 Nov",
        hash: "ae7629b",
        message: "Let shops change their own hours",
        removed: 35,
      },
      {
        added: 278,
        body: "The page follows the town's clock, so the lamps come on when they really do.",
        date: "24 Nov",
        hash: "20cd8f3",
        message: "Turn the lights on at dusk",
        removed: 90,
      },
    ],
    cover: "snowed-in",
    description:
      "A guide to a small ski town, with opening hours, lifts and snow that settles on the roofs.",
    repo: "https://github.com",
    site: "https://example.com",
    slug: "snowline",
    stack: ["next", "motion", "tailwind", "cloudflare"],
    stars: 188,
    title: "Snowline",
    year: "2026",
  },
];

export interface Experiment {
  cover: string;
  note: string;
  stack: Skill[];
  title: string;
}

export const EXPERIMENTS: Experiment[] = [
  {
    cover: "warp-grid",
    note: "A photo wall that bulges around the pointer, like looking through a lens.",
    stack: ["react", "typescript"],
    title: "Warped photo wall",
  },
  {
    cover: "rip-open",
    note: "Pull the page apart to find the next one. The torn edge is different every time.",
    stack: ["react", "motion"],
    title: "Torn paper",
  },
  {
    cover: "page-fold",
    note: "A brochure that folds over the edge of a drawer. Built in one long evening.",
    stack: ["react", "motion"],
    title: "Folded brochure",
  },
  {
    cover: "domino-run",
    note: "Photos standing in a line. You know what happens when you touch the first.",
    stack: ["react", "motion"],
    title: "Domino photos",
  },
  {
    cover: "notification-center",
    note: "Stacks, swipes and undo, copied from my phone to learn how it works.",
    stack: ["react", "shadcn", "motion"],
    title: "Notification centre",
  },
  {
    cover: "peel-pricing",
    note: "A price tag you peel to switch from monthly to yearly.",
    stack: ["react", "tailwind"],
    title: "Peeling prices",
  },
  {
    cover: "nightfall",
    note: "A hero that goes from noon to midnight as you scroll.",
    stack: ["next", "motion"],
    title: "Noon to midnight",
  },
  {
    cover: "cloth-trail",
    note: "A photo that hangs and folds like a sheet on a washing line.",
    stack: ["react", "typescript"],
    title: "Photo on cloth",
  },
];

export interface Day {
  count: number;
  date: string;
}

export const WEEKS = 52;
const DAY = 86_400_000;
/** The Sunday the graph starts on. */
const START = Date.UTC(2025, 11, 28);

const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43_758.5453;
  return value - Math.floor(value);
};

/** Made-up days, oldest first. Swap in your own from GitHub's contributions API. */
export const CONTRIBUTIONS: Day[] = Array.from(
  { length: WEEKS * 7 },
  (_, index) => {
    const week = Math.floor(index / 7);
    const weekday = index % 7;
    const rhythm = 0.55 + 0.45 * Math.sin(week * 0.42 + 1) * noise(week + 900);
    const rest = weekday === 0 || weekday === 6 ? 0.3 : 1;
    const away = week === 21 || week === 22 ? 0.08 : 1;
    const roll = noise(index);
    const count =
      roll < 0.14
        ? 0
        : Math.round(
            (2 + roll * roll * 26) * rhythm * rest * away + (week / WEEKS) * 3
          );
    return {
      count,
      date: new Date(START + index * DAY).toISOString().slice(0, 10),
    };
  }
);

export const weekOf = (date: string) =>
  Math.floor((Date.parse(date) - START) / (DAY * 7));

export const levelOf = (count: number) => {
  if (count === 0) {
    return 0;
  }
  return Math.min(Math.ceil(count / 6), 4);
};

/** One colour per level, from no commits to many. Set in layout.tsx. */
export const CELLS = [
  "--cell-0",
  "--cell-1",
  "--cell-2",
  "--cell-3",
  "--cell-4",
];
