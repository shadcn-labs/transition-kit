import { cn } from "@/lib/utils";

/** Newspaper body text: narrow, justified columns. */
export const TEXT =
  "text-justify text-[1.0625rem] leading-[1.34] hyphens-auto [&>p+p]:indent-4";
export const NAMEPLATE = "font-[UnifrakturMaguntia,serif] leading-none";
/** Set the size where it's used. */
export const HEADLINE =
  "font-bold tracking-[-0.022em] text-balance leading-[1.02]!";
export const KICKER =
  "text-base leading-tight font-semibold text-[var(--spot)]";

/** One thick line and one thin one, as above and below a nameplate. */
export const Rules = ({
  className,
  flip = false,
}: {
  className?: string;
  /** Thin line first. */
  flip?: boolean;
}) => (
  <div
    aria-hidden
    className={cn(
      "border-foreground h-[7px]",
      flip ? "border-t border-b-4" : "border-t-4 border-b",
      className
    )}
  />
);

/** Paragraphs of a story, opening with a letter three lines tall. */
export const Copy = ({
  className,
  opening = false,
  text,
}: {
  /** Pass `columns-*` to set it in columns. */
  className?: string;
  opening?: boolean;
  text: string[];
}) => (
  <div
    className={cn(
      TEXT,
      "[column-gap:1.25rem] [column-rule:1px_solid_var(--border)]",
      opening &&
        "first-letter:float-left first-letter:pt-[0.06em] first-letter:pr-[0.09em] first-letter:text-[3.85em] first-letter:leading-[0.74] first-letter:font-bold",
      className
    )}
  >
    {text.map((paragraph) => (
      <p key={paragraph}>{paragraph}</p>
    ))}
  </div>
);
