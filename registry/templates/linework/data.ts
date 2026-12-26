import type { IconName } from "@/registry/templates/linework/icons";

export const PERSON = {
  city: "Lisbon",
  email: "hello@example.com",
  intro:
    "I build interfaces that stay quiet and quick, mostly in React, and I like fixing the small things people stop noticing.",
  name: "Sol Arden",
  photo: "/images/people/marcus.webp",
  role: "Design Engineer",
};

export const LINKS = [
  { href: "https://github.com", label: "GitHub" },
  { href: "https://x.com", label: "X" },
  { href: "https://read.cv", label: "Read.cv" },
];

export const STACK: { icon: IconName; label: string }[] = [
  { icon: "typescript", label: "TypeScript" },
  { icon: "react", label: "React" },
  { icon: "next", label: "Next.js" },
  { icon: "tailwind", label: "Tailwind" },
  { icon: "motion", label: "Motion" },
  { icon: "shadcn", label: "shadcn/ui" },
  { icon: "vite", label: "Vite" },
  { icon: "node", label: "Node.js" },
  { icon: "postgres", label: "PostgreSQL" },
  { icon: "graphql", label: "GraphQL" },
  { icon: "docker", label: "Docker" },
  { icon: "figma", label: "Figma" },
];

export interface Job {
  company: string;
  period: string;
  role: string;
  summary: string;
}

export const JOBS: Job[] = [
  {
    company: "Harbor",
    period: "2023 to now",
    role: "Lead Interface Engineer",
    summary: "Run the design system and the team of four behind it.",
  },
  {
    company: "Mapworks",
    period: "2020 to 2023",
    role: "Frontend Engineer",
    summary: "Built the map editor that city planners use every day.",
  },
  {
    company: "Studio Ode",
    period: "2018 to 2020",
    role: "Junior Developer",
    summary: "Sites for museums, bakeries and one very patient florist.",
  },
];

export const WEEKS = 52;
const DAY = 86_400_000;
/** The Sunday the graph starts on. */
const START = Date.UTC(2025, 11, 28);

const noise = (seed: number) => {
  const value = Math.sin(seed * 91.3 + 47.1) * 43_758.5453;
  return value - Math.floor(value);
};

/** Made-up days, oldest first. Swap in your own from GitHub's contributions API. */
export const CONTRIBUTIONS = Array.from({ length: WEEKS * 7 }, (_, index) => {
  const week = Math.floor(index / 7);
  const weekend = index % 7 === 0 || index % 7 === 6;
  const roll = noise(index);
  const busy = 0.6 + 0.4 * Math.sin(week * 0.37);
  return {
    count:
      roll < 0.2
        ? 0
        : Math.round((1 + roll * roll * 20) * busy * (weekend ? 0.3 : 1)),
    date: new Date(START + index * DAY).toISOString().slice(0, 10),
  };
});

export interface Project {
  /** Name of the still and clip in PREVIEWS. */
  cover: string;
  line: string;
  repo: string;
  /** What changed, before and after. */
  results: { after: number; before: number; label: string; unit: string }[];
  role: string;
  site: string;
  slug: string;
  stack: string;
  story: { body: string; title: string }[];
  title: string;
  year: string;
}

/** Each cover is <name>-light and <name>-dark, as a .webp still and an .mp4 clip. */
export const PREVIEWS = "/images/previews/";

