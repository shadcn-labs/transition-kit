"use client";

import {
  CameraIcon,
  FileTextIcon,
  ImageIcon,
  LinkIcon,
  MicIcon,
} from "lucide-react";
import { useState } from "react";

import { BloomMenu } from "@/registry/motion/bloom-menu";

export const BloomMenuDemo = () => {
  const [last, setLast] = useState<string>();
  const item = (label: string, icon: React.ReactNode) => ({
    icon,
    label,
    onSelect: () => setLast(label),
  });

  return (
    <div className="flex flex-col items-center gap-5 pt-24">
      <BloomMenu
        label="Add attachment"
        items={[
          item("Photo", <ImageIcon />),
          item("Camera", <CameraIcon />),
          item("Document", <FileTextIcon />),
          item("Link", <LinkIcon />),
          item("Voice note", <MicIcon />),
        ]}
      />
      <p
        className="text-muted-foreground flex h-5 items-center gap-1.5 text-xs"
        aria-live="polite"
      >
        {last ? (
          <>
            Attached
            <span className="border-border bg-background text-foreground inline-flex h-5 items-center rounded-md border px-1.5 font-medium">
              {last}
            </span>
          </>
        ) : (
          "Open the menu to attach something"
        )}
      </p>
    </div>
  );
};
