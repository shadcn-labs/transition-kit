"use client";

import {
  AudioLinesIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  PresentationIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  FILTER_ALL,
  FilterGrid,
  FilterGridFilter,
  FilterGridFilters,
  FilterGridHeader,
  FilterGridItemPart,
  FilterGridItems,
  FilterGridLayoutToggle,
  FilterGridSearch,
  FilterGridTitle,
} from "@/registry/motion/filter-grid";

interface LibraryFile {
  id: string;
  name: string;
  tags: string[];
  size: string;
  edited: string;
  owner: string;
  image?: string;
  icon?: LucideIcon;
}

const FILES: LibraryFile[] = [
  {
    edited: "2 min ago",
    id: "cliffs",
    image: "/images/motion/coast-aerial.webp",
    name: "cliffs-from-above.jpg",
    owner: "Mira",
    size: "8.2 MB",
    tags: ["Photos"],
  },
  {
    edited: "1 h ago",
    icon: FileTextIcon,
    id: "brief",
    name: "spring-campaign.pdf",
    owner: "Tom",
    size: "1.4 MB",
    tags: ["Docs"],
  },
  {
    edited: "3 h ago",
    id: "huts",
    image: "/images/motion/coast-huts.webp",
    name: "beach-huts.jpg",
    owner: "Ava",
    size: "5.8 MB",
    tags: ["Photos"],
  },
  {
    edited: "Yesterday",
    icon: AudioLinesIcon,
    id: "interview",
    name: "founder-interview.m4a",
    owner: "Diego",
    size: "24 MB",
    tags: ["Audio"],
  },
  {
    edited: "Yesterday",
    id: "harbour",
    image: "/images/motion/coast-harbour.webp",
    name: "harbour-at-dusk.jpg",
    owner: "Mira",
    size: "6.1 MB",
    tags: ["Photos"],
  },
  {
    edited: "Mon",
    icon: FileSpreadsheetIcon,
    id: "budget",
    name: "shoot-budget.xlsx",
    owner: "Priya",
    size: "320 KB",
    tags: ["Docs"],
  },
  {
    edited: "Mon",
    icon: PresentationIcon,
    id: "deck",
    name: "launch-deck.key",
    owner: "Marcus",
    size: "18 MB",
    tags: ["Docs"],
  },
  {
    edited: "12 Dec",
    id: "sunset",
    image: "/images/motion/coast-sunset.webp",
    name: "last-light.jpg",
    owner: "Ava",
    size: "7.4 MB",
    tags: ["Photos"],
  },
  {
    edited: "9 Dec",
    icon: AudioLinesIcon,
    id: "voiceover",
    name: "voiceover-take-3.wav",
    owner: "Diego",
    size: "41 MB",
    tags: ["Audio"],
  },
];

const KINDS = ["Photos", "Docs", "Audio"];

const RAISED =
  "border-background bg-muted text-foreground/80 grid place-items-center overflow-hidden border-2 dark:shadow-none";

const CardPreview = ({ file: { icon: Icon, image } }: { file: LibraryFile }) =>
  image ? (
    <img
      src={image}
      alt=""
      draggable={false}
      className="bg-muted ring-border/60 h-24 w-full rounded-[14px] object-cover ring-1"
    />
  ) : (
    <div className="bg-muted/50 ring-border/60 grid h-24 w-full place-items-center rounded-[14px] ring-1 dark:bg-white/[0.03]">
      {Icon && (
        <span
          className={cn(
            RAISED,
            "size-10 rounded-[11px] shadow-[0_1px_3px_rgb(0_0_0/0.14)] transition-transform duration-300 group-hover/card:-translate-y-0.5"
          )}
        >
          <Icon aria-hidden className="size-4" />
        </span>
      )}
    </div>
  );

const RowPreview = ({ file: { icon: Icon, image } }: { file: LibraryFile }) => (
  <span
    className={cn(
      RAISED,
      "size-9 rounded-[10px] shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
    )}
  >
    {image ? (
      <img
        src={image}
        alt=""
        draggable={false}
        className="size-full object-cover"
      />
    ) : (
      Icon && <Icon aria-hidden className="size-4" />
    )}
  </span>
);

const Owner = ({ name }: { name: string }) => (
  <img
    src={`/images/people/${name.toLowerCase()}.webp`}
    alt={name}
    draggable={false}
    className="size-5 shrink-0 rounded-full object-cover"
  />
);

const FileCard = ({ file }: { file: LibraryFile }) => (
  <article className="group/card flex flex-col gap-2">
    <FilterGridItemPart part="preview">
      <CardPreview file={file} />
    </FilterGridItemPart>
    <div className="flex items-center gap-2 px-0.5">
      <div className="min-w-0 flex-1">
        <FilterGridItemPart part="name" text>
          <h3 className="w-fit max-w-full truncate text-[13px] font-medium">
            {file.name}
          </h3>
        </FilterGridItemPart>
        <p className="text-muted-foreground truncate text-xs tabular-nums">
          {file.size}
        </p>
      </div>
      <Owner name={file.owner} />
    </div>
  </article>
);

const FileRow = ({ file }: { file: LibraryFile }) => (
  <article className="group/row hover:bg-muted/40 flex min-h-14 items-center gap-3 py-2.5 pr-2 pl-2.5 transition-colors dark:hover:bg-white/[0.02]">
    <div className="shrink-0 transition-[rotate] duration-300 group-hover/row:-rotate-6">
      <FilterGridItemPart part="preview">
        <RowPreview file={file} />
      </FilterGridItemPart>
    </div>
    <div className="min-w-0 flex-1">
      <FilterGridItemPart part="name" text>
        <h3 className="w-fit max-w-full truncate text-sm font-medium">
          {file.name}
        </h3>
      </FilterGridItemPart>
      <p className="text-muted-foreground truncate text-xs tabular-nums">
        {file.size} · {file.owner}
      </p>
    </div>
    <span className="text-muted-foreground hidden text-xs tabular-nums @sm:block">
      {file.edited}
    </span>
    <button
      type="button"
      aria-label={`Download ${file.name}`}
      className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 grid size-7 shrink-0 cursor-pointer place-items-center rounded-md outline-none transition-colors focus-visible:ring-[3px] dark:hover:bg-white/[0.06]"
    >
      <DownloadIcon aria-hidden className="size-3.5" />
    </button>
  </article>
);

export const FilterGridDemo = () => (
  <FilterGrid items={FILES} defaultLayout="list" className="max-w-xl">
    <FilterGridHeader>
      <FilterGridTitle className="@max-sm:hidden">Library</FilterGridTitle>
      <FilterGridSearch placeholder="Search files" />
      <FilterGridLayoutToggle />
    </FilterGridHeader>
    <FilterGridFilters aria-label="File type">
      <FilterGridFilter value={FILTER_ALL}>All</FilterGridFilter>
      {KINDS.map((kind) => (
        <FilterGridFilter key={kind} value={kind}>
          {kind}
        </FilterGridFilter>
      ))}
    </FilterGridFilters>
    <FilterGridItems<LibraryFile> empty="No files match. Try another type or search.">
      {(file, _index, layout) =>
        layout === "grid" ? <FileCard file={file} /> : <FileRow file={file} />
      }
    </FilterGridItems>
  </FilterGrid>
);
