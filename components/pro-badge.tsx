import { cn } from "@/lib/utils";

const BADGE =
  "inline-flex h-4 items-center rounded-sm px-1.5 text-[10px] leading-none font-medium";

export const ProBadge = ({ className }: { className?: string }) => (
  <span
    data-slot="pro-badge"
    className={cn(BADGE, "bg-brand text-white", className)}
  >
    Pro
  </span>
);

export const NewBadge = ({ className }: { className?: string }) => (
  <span
    data-slot="new-badge"
    className={cn(BADGE, "bg-brand/12 text-brand-text", className)}
  >
    New
  </span>
);
