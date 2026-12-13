import {
  ArrowUpRightIcon,
  BoldIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  UnderlineIcon,
} from "lucide-react";

import { LINK } from "@/constants/links";
import { addQueryParams } from "@/lib/url";
import { cn } from "@/lib/utils";

const TOOLBAR = [BoldIcon, ItalicIcon, UnderlineIcon, ListIcon, LinkIcon];

const HREF = addQueryParams(LINK.EDITORCN, {
  utm_campaign: "docs-sidebar",
  utm_medium: "referral",
  utm_source: "transition-kit",
});

export const DocsEditorcnCard = ({ className }: { className?: string }) => (
  <div className={className}>
    <a
      href={HREF}
      target="_blank"
      rel="noopener"
      className="group hover:bg-muted/30 focus-visible:ring-ring/50 flex flex-col gap-3 px-4 py-5 transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset"
    >
      <div
        aria-hidden="true"
        className="bg-background flex w-fit items-center gap-0.5 rounded-md border p-0.5 shadow-xs"
      >
        {TOOLBAR.map((Icon, index) => (
          <span
            key={Icon.displayName ?? index}
            className={cn(
              "text-muted-foreground flex size-6 items-center justify-center rounded-[5px]",
              index === 0 && "bg-muted text-foreground"
            )}
          >
            <Icon className="size-3.5" />
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">Need a rich text editor?</p>
        <p className="text-muted-foreground text-[0.8rem] leading-relaxed">
          editorcn: rich text editor components for shadcn, built on Tiptap. One
          command to install.
        </p>
      </div>
      <span className="text-brand-text inline-flex items-center gap-1 text-[0.8rem] font-medium">
        Try editorcn
        <ArrowUpRightIcon
          aria-hidden="true"
          className="size-3.5 transition-transform group-hover:translate-x-px group-hover:-translate-y-px"
        />
      </span>
    </a>
  </div>
);
