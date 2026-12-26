"use client";

import { AnimatePresence, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import { NOTICES, PAPER, WANTED } from "@/registry/templates/front-page/data";
import { FOCUS, GUTTER, Header } from "@/registry/templates/front-page/layout";
import {
  HEADLINE,
  NAMEPLATE,
  Rules,
} from "@/registry/templates/front-page/type";

const LIMIT = 180;
const FIELD =
  "border-foreground w-full border-b bg-transparent py-2 text-2xl leading-tight placeholder:text-muted-foreground";

/** Your ad, set among the other notices as you write it. */
const Page = ({
  sent,
  text,
  title,
  who,
}: {
  sent: boolean;
  text: string;
  title: string;
  who: string;
}) => {
  const notices = NOTICES.map((notice) => (
    <div
      key={notice.title}
      className="border-foreground mb-4 break-inside-avoid border-b pb-4"
    >
      <h3 className={cn(HEADLINE, "text-xl")}>{notice.title}</h3>
      <p className="pt-1 leading-tight">{notice.text}</p>
    </div>
  ));

  return (
    <div className="relative rotate-[0.6deg] bg-[#efece2] [background-image:var(--grain)] p-5 shadow-[0_24px_50px_-18px_rgb(28_26_28/0.55)] md:p-7">
      <div className="border-foreground mb-5 flex items-baseline justify-between gap-4 border-b-4 border-double pb-2">
        <span className={cn(NAMEPLATE, "text-3xl")}>{PAPER.name}</span>
        <span>{PAPER.edition}</span>
      </div>
      <div className="gap-6 sm:columns-2">
        {notices.slice(0, 2)}
        <motion.div
          layout
          transition={{ bounce: 0, duration: 0.35, type: "spring" }}
          className="border-foreground relative mb-5 break-inside-avoid border-[5px] border-double bg-[#f6f3ea] p-4 text-center"
        >
          <motion.div layout="position">
            <p className={cn(HEADLINE, "text-5xl")}>Wanted</p>
            <p className={cn(HEADLINE, "pt-3 text-3xl")}>{title}</p>
            <p className="min-h-[2lh] pt-2 text-xl leading-tight text-pretty [overflow-wrap:anywhere]">
              {text || "Your words go here."}
            </p>
            <p className="pt-3 leading-tight [overflow-wrap:anywhere] italic">
              {who || "Name and address withheld"}
            </p>
          </motion.div>
          <AnimatePresence>
            {sent && (
              <motion.span
                initial={{ opacity: 0, rotate: 0, scale: 2.2 }}
                animate={{ opacity: 0.9, rotate: -12, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ bounce: 0.3, duration: 0.4, type: "spring" }}
                className={cn(
                  HEADLINE,
                  "pointer-events-none absolute right-2 bottom-2 border-4 border-double border-[var(--spot)] px-3 py-1 text-2xl text-[var(--spot)]"
                )}
              >
                To print
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
        {notices.slice(2)}
      </div>
    </div>
  );
};

export const PaperContact = () => {
  const id = React.useId();
  const [wanted, setWanted] = React.useState<(typeof WANTED)[number]>(
    WANTED[0]
  );
  const [text, setText] = React.useState(WANTED[0].text);
  const [who, setWho] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const words = text.trim().split(/\s+/u).filter(Boolean).length;
  const mail = `mailto:${PAPER.email}?subject=${encodeURIComponent(`Wanted: ${wanted.label.toLowerCase()}`)}&body=${encodeURIComponent(who ? `${text}\n\n${who}` : text)}`;

  return (
    <>
      <Header current="contact" />
      <main className={cn("pb-16 md:pb-24", GUTTER)}>
        <h1
          className={cn(
            HEADLINE,
            "pt-5 pb-5 text-center text-[clamp(2.75rem,8vw,8.5rem)]"
          )}
        >
          Small ads, big plans
        </h1>
        <Rules flip />
        <div className="grid gap-x-10 gap-y-14 pt-8 lg:grid-cols-[1fr_1.35fr]">
          <div className="flex flex-col gap-8">
            <p className="text-3xl leading-[1.05] text-balance md:text-5xl">
              Write a small ad for what you need. {PAPER.designer} reads every
              one.
            </p>
            <fieldset>
              <legend className="pb-3 text-xl">Wanted</legend>
              <div className="flex flex-wrap gap-2">
                {WANTED.map((item) => (
                  <label
                    key={item.label}
                    className="border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-ring/60 cursor-pointer border px-3.5 pt-2 pb-1.5 text-xl transition-colors has-focus-visible:ring-[3px]"
                  >
                    <input
                      type="radio"
                      name={`${id}-wanted`}
                      checked={wanted === item}
                      onChange={() => {
                        if (
                          !text ||
                          WANTED.some((other) => other.text === text)
                        ) {
                          setText(item.text);
                        }
                        setWanted(item);
                        setSent(false);
                      }}
                      className="sr-only"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor={`${id}-text`} className="text-xl">
                Your ad
              </label>
              <textarea
                id={`${id}-text`}
                rows={3}
                maxLength={LIMIT}
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  setSent(false);
                }}
                className={cn(FIELD, "resize-none", FOCUS)}
              />
              <p className="text-muted-foreground pt-2">
                {words} {words === 1 ? "word" : "words"}, no charge
              </p>
            </div>
            <div>
              <label htmlFor={`${id}-who`} className="text-xl">
                Signed
              </label>
              <input
                id={`${id}-who`}
                autoComplete="name"
                maxLength={60}
                value={who}
                onChange={(event) => {
                  setWho(event.target.value);
                  setSent(false);
                }}
                placeholder="Your name and company"
                className={cn(FIELD, FOCUS)}
              />
            </div>
            <a
              href={mail}
              onClick={() => setSent(true)}
              className={cn(
                "bg-foreground text-background w-fit px-6 pt-3 pb-2.5 text-2xl transition-colors hover:bg-[var(--spot)]",
                FOCUS
              )}
            >
              Send it to print
            </a>
          </div>
          <Page sent={sent} text={text} title={wanted.label} who={who} />
        </div>
        <address className="border-foreground mt-16 flex flex-wrap justify-between gap-x-10 gap-y-2 border-t pt-4 text-xl not-italic">
          <a
            href={`mailto:${PAPER.email}`}
            className={cn("underline-offset-4 hover:underline", FOCUS)}
          >
            {PAPER.email}
          </a>
          <span>{PAPER.phone}</span>
          <span>{PAPER.city}</span>
        </address>
      </main>
    </>
  );
};
