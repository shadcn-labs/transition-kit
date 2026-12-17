"use client";

import { useNavigate } from "@tanstack/react-router";

import { MorphSelect, MorphSelectItem } from "@/components/morph-select";
import { DOCS_LIBRARIES } from "@/constants/nav";
import type { DocsLibrary } from "@/lib/docs";
import { items } from "@/registry/items";
import { PRO_CATALOG } from "@/registry/pro-catalog";

const isMotion = (name: string) => name.startsWith("motion/");

const COUNTS: Record<DocsLibrary, number> = {
  motion:
    items.filter((item) => item.group === "motion").length +
    PRO_CATALOG.filter((item) => isMotion(item.name)).length,
  "view-transitions":
    items.filter((item) => item.group !== "motion" && item.kind !== "core")
      .length + PRO_CATALOG.filter((item) => !isMotion(item.name)).length,
};

export const DocsLibrarySwitcher = ({
  library,
  onNavigate,
  className,
}: {
  library: DocsLibrary;
  onNavigate?: () => void;
  className?: string;
}) => {
  const navigate = useNavigate();
  const current = DOCS_LIBRARIES.find(({ id }) => id === library);

  const handleChange = (next: string) => {
    const target = DOCS_LIBRARIES.find(({ id }) => id === next);
    if (!target) {
      return;
    }
    const to: string = target.href;
    onNavigate?.();
    navigate({ to, viewTransition: { types: ["nav-sidebar"] } });
  };

  return (
    <MorphSelect
      value={library}
      onValueChange={handleChange}
      label={`Component library: ${current?.name}`}
      className={className}
      display={current?.name}
    >
      {DOCS_LIBRARIES.map(({ id, name }) => (
        <MorphSelectItem key={id} value={id}>
          <span className="min-w-0 flex-1 truncate">{name}</span>
          <span className="border-border/70 bg-muted/40 text-muted-foreground inline-flex dark:border-transparent dark:bg-white/[0.07] h-5 items-center rounded-[5px] border px-1.5 text-[11px] leading-none tabular-nums">
            {COUNTS[id]}
          </span>
        </MorphSelectItem>
      ))}
    </MorphSelect>
  );
};
