"use client";

import { AlarmClockIcon, CheckIcon } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import {
  KanbanBoard,
  KanbanCard,
  KanbanColumn,
} from "@/registry/motion/kanban-board";

const columns = [
  { dot: "bg-sky-500", id: "open", title: "Open" },
  { dot: "bg-amber-500", id: "pending", title: "Pending" },
  { dot: "bg-emerald-500", id: "solved", title: "Solved" },
];

const people = {
  ava: { name: "Ava Brooks", photo: "/images/people/ava.webp" },
  diego: { name: "Diego Ruiz", photo: "/images/people/diego.webp" },
  marcus: { name: "Marcus Lee", photo: "/images/people/marcus.webp" },
  mira: { name: "Mira Kovac", photo: "/images/people/mira.webp" },
  priya: { name: "Priya Shah", photo: "/images/people/priya.webp" },
  tom: { name: "Tom Fischer", photo: "/images/people/tom.webp" },
};

type Person = keyof typeof people;

const priorities = {
  High: "border-amber-500/15 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  Urgent: "border-rose-500/15 bg-rose-500/10 text-rose-800 dark:text-rose-300",
};

interface Ticket {
  id: string;
  column: string;
  number: number;
  title: string;
  requester: Person;
  assignee: Person;
  tags: string[];
  priority?: keyof typeof priorities;
  sla?: { label: string; overdue?: boolean };
}

const tickets: Ticket[] = [
  {
    assignee: "ava",
    column: "open",
    id: "t-2318",
    number: 2318,
    priority: "Urgent",
    requester: "priya",
    sla: { label: "25m" },
    tags: ["payments", "outage"],
    title: "Checkout fails with Apple Pay",
  },
  {
    assignee: "ava",
    column: "open",
    id: "t-2315",
    number: 2315,
    requester: "diego",
    sla: { label: "+15m", overdue: true },
    tags: ["shipping", "address"],
    title: "Order went to my old address",
  },
  {
    assignee: "diego",
    column: "pending",
    id: "t-2309",
    number: 2309,
    priority: "High",
    requester: "mira",
    tags: ["billing", "refund"],
    title: "Refund for a duplicate order",
  },
  {
    assignee: "tom",
    column: "solved",
    id: "t-2304",
    number: 2304,
    priority: "High",
    requester: "ava",
    tags: ["promo", "checkout"],
    title: "Gift card code won't apply",
  },
];

const chip =
  "inline-flex h-5 shrink-0 items-center gap-1 rounded-md border px-1.5 text-xs font-medium";

const Avatar = ({
  person,
  className,
}: {
  person: Person;
  className?: string;
}) => (
  <img
    src={people[person].photo}
    alt=""
    draggable={false}
    className={cn("size-5 shrink-0 rounded-full object-cover", className)}
  />
);

export const KanbanBoardDemo = () => {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <KanbanBoard
      aria-label="Support tickets"
      defaultItems={tickets}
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
        >
          {(ticket: Ticket) => {
            const checked = selected.includes(ticket.id);
            const open = ticket.column === "open";
            return (
              <KanbanCard
                label={`#${ticket.number} ${ticket.title}`}
                className="flex flex-col gap-2 p-2.5"
              >
                <div className="flex items-center gap-1.5">
                  <span className="relative grid size-4 shrink-0 place-items-center">
                    <input
                      type="checkbox"
                      checked={checked}
                      aria-label={`Select ticket ${ticket.number}`}
                      onChange={() =>
                        setSelected((current) =>
                          checked
                            ? current.filter((id) => id !== ticket.id)
                            : [...current, ticket.id]
                        )
                      }
                      className="border-input bg-background checked:border-primary checked:bg-primary focus-visible:ring-ring/50 peer size-4 cursor-pointer appearance-none rounded-[5px] border shadow-xs outline-none focus-visible:ring-[3px]"
                    />
                    <CheckIcon
                      aria-hidden="true"
                      className="text-primary-foreground pointer-events-none absolute size-3 opacity-0 peer-checked:opacity-100"
                    />
                  </span>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    #{ticket.number}
                  </span>
                  {ticket.priority && (
                    <span className={cn(chip, priorities[ticket.priority])}>
                      {ticket.priority}
                    </span>
                  )}
                  {open && ticket.sla && (
                    <span
                      className={cn(
                        chip,
                        "ml-auto tabular-nums",
                        ticket.sla.overdue
                          ? "border-rose-500/15 bg-rose-500/10 text-rose-800 dark:text-rose-300"
                          : "border-border bg-background text-foreground dark:bg-white/[0.04]"
                      )}
                    >
                      <AlarmClockIcon className="size-3" aria-hidden="true" />
                      {ticket.sla.label}
                    </span>
                  )}
                </div>
                <p className="leading-snug font-medium">{ticket.title}</p>
                <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
                  <Avatar person={ticket.requester} />
                  <span className="truncate">
                    {people[ticket.requester].name}
                    {open && " · Replied"}
                  </span>
                </div>
                <div className="flex items-end gap-1.5">
                  <span className="flex min-w-0 flex-wrap gap-1.5">
                    {ticket.tags.map((tag) => (
                      <span
                        key={tag}
                        className="border-border/80 text-muted-foreground inline-flex h-6 items-center rounded-md border px-1.5 text-xs"
                      >
                        #{tag}
                      </span>
                    ))}
                  </span>
                  <Avatar person={ticket.assignee} className="ml-auto" />
                </div>
              </KanbanCard>
            );
          }}
        </KanbanColumn>
      ))}
    </KanbanBoard>
  );
};
