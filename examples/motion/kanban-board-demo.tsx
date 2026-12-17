"use client";

import { BanknoteIcon, CalendarIcon, MapPinIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import {
  KanbanBoard,
  KanbanCard,
  KanbanColumn,
} from "@/registry/motion/kanban-board";

const columns = [
  { bar: "bg-sky-500", dot: "bg-sky-500", id: "qualified", title: "Qualified" },
  {
    bar: "bg-foreground/40",
    dot: "bg-violet-500",
    id: "proposal",
    title: "Proposal",
  },
  {
    bar: "bg-emerald-500",
    dot: "bg-emerald-500",
    id: "contract",
    title: "Contract",
  },
];

const statuses = {
  "At risk":
    "border-amber-500/15 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Committed:
    "border-emerald-500/15 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  New: "border-border/70 bg-muted/40 text-muted-foreground dark:border-transparent dark:bg-white/[0.07]",
  Working:
    "border-border/70 bg-muted/40 text-muted-foreground dark:border-transparent dark:bg-white/[0.07]",
};

interface Deal {
  id: string;
  column: string;
  company: string;
  kind: string;
  photo: string;
  city: string;
  region: string;
  close: string;
  amount: number;
  chance: number;
  status: keyof typeof statuses;
}

const deals: Deal[] = [
  {
    amount: 5800,
    chance: 45,
    city: "Portland, US",
    close: "Sep 3, 2026",
    column: "qualified",
    company: "Harbor & Pine",
    id: "harbor",
    kind: "New logo · Consulting",
    photo: "/images/people/priya.webp",
    region: "NA-West",
    status: "New",
  },
  {
    amount: 8900,
    chance: 48,
    city: "Toronto, CA",
    close: "Aug 22, 2026",
    column: "proposal",
    company: "Lumen Analytics",
    id: "lumen",
    kind: "New logo · SaaS",
    photo: "/images/people/marcus.webp",
    region: "NA-East",
    status: "Working",
  },
  {
    amount: 4400,
    chance: 28,
    city: "Denver, US",
    close: "Sep 18, 2026",
    column: "proposal",
    company: "Kestrel Pay",
    id: "kestrel",
    kind: "New logo · Fintech",
    photo: "/images/people/diego.webp",
    region: "NA-West",
    status: "At risk",
  },
  {
    amount: 6200,
    chance: 86,
    city: "London, UK",
    close: "Aug 8, 2026",
    column: "contract",
    company: "Northwind Studio",
    id: "northwind",
    kind: "Expansion · Design",
    photo: "/images/people/mira.webp",
    region: "EMEA",
    status: "Committed",
  },
];

const newDeals: Omit<Deal, "id" | "column">[] = [
  {
    amount: 3200,
    chance: 20,
    city: "Austin, US",
    close: "Oct 2, 2026",
    company: "Atlas Freight",
    kind: "New logo · Logistics",
    photo: "/images/people/tom.webp",
    region: "NA-West",
    status: "New",
  },
  {
    amount: 7400,
    chance: 35,
    city: "Madrid, ES",
    close: "Oct 14, 2026",
    company: "Orchard Health",
    kind: "Renewal · Healthcare",
    photo: "/images/people/ava.webp",
    region: "EMEA",
    status: "New",
  },
];

const money = (value: number) =>
  value >= 1000
    ? `$${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`
    : `$${value}`;

const Detail = ({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div className="text-muted-foreground flex min-w-0 items-center gap-2 text-xs [&_svg]:size-3.5 [&_svg]:shrink-0">
    {icon}
    {children}
  </div>
);

export const KanbanBoardDemo = () => {
  const [items, setItems] = useState(deals);
  const [added, setAdded] = useState(0);

  const add = (column: string) => {
    const next = newDeals[added % newDeals.length];
    setItems((current) => [
      ...current,
      { ...next, column, id: `new-${added}` },
    ]);
    setAdded((count) => count + 1);
  };

  return (
    <KanbanBoard
      aria-label="Sales pipeline"
      items={items}
      onItemsChange={setItems}
      className="max-w-3xl [--kanban-gap:0.5rem]"
    >
      {columns.map((column) => (
        <KanbanColumn
          key={column.id}
          value={column.id}
          title={column.title}
          icon={
            <span
              aria-hidden="true"
              className={cn("size-2 shrink-0 rounded-full", column.dot)}
            />
          }
          meta={money(
            items
              .filter((deal) => deal.column === column.id)
              .reduce((sum, deal) => sum + deal.amount, 0)
          )}
          actions={
            <button
              type="button"
              aria-label={`Add a deal to ${column.title}`}
              onClick={() => add(column.id)}
              className="text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] focus-visible:ring-ring/50 grid size-6 place-items-center rounded-md transition-colors outline-none focus-visible:ring-[3px]"
            >
              <PlusIcon aria-hidden="true" className="size-3.5" />
            </button>
          }
        >
          {(deal: Deal) => {
            const bar = deal.status === "At risk" ? "bg-amber-500" : column.bar;
            return (
              <KanbanCard
                label={`${deal.company}, ${money(deal.amount)}`}
                className="flex flex-col gap-3 p-3"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={deal.photo}
                    alt=""
                    draggable={false}
                    className="size-7 shrink-0 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate leading-tight font-medium">
                      {deal.company}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">
                      {deal.kind}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <div className="text-muted-foreground flex justify-between text-xs">
                    Win probability
                    <span className="text-foreground tabular-nums">
                      {deal.chance}%
                    </span>
                  </div>
                  <div className="bg-foreground/[0.08] h-1 overflow-hidden rounded-full">
                    <div
                      className={cn("h-full rounded-full", bar)}
                      style={{ width: `${deal.chance}%` }}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Detail icon={<MapPinIcon aria-hidden="true" />}>
                    <span className="truncate">{deal.city}</span>
                    <span className="border-border/70 bg-muted/40 ml-auto inline-flex h-5 shrink-0 items-center rounded-[5px] border px-1.5 text-[11px] dark:border-transparent dark:bg-white/[0.07]">
                      {deal.region}
                    </span>
                  </Detail>
                  <Detail icon={<CalendarIcon aria-hidden="true" />}>
                    {deal.close}
                  </Detail>
                  <Detail icon={<BanknoteIcon aria-hidden="true" />}>
                    <span className="text-foreground tabular-nums">
                      ${deal.amount.toLocaleString("en-US")}
                    </span>
                  </Detail>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex h-5 items-center rounded-[5px] border px-1.5 text-[11px] font-medium",
                      statuses[deal.status]
                    )}
                  >
                    {deal.status}
                  </span>
                  <span className="text-muted-foreground text-[11px]">
                    In forecast
                  </span>
                </div>
              </KanbanCard>
            );
          }}
        </KanbanColumn>
      ))}
    </KanbanBoard>
  );
};
