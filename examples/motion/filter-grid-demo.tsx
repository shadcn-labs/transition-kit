import {
  FILTER_ALL,
  FilterGrid,
  FilterGridFilter,
  FilterGridFilters,
  FilterGridItemPart,
  FilterGridItems,
  FilterGridLayoutToggle,
  FilterGridSearch,
} from "@/registry/motion/filter-grid";

interface Project {
  id: string;
  title: string;
  tags: string[];
  image: string;
}

const projects: Project[] = [
  {
    id: "brand",
    image: "/images/motion/cover-tide.webp",
    tags: ["Design"],
    title: "Brand refresh",
  },
  {
    id: "api",
    image: "/images/motion/coast-aerial.webp",
    tags: ["Engineering"],
    title: "Public API v2",
  },
  {
    id: "pricing",
    image: "/images/motion/cover-orb.webp",
    tags: ["Product"],
    title: "Pricing page",
  },
  {
    id: "icons",
    image: "/images/motion/coast-harbour.webp",
    tags: ["Design"],
    title: "Icon set",
  },
  {
    id: "sync",
    image: "/images/motion/cover-bloom.webp",
    tags: ["Engineering"],
    title: "Offline sync",
  },
  {
    id: "onboarding",
    image: "/images/motion/coast-huts.webp",
    tags: ["Product", "Design"],
    title: "Onboarding flow",
  },
  {
    id: "tokens",
    image: "/images/motion/cover-dusk.webp",
    tags: ["Design", "Engineering"],
    title: "Design tokens",
  },
  {
    id: "search",
    image: "/images/motion/coast-white.webp",
    tags: ["Engineering"],
    title: "Search index",
  },
  {
    id: "roadmap",
    image: "/images/motion/pass.webp",
    tags: ["Product"],
    title: "Q3 roadmap",
  },
  {
    id: "motion",
    image: "/images/motion/coast-sunset.webp",
    tags: ["Design"],
    title: "Motion guide",
  },
  {
    id: "ci",
    image: "/images/motion/cover-tide.webp",
    tags: ["Engineering"],
    title: "Faster CI",
  },
  {
    id: "interviews",
    image: "/images/motion/coast-aerial.webp",
    tags: ["Product"],
    title: "User interviews",
  },
];

const tags = ["Design", "Engineering", "Product"];

const tones: Record<string, string> = {
  Design:
    "bg-violet-500/10 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  Engineering:
    "bg-sky-500/10 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Product:
    "bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};

export const FilterGridDemo = () => (
  <FilterGrid items={projects} className="max-w-xl">
    <div className="flex flex-col gap-2 @xl:flex-row @xl:items-center @xl:justify-between">
      <FilterGridFilters aria-label="Team">
        <FilterGridFilter value={FILTER_ALL}>All</FilterGridFilter>
        {tags.map((tag) => (
          <FilterGridFilter key={tag} value={tag}>
            {tag}
          </FilterGridFilter>
        ))}
      </FilterGridFilters>
      <div className="flex items-center gap-2">
        <FilterGridSearch
          placeholder="Search projects…"
          className="flex-1 @lg:w-auto @xl:w-40 @xl:flex-none"
        />
        <FilterGridLayoutToggle />
      </div>
    </div>
    <FilterGridItems<Project>
      className="gap-2 data-[layout=list]:gap-0.5"
      empty="No projects match. Try another team or search."
    >
      {(project, _index, layout) =>
        layout === "grid" ? (
          <article className="relative">
            <FilterGridItemPart part="media">
              <div className="relative h-20 overflow-hidden rounded-lg">
                <img
                  src={project.image}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 size-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/65 to-black/10" />
              </div>
            </FilterGridItemPart>
            <div className="absolute inset-x-2.5 bottom-2 min-w-0 text-white">
              <FilterGridItemPart part="title" text>
                <h3 className="w-fit max-w-full truncate text-sm leading-tight font-semibold">
                  {project.title}
                </h3>
              </FilterGridItemPart>
              <p className="truncate text-[11px] text-white/80">
                {project.tags.join(" · ")}
              </p>
            </div>
          </article>
        ) : (
          <article className="hover:bg-muted/60 flex items-center gap-3 rounded-lg p-1.5 transition-colors dark:hover:bg-white/[0.04]">
            <FilterGridItemPart part="media">
              <div className="relative h-9 w-16 shrink-0 overflow-hidden rounded-md">
                <img
                  src={project.image}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 size-full object-cover"
                />
              </div>
            </FilterGridItemPart>
            <FilterGridItemPart part="title" text>
              <h3 className="min-w-0 flex-1 truncate text-sm font-medium">
                {project.title}
              </h3>
            </FilterGridItemPart>
            <span className="ml-auto hidden shrink-0 gap-1 @sm:flex">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium ${tones[tag]}`}
                >
                  {tag}
                </span>
              ))}
            </span>
          </article>
        )
      }
    </FilterGridItems>
  </FilterGrid>
);
