"use client";

import {
  CopyIcon,
  LinkIcon,
  MailIcon,
  PencilIcon,
  Share2Icon,
  TrashIcon,
} from "lucide-react";
import { useState } from "react";

import { ContextMenu } from "@/registry/motion/context-menu";

export const ContextMenuDemo = () => {
  const [last, setLast] = useState<string>();

  return (
    <div className="flex flex-col items-center gap-4 py-8">
      <ContextMenu
        label="File actions"
        tabIndex={0}
        className="text-muted-foreground flex h-40 w-72 items-center justify-center rounded-xl border border-dashed text-sm"
        items={[
          {
            icon: <PencilIcon className="size-4" />,
            label: "Rename",
            onSelect: () => setLast("Rename"),
          },
          {
            icon: <CopyIcon className="size-4" />,
            label: "Duplicate",
            onSelect: () => setLast("Duplicate"),
            shortcut: "⌘D",
          },
          {
            icon: <Share2Icon className="size-4" />,
            items: [
              {
                icon: <LinkIcon className="size-4" />,
                label: "Copy link",
                onSelect: () => setLast("Copy link"),
              },
              {
                icon: <MailIcon className="size-4" />,
                label: "Email",
                onSelect: () => setLast("Email"),
              },
            ],
            label: "Share",
          },
          {
            destructive: true,
            icon: <TrashIcon className="size-4" />,
            label: "Delete",
            onSelect: () => setLast("Delete"),
          },
        ]}
      >
        Right-click anywhere here
      </ContextMenu>
      <p className="text-muted-foreground text-xs" aria-live="polite">
        {last ? `Picked: ${last}` : "Pick an action"}
      </p>
    </div>
  );
};
