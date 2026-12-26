"use client";

import { PlusIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { NOTES } from "@/registry/templates/linework/data";
import {
  CELL,
  FOCUS,
  Footer,
  Header,
  Row,
  Title,
} from "@/registry/templates/linework/layout";

/** Short notes that open in place. */
export const LineNotes = () => {
  const [open, setOpen] = React.useState<number | null>(0);
  const id = React.useId();

  return (
    <>
      <Header current="notes" />
      <main>
        <Title as="h1" title="Notes">
          Things I keep telling people, written down once.
        </Title>
        {NOTES.map((note, index) => {
          const active = open === index;
          return (
            <Row key={note.title}>
              <h2>
                <button
                  type="button"
                  aria-expanded={active}
                  aria-controls={`${id}-${index}`}
                  onClick={() => setOpen(active ? null : index)}
                  className={cn(
                    CELL,
                    "group hover:bg-muted/50 grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-6 py-6 text-left transition-colors md:grid-cols-[minmax(0,1fr)_minmax(0,4fr)_auto]",
                    FOCUS
                  )}
                >
                  <span className="text-muted-foreground max-md:col-span-2">
                    {note.date}
                  </span>
                  <span className="text-lg font-medium text-balance">
                    {note.title}
                  </span>
                  <PlusIcon
                    aria-hidden
                    strokeWidth={1.5}
                    className={cn(
                      "text-muted-foreground size-5 transition-[rotate] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
                      active && "rotate-45"
                    )}
                  />
                </button>
              </h2>
              <div
                id={`${id}-${index}`}
                inert={!active}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
                  active
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <div
                    className={cn(
                      CELL,
                      "text-muted-foreground grid gap-5 pb-9 leading-relaxed text-pretty md:grid-cols-[minmax(0,1fr)_minmax(0,4fr)_1.25rem] md:gap-x-6"
                    )}
                  >
                    {note.body.map((paragraph) => (
                      <p key={paragraph} className="max-w-2xl md:col-start-2">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </Row>
          );
        })}
      </main>
      <Footer />
    </>
  );
};