export const PROJECTS: Project[] = [
  {
    cover: "notification-center",
    line: "One inbox for every alert a team gets, sorted by who needs to act.",
    repo: "https://github.com",
    results: [
      { after: 9, before: 64, label: "Alerts read per day", unit: "" },
      { after: 0.4, before: 2.1, label: "Time to open", unit: "s" },
      { after: 38, before: 210, label: "Script size", unit: " KB" },
    ],
    role: "Design and frontend",
    site: "https://example.com",
    slug: "nudge",
    stack: "React, Motion, Postgres",
    story: [
      {
        body: "People had muted everything. When the alert that mattered came, it landed in the same pile as forty that didn't.",
        title: "The problem",
      },
      {
        body: "I grouped alerts by the action they ask for, not the tool they come from. Anything with no action goes quiet by itself. The rest can be cleared with one swipe, and one undo.",
        title: "What I built",
      },
      {
        body: "The undo was meant for mistakes. It turned out people clear faster when they know they can take it back.",
        title: "What I learned",
      },
    ],
    title: "Nudge",
    year: "2026",
  },
  {
    cover: "customer-stories",
    line: "Restaurant owners tell their own story, with the numbers beside it.",
    repo: "https://github.com",
    results: [
      { after: 1.1, before: 4.8, label: "Largest paint", unit: "s" },
      { after: 3, before: 11, label: "Clicks to a demo", unit: "" },
      { after: 12, before: 90, label: "Minutes to add a story", unit: "" },
    ],
    role: "Frontend",
    site: "https://example.com",
    slug: "tablemates",
    stack: "Next.js, Tailwind, Motion",
    story: [
      {
        body: "Every quote on the old page could have been about any product. Owners skipped them, and so did the sales team.",
        title: "The problem",
      },
      {
        body: "Each story now opens on a face, says one thing, and shows three numbers from that restaurant's own till. The card widens as you reach it, so you read one at a time.",
        title: "What I built",
      },
      {
        body: "Three honest numbers beat a paragraph of praise. The team now asks for the numbers first.",
        title: "What I learned",
      },
    ],
    title: "Tablemates",
    year: "2026",
  },
  {
    cover: "attachments",
    line: "A file box that keeps its place when the network doesn't.",
    repo: "https://github.com",
    results: [
      { after: 2, before: 31, label: "Failed uploads per 1,000", unit: "" },
      { after: 6, before: 19, label: "Support emails a week", unit: "" },
      { after: 11, before: 74, label: "Script size", unit: " KB" },
    ],
    role: "Design and frontend",
    site: "https://example.com",
    slug: "holdall",
    stack: "TypeScript, React, Node.js",
    story: [
      {
        body: "Uploads on trains failed at ninety percent and started again from zero. People gave up and sent an email.",
        title: "The problem",
      },
      {
        body: "Files go up in pieces and carry on from the last one that arrived. The list never jumps: a row keeps its height from the moment you drop the file.",
        title: "What I built",
      },
      {
        body: "Holding still is a feature. Most of the praise was about the list not moving.",
        title: "What I learned",
      },
    ],
    title: "Holdall",
    year: "2025",
  },
  {
    cover: "archive-flight",
    line: "Twenty years of family photos you fly through instead of scroll.",
    repo: "https://github.com",
    results: [
      { after: 1.6, before: 9.2, label: "Time to first photo", unit: "s" },
      { after: 180, before: 940, label: "Memory", unit: " MB" },
      { after: 2, before: 7, label: "Taps to reach a year", unit: "" },
    ],
    role: "Everything",
    site: "https://example.com",
    slug: "backroll",
    stack: "React, Vite, Cloudflare",
    story: [
      {
        body: "My parents have forty thousand photos and look at twelve of them. A grid that long has no landmarks.",
        title: "The problem",
      },
      {
        body: "Photos hang in space by date. You fly past them, and the year in front of you is always written large. A scale at the side takes you anywhere in two taps.",
        title: "What I built",
      },
      {
        body: "They don't search. They wander, find one, and call someone about it.",
        title: "What I learned",
      },
    ],
    title: "Backroll",
    year: "2025",
  },
  {
    cover: "peel-pricing",
    line: "A pricing page where switching to yearly peels the old price away.",
    repo: "https://github.com",
    results: [
      { after: 4, before: 13, label: "Rows in the table", unit: "" },
      { after: 0.6, before: 1.9, label: "Time to open", unit: "s" },
      { after: 8, before: 26, label: "Pricing emails a week", unit: "" },
    ],
    role: "Frontend",
    site: "https://example.com",
    slug: "sticker",
    stack: "React, Tailwind, Motion",
    story: [
      {
        body: "The monthly and yearly prices swapped in place, so nobody noticed the yearly one was lower.",
        title: "The problem",
      },
      {
        body: "The price is a sticker. Choose yearly and it peels off to show the new one underneath, with the saving written in plain money.",
        title: "What I built",
      },
      {
        body: "A change people can see happening needs no badge to explain it.",
        title: "What I learned",
      },
    ],
    title: "Sticker",
    year: "2025",
  },
  {
    cover: "nightfall",
    line: "A launch page where the sun sets as you read, then the agents clock in.",
    repo: "https://github.com",
    results: [
      { after: 0.9, before: 3.4, label: "Largest paint", unit: "s" },
      { after: 4, before: 16, label: "Milliseconds per frame", unit: "" },
      { after: 60, before: 480, label: "Images", unit: " KB" },
    ],
    role: "Design and frontend",
    site: "https://example.com",
    slug: "late-shift",
    stack: "Next.js, WebGL, Motion",
    story: [
      {
        body: "The product works while its customers sleep. The old page said so in a sentence nobody read.",
        title: "The problem",
      },
      {
        body: "The sky is drawn live and follows your scroll from noon to midnight. By the time you reach the sign-up, it is dark and the work has started.",
        title: "What I built",
      },
      {
        body: "Drawing the sky was cheaper than loading a picture of one.",
        title: "What I learned",
      },
    ],
    title: "Late Shift",
    year: "2024",
  },
];

export interface Note {
  body: string[];
  date: string;
  title: string;
}

export const NOTES: Note[] = [
  {
    body: [
      "A page that jumps while you read it has lost your place, and you notice before you know why. I now give everything its height first and its content second.",
      "It is dull work. Reserve the row, reserve the image, reserve the line where the error will go. Nobody will thank you, because nothing will happen.",
    ],
    date: "Nov 2026",
    title: "Holding still is a feature",
  },
  {
    body: [
      "I used to pick a duration and an easing curve for each animation. Then I tried stopping them halfway, the way people do, and they fell apart.",
      "A spring has no end time. Change its target in mid-flight and it carries its speed into the turn. That is why it feels like a thing and a curve feels like a film of one.",
    ],
    date: "Aug 2026",
    title: "Why I stopped choosing durations",
  },
  {
    body: [
      "Unplug the mouse on a Friday and use what you built. The first hour is embarrassing.",
      "By the second week the tab order made sense. By the fourth, the menus were faster for everyone, because the shortcuts I added for myself were good.",
    ],
    date: "May 2026",
    title: "Fridays without a mouse",
  },
  {
    body: [
      "Every shadow, badge and border is there to say these things belong together, or those don't. A line one pixel wide says the same and costs nothing.",
      "This site is made of them. When a layout stops working, I take things out until only the lines are left, and see if it still makes sense.",
    ],
    date: "Feb 2026",
    title: "One pixel is enough",
  },
];
