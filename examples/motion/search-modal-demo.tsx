"use client";

import {
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderClosedIcon,
  ImageIcon,
  SlidersHorizontalIcon,
  MusicIcon,
  PresentationIcon,
  SearchIcon,
  UsersRoundIcon,
} from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  SearchModal,
  SearchModalButton,
  SearchModalEmpty,
  SearchModalFilters,
  SearchModalGroup,
  SearchModalInput,
  SearchModalItem,
  SearchModalList,
  SearchModalFooter,
  SearchModalResults,
} from "@/registry/motion/search-modal";

interface Result {
  id: string;
  title: string;
  media: ReactNode;
  trailing?: ReactNode;
}

const avatar = (src: string) => (
  <img
    src={src}
    alt=""
    draggable={false}
    loading="lazy"
    className="rounded-full"
  />
);

const photo = (src: string) => (
  <img
    src={src}
    alt=""
    draggable={false}
    loading="lazy"
    className="rounded-[6px]"
  />
);

const fileTile = (Icon: typeof FileTextIcon) => (
  <span className="bg-muted text-muted-foreground grid size-full place-items-center rounded-[6px]">
    <Icon className="size-3.5" />
  </span>
);

const GROUPS: { value: string; label: string; results: Result[] }[] = [
  {
    label: "People",
    results: [
      {
        id: "ava",
        media: avatar("/images/people/ava.webp"),
        title: "Ava Chen",
        trailing: "Admin",
      },
      {
        id: "marcus",
        media: avatar("/images/people/marcus.webp"),
        title: "Marcus Reid",
        trailing: "Owner",
      },
      {
        id: "mira",
        media: avatar("/images/people/mira.webp"),
        title: "Mira Okafor",
        trailing: "Admin",
      },
      {
        id: "priya",
        media: avatar("/images/people/priya.webp"),
        title: "Priya Patel",
        trailing: "Editor",
      },
      {
        id: "diego",
        media: avatar("/images/people/diego.webp"),
        title: "Diego Alvarez",
        trailing: "Viewer",
      },
      {
        id: "tom",
        media: avatar("/images/people/tom.webp"),
        title: "Tom Becker",
        trailing: "Editor",
      },
    ],
    value: "people",
  },
  {
    label: "Files",
    results: [
      {
        id: "launch-deck",
        media: fileTile(PresentationIcon),
        title: "Launch Plan.pptx",
        trailing: "5.3 MB",
      },
      {
        id: "interview-notes",
        media: fileTile(FileTextIcon),
        title: "Interview Notes.docx",
        trailing: "1.2 MB",
      },
      {
        id: "budget",
        media: fileTile(FileSpreadsheetIcon),
        title: "Q4 Budget.xlsx",
        trailing: "840 KB",
      },
      {
        id: "brand-guide",
        media: fileTile(FileTextIcon),
        title: "Brand Guidelines.pdf",
        trailing: "14.8 MB",
      },
      {
        id: "roadmap",
        media: fileTile(PresentationIcon),
        title: "Roadmap 2027.pptx",
        trailing: "3.9 MB",
      },
    ],
    value: "files",
  },
  {
    label: "Media",
    results: [
      {
        id: "harbour",
        media: photo("/images/motion/coast-harbour.webp"),
        title: "Harbour at Dawn.jpg",
        trailing: "JPG",
      },
      {
        id: "sunset",
        media: photo("/images/motion/coast-sunset.webp"),
        title: "Coast Sunset.jpg",
        trailing: "JPG",
      },
      {
        id: "huts",
        media: photo("/images/motion/coast-huts.webp"),
        title: "Beach Huts.jpg",
        trailing: "JPG",
      },
    ],
    value: "media",
  },
  {
    label: "Music",
    results: [
      {
        id: "slow-water",
        media: photo("/images/motion/cover-tide.webp"),
        title: "Slow Water",
        trailing: "3:42",
      },
      {
        id: "afterglow",
        media: photo("/images/motion/cover-orb.webp"),
        title: "Afterglow",
        trailing: "4:05",
      },
      {
        id: "night-drive",
        media: photo("/images/motion/cover-dusk.webp"),
        title: "Night Drive",
        trailing: "5:11",
      },
    ],
    value: "music",
  },
];

const ICONS: Record<string, ReactNode> = {
  files: <FolderClosedIcon />,
  media: <ImageIcon />,
  music: <MusicIcon />,
  people: <UsersRoundIcon />,
};

const PREVIEW = 3;

export const SearchModalDemo = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(true);
  const [opened, setOpened] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();
  const matches = GROUPS.map((group) => ({
    ...group,
    results: group.results.filter((result) =>
      result.title.toLowerCase().includes(needle)
    ),
  }));
  const visible = matches
    .filter((group) => filter === "all" || group.value === filter)
    .map((group) => ({
      ...group,
      results:
        filter === "all" ? group.results.slice(0, PREVIEW) : group.results,
    }))
    .filter((group) => group.results.length > 0);
  const count = visible.reduce(
    (total, group) => total + group.results.length,
    0
  );

  const filters = [
    { label: "All", value: "all" },
    ...matches.map((group) => ({
      icon: ICONS[group.value],
      label: group.label,
      value: group.value,
    })),
  ];

  const select = (title: string) => {
    setOpened(title);
    setOpen(false);
  };

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-secondary text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 flex h-8 w-full max-w-64 items-center gap-2 rounded-md px-2.5 text-sm transition-colors outline-none focus-visible:ring-[3px] dark:bg-card"
      >
        <SearchIcon className="size-4 opacity-50" />
        Search people, files...
      </button>
      <p className="text-muted-foreground text-xs">
        {opened ? (
          <>
            Opened <span className="text-foreground">{opened}</span>
          </>
        ) : (
          "Type to filter, then use the arrow keys"
        )}
      </p>
      <SearchModal
        open={open}
        onOpenChange={setOpen}
        query={query}
        onQueryChange={setQuery}
      >
        <SearchModalInput>
          <SearchModalButton
            aria-label="Filters"
            aria-pressed={showFilters}
            onClick={() => setShowFilters((current) => !current)}
          >
            <SlidersHorizontalIcon />
          </SearchModalButton>
        </SearchModalInput>
        <SearchModalResults>
          <SearchModalFilters
            filters={filters}
            value={filter}
            onValueChange={setFilter}
            collapsed={!showFilters}
          />
          <SearchModalList>
            {visible.map((group) => (
              <SearchModalGroup key={group.value} heading={group.label}>
                {group.results.map((result) => (
                  <SearchModalItem
                    key={result.id}
                    value={result.id}
                    title={result.title}
                    media={result.media}
                    trailing={result.trailing}
                    onSelect={() => select(result.title)}
                  />
                ))}
              </SearchModalGroup>
            ))}
            {visible.length === 0 && (
              <SearchModalEmpty key="empty">
                <span className="text-foreground font-medium">
                  No results for &ldquo;{query.trim()}&rdquo;
                </span>
                <span className="text-xs">
                  Try a name, a file type or another filter
                </span>
              </SearchModalEmpty>
            )}
          </SearchModalList>
        </SearchModalResults>
        <SearchModalFooter count={count} />
      </SearchModal>
    </div>
  );
};
