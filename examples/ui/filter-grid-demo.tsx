import {
  FILTER_ALL,
  FilterGrid,
  FilterGridFilter,
  FilterGridFilters,
  FilterGridItems,
  FilterGridSearch,
} from "@/registry/ui/filter-grid";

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

export const FilterGridDemo = () => (
  <FilterGrid items={projects} className="max-w-xl">
    <div className="flex flex-col gap-2 @lg:flex-row @lg:items-center @lg:justify-between">
      <FilterGridFilters aria-label="Team">
        <FilterGridFilter value={FILTER_ALL}>All</FilterGridFilter>
        {tags.map((tag) => (
          <FilterGridFilter key={tag} value={tag}>
            {tag}
          </FilterGridFilter>
        ))}
      </FilterGridFilters>
      <FilterGridSearch placeholder="Search projects…" />
    </div>
    <FilterGridItems<Project>
      className="gap-2"
      empty="No projects match. Try another team or search."
    >
      {(project) => (
        <article
          className="relative flex h-20 flex-col justify-end overflow-hidden rounded-lg p-2.5 text-white"
          style={{
            backgroundImage: `linear-gradient(to top, rgb(0 0 0 / 0.65), rgb(0 0 0 / 0.1)), url(${project.image})`,
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
        >
          <h3 className="relative truncate text-sm leading-tight font-semibold">
            {project.title}
          </h3>
          <p className="relative truncate text-[11px] text-white/80">
            {project.tags.join(" · ")}
          </p>
        </article>
      )}
    </FilterGridItems>
  </FilterGrid>
);
