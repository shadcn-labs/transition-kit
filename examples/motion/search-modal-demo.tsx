"use client";

import {
  CheckIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderClosedIcon,
  ImageIcon,
  Link2Icon,
  SlidersHorizontalIcon,
  MusicIcon,
  PresentationIcon,
  SearchIcon,
  UsersRoundIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
  SearchModal,
  SearchModalBadge,
  SearchModalButton,
  SearchModalEmpty,
  SearchModalFilters,
  SearchModalGroup,
  SearchModalInput,
  SearchModalItem,
  SearchModalItemAction,
  SearchModalList,
  SearchModalFooter,
  SearchModalResults,
} from "@/registry/motion/search-modal";

interface Result {
  id: string;
  title: string;
  media: ReactNode;
  badge?: ReactNode;
  description: ReactNode[];
  trailing?: ReactNode;
}

const typeChip = (label: string) => (
  <SearchModalBadge>{label}</SearchModalBadge>
);

const role = (name: string) => (
  <span className="text-foreground font-medium">{name}</span>
);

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
    className="border-background rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)]"
  />
);

const fileTile = (Icon: typeof FileTextIcon) => (
  <span className="bg-muted border-background text-foreground grid size-full place-items-center rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)] dark:shadow-none">
    <Icon className="size-[18px]" />
  </span>
);

const GROUPS: { value: string; label: string; results: Result[] }[] = [
  {
    label: "People",
    results: [
      {
        badge: <SearchModalBadge tone="success">Active</SearchModalBadge>,
        description: ["ava@lumen.studio", role("Admin")],
        id: "ava",
        media: avatar("/images/people/ava.webp"),
        title: "Ava Chen",
        trailing: "Now",
      },
      {
        badge: <SearchModalBadge tone="success">Active</SearchModalBadge>,
        description: ["marcus@lumen.studio", role("Owner")],
        id: "marcus",
        media: avatar("/images/people/marcus.webp"),
        title: "Marcus Reid",
        trailing: "5m ago",
      },
      {
        badge: <SearchModalBadge tone="danger">Inactive</SearchModalBadge>,
        description: ["mira@lumen.studio", role("Admin")],
        id: "mira",
        media: avatar("/images/people/mira.webp"),
        title: "Mira Okafor",
        trailing: "3w ago",
      },
      {
        badge: <SearchModalBadge tone="success">Active</SearchModalBadge>,
        description: ["priya@lumen.studio", role("Editor")],
        id: "priya",
        media: avatar("/images/people/priya.webp"),
        title: "Priya Patel",
        trailing: "1h ago",
      },
      {
        badge: <SearchModalBadge tone="amber">Away</SearchModalBadge>,
        description: ["diego@lumen.studio", role("Viewer")],
        id: "diego",
        media: avatar("/images/people/diego.webp"),
        title: "Diego Alvarez",
        trailing: "1d ago",
      },
      {
        badge: <SearchModalBadge tone="danger">Inactive</SearchModalBadge>,
        description: ["tom@lumen.studio", role("Editor")],
        id: "tom",
        media: avatar("/images/people/tom.webp"),
        title: "Tom Becker",
        trailing: "2mo ago",
      },
    ],
    value: "people",
  },
  {
    label: "Files",
    results: [
      {
        description: ["5.31 MB", "Edited 12 min ago"],
        id: "launch-deck",
        media: fileTile(PresentationIcon),
        title: "Launch Plan.pptx",
        trailing: typeChip("PPTX"),
      },
      {
        description: ["1.2 MB", "Edited yesterday"],
        id: "interview-notes",
        media: fileTile(FileTextIcon),
        title: "Interview Notes.docx",
        trailing: typeChip("DOCX"),
      },
      {
        description: ["840 KB", "Edited 3 days ago"],
        id: "budget",
        media: fileTile(FileSpreadsheetIcon),
        title: "Q4 Budget.xlsx",
        trailing: typeChip("XLSX"),
      },
      {
        description: ["14.8 MB", "Edited last week"],
        id: "brand-guide",
        media: fileTile(FileTextIcon),
        title: "Brand Guidelines.pdf",
        trailing: typeChip("PDF"),
      },
      {
        description: ["3.9 MB", "Edited 2 weeks ago"],
        id: "roadmap",
        media: fileTile(PresentationIcon),
        title: "Roadmap 2027.pptx",
        trailing: typeChip("PPTX"),
      },
    ],
    value: "files",
  },
  {
    label: "Media",
    results: [
      {
        description: ["2.4 MB", "JPG"],
        id: "harbour",
        media: photo("/images/motion/coast-harbour.webp"),
        title: "Harbour at Dawn.jpg",
        trailing: "1600 × 1200",
      },
      {
        description: ["3.1 MB", "JPG"],
        id: "sunset",
        media: photo("/images/motion/coast-sunset.webp"),
        title: "Coast Sunset.jpg",
        trailing: "1600 × 1200",
      },
      {
        description: ["2.8 MB", "JPG"],
        id: "huts",
        media: photo("/images/motion/coast-huts.webp"),
        title: "Beach Huts.jpg",
        trailing: "1600 × 1200",
      },
    ],
    value: "media",
  },
  {
    label: "Music",
    results: [
      {
        description: ["Low Tide Club", "Single"],
        id: "slow-water",
        media: photo("/images/motion/cover-tide.webp"),
        title: "Slow Water",
        trailing: "3:42",
      },
      {
        description: ["Marlo Venn", "Single"],
        id: "afterglow",
        media: photo("/images/motion/cover-orb.webp"),
        title: "Afterglow",
        trailing: "4:05",
      },
      {
        description: ["Nadia Oro", "Single"],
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
  const [copied, setCopied] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);

  useEffect(() => {
    if (copied === null) {
      return;
    }
    const timer = setTimeout(() => setCopied(null), 1400);
    return () => clearTimeout(timer);
  }, [copied]);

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

  const total = visible.reduce((sum, group) => sum + group.results.length, 0);

  const filters = [
    { label: "All", value: "all" },
    ...matches.map((group) => ({
      count: group.results.length,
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
        className="border-border bg-card text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 flex h-10 w-full max-w-64 items-center gap-2.5 rounded-xl border px-3 text-sm shadow-xs transition-colors outline-none focus-visible:ring-[3px]"
      >
        <SearchIcon className="size-4" />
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
                    badge={result.badge}
                    description={result.description}
                    trailing={result.trailing}
                    onSelect={() => select(result.title)}
                    actions={
                      <SearchModalItemAction
                        aria-label={`Copy link to ${result.title}`}
                        onClick={() => setCopied(result.id)}
                      >
                        {copied === result.id ? <CheckIcon /> : <Link2Icon />}
                      </SearchModalItemAction>
                    }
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
        <SearchModalFooter count={total} />
      </SearchModal>
    </div>
  );
};
