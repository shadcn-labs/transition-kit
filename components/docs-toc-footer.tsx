"use client";

import { SquarePenIcon } from "lucide-react";

import { DiscordIcon, XIcon } from "@/components/icons";
import { GITHUB, LINK } from "@/constants/links";
import { DOCS_DIR } from "@/lib/docs";
import { cn } from "@/lib/utils";

const LINK_CLS =
  "text-muted-foreground hover:text-foreground hover:bg-muted/50 flex h-8 items-center gap-2 rounded-md px-2.5 text-[0.8rem] transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0";

export const DocsTocFooter = ({
  docId,
  className,
}: {
  docId: string;
  className?: string;
}) => (
  <div className={cn("flex flex-col gap-px", className)}>
    {docId && (
      <a
        href={`${LINK.GITHUB}/edit/${GITHUB.branch}/${DOCS_DIR}/${docId}`}
        target="_blank"
        rel="noopener noreferrer"
        className={LINK_CLS}
      >
        <SquarePenIcon />
        Edit this page
      </a>
    )}
    <a
      href={LINK.X_SHADCN_LABS}
      target="_blank"
      rel="noopener noreferrer"
      className={LINK_CLS}
    >
      <XIcon />
      Follow @shadcnlabs
    </a>
    <a
      href={LINK.DISCORD}
      target="_blank"
      rel="noopener noreferrer"
      className={LINK_CLS}
    >
      <DiscordIcon />
      Join community
    </a>
  </div>
);
