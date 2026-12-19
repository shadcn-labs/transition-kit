"use client";

import {
  DownloadIcon,
  ExternalLinkIcon,
  ImageIcon,
  LinkIcon,
  PaperclipIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  AttachmentAction,
  AttachmentAdd,
  AttachmentAudio,
  AttachmentChip,
  AttachmentChips,
  AttachmentDropzone,
  AttachmentGallery,
  AttachmentImage,
  AttachmentItem,
  AttachmentList,
  formatBytes,
} from "@/registry/motion/attachments";

type Row =
  | {
      id: string;
      kind: "file" | "image";
      name: string;
      size: number;
      progress?: number;
    }
  | { id: string; kind: "link"; name: string; href: string }
  | { id: string; kind: "audio"; duration: number };

interface Photo {
  id: string;
  src: string;
  alt: string;
  size: number;
  progress?: number;
}

const MB = 1024 * 1024;

const initialRows: Row[] = [
  {
    id: "guidelines",
    kind: "file",
    name: "brand-guidelines-2027.pdf",
    size: 32.4 * MB,
  },
  {
    id: "budget",
    kind: "file",
    name: "q4-budget-final.xlsx",
    progress: 0,
    size: 2.1 * MB,
  },
  {
    href: "https://example.com",
    id: "press",
    kind: "link",
    name: "lumen.studio/press-kit",
  },
  {
    id: "harbour",
    kind: "image",
    name: "harbour-at-dawn.jpeg",
    size: 198 * 1024,
  },
  { duration: 48, id: "voice", kind: "audio" },
];

const initialPhotos: Photo[] = [
  {
    alt: "Coast at sunset",
    id: "sunset",
    size: 103 * MB,
    src: "/images/motion/coast-sunset.webp",
  },
  {
    alt: "Beach huts",
    id: "huts",
    size: 58 * MB,
    src: "/images/motion/coast-huts.webp",
  },
  {
    alt: "Coast from above",
    id: "aerial",
    size: 82 * MB,
    src: "/images/motion/coast-aerial.webp",
  },
];

const initialPeople = [
  { avatar: "/images/people/ava.webp", handle: "Ava" },
  { avatar: "/images/people/marcus.webp", handle: "Marcus" },
  { avatar: "/images/people/mira.webp", handle: "Mira" },
  { avatar: "/images/people/diego.webp", handle: "Diego" },
];

const useUploads = () => {
  const timers = useRef(new Set<ReturnType<typeof setInterval>>());
  useEffect(() => {
    const running = timers.current;
    return () => {
      for (const timer of running) {
        clearInterval(timer);
      }
    };
  }, []);
  return useCallback((onProgress: (progress: number) => void) => {
    let progress = 0;
    const timer = setInterval(() => {
      progress = Math.min(100, progress + 6 + Math.random() * 16);
      onProgress(progress);
      if (progress >= 100) {
        clearInterval(timer);
        timers.current.delete(timer);
      }
    }, 220);
    timers.current.add(timer);
  }, []);
};

export const AttachmentsDemo = () => {
  const [rows, setRows] = useState(initialRows);
  const [photos, setPhotos] = useState(initialPhotos);
  const [people, setPeople] = useState(initialPeople);
  const upload = useUploads();

  useEffect(() => {
    const timer = setTimeout(
      () =>
        upload((progress) =>
          setRows((current) =>
            current.map((row) =>
              row.id === "budget" ? { ...row, progress } : row
            )
          )
        ),
      900
    );
    return () => clearTimeout(timer);
  }, [upload]);

  const addFiles = (files: File[]) => {
    for (const file of files) {
      const id = crypto.randomUUID();
      const kind = file.type.startsWith("image/") ? "image" : "file";
      setRows((current) => [
        ...current,
        { id, kind, name: file.name, progress: 0, size: file.size },
      ]);
      upload((progress) =>
        setRows((current) =>
          current.map((row) => (row.id === id ? { ...row, progress } : row))
        )
      );
    }
  };

  const addPhotos = (files: File[]) => {
    for (const file of files) {
      const id = crypto.randomUUID();
      setPhotos((current) => [
        ...current,
        {
          alt: file.name,
          id,
          progress: 0,
          size: file.size,
          src: URL.createObjectURL(file),
        },
      ]);
      upload((progress) =>
        setPhotos((current) =>
          current.map((photo) =>
            photo.id === id ? { ...photo, progress } : photo
          )
        )
      );
    }
  };

  const removePhoto = (photo: Photo) => {
    setPhotos((current) => current.filter((item) => item.id !== photo.id));
    if (photo.src.startsWith("blob:")) {
      setTimeout(() => URL.revokeObjectURL(photo.src), 1000);
    }
  };

  const removeRow = (id: string) =>
    setRows((current) => current.filter((row) => row.id !== id));

  const totalSize = rows.reduce(
    (sum, row) => sum + ("size" in row ? row.size : 0),
    0
  );

  return (
    <div className="flex w-full max-w-[28rem] flex-col gap-4 py-4">
      <AttachmentDropzone maxSize={500 * MB} onFiles={addFiles} />
      <AttachmentList label="Attachments" summary={formatBytes(totalSize)}>
        {rows.map((row) => {
          if (row.kind === "audio") {
            return (
              <AttachmentAudio
                key={row.id}
                duration={row.duration}
                onRemove={() => removeRow(row.id)}
              />
            );
          }
          if (row.kind === "link") {
            return (
              <AttachmentItem
                key={row.id}
                icon={<LinkIcon />}
                name={row.name}
                meta="Web"
                action={
                  <AttachmentAction
                    href={row.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${row.name}`}
                  >
                    <ExternalLinkIcon />
                  </AttachmentAction>
                }
                onRemove={() => removeRow(row.id)}
              />
            );
          }
          return (
            <AttachmentItem
              key={row.id}
              icon={row.kind === "image" ? <ImageIcon /> : <PaperclipIcon />}
              name={row.name}
              meta={formatBytes(row.size)}
              progress={row.progress}
              action={
                <AttachmentAction aria-label={`Download ${row.name}`}>
                  <DownloadIcon />
                </AttachmentAction>
              }
              onRemove={() => removeRow(row.id)}
            />
          );
        })}
      </AttachmentList>
      <div className="flex flex-col gap-2 px-1">
        <p className="text-muted-foreground text-xs font-medium">Photos</p>
        <AttachmentGallery aria-label="Photos">
          {photos.map((photo) => (
            <AttachmentImage
              key={photo.id}
              src={photo.src}
              alt={photo.alt}
              size={photo.size}
              progress={photo.progress}
              onRemove={() => removePhoto(photo)}
            />
          ))}
          <AttachmentAdd key="add" onFiles={addPhotos} />
        </AttachmentGallery>
      </div>
      <div className="flex flex-col gap-2 px-1">
        <p className="text-muted-foreground text-xs font-medium">Shared with</p>
        <AttachmentChips aria-label="Shared with">
          {people.map((person) => (
            <AttachmentChip
              key={person.handle}
              label={person.handle}
              avatar={person.avatar}
              onRemove={() =>
                setPeople((current) =>
                  current.filter((item) => item.handle !== person.handle)
                )
              }
            />
          ))}
        </AttachmentChips>
      </div>
    </div>
  );
};
