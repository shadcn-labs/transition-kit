"use client";

import {
  ArrowUpFromLineIcon,
  CheckIcon,
  ImageIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import type { HTMLMotionProps } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.18, duration: 0.45, type: "spring" } as const;
const COLLAPSE = { bounce: 0, duration: 0.32, type: "spring" } as const;
const POP = { bounce: 0.45, duration: 0.5, type: "spring" } as const;

const Roll = ({ value }: { value: React.ReactNode }) => (
  <span className="relative inline-grid overflow-hidden tabular-nums">
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={String(value)}
        initial={{ filter: "blur(2px)", opacity: 0, y: 8 }}
        animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
        exit={{ filter: "blur(2px)", opacity: 0, y: -8 }}
        transition={SPRING}
        className="col-start-1 row-start-1 place-self-center"
      >
        {value}
      </motion.span>
    </AnimatePresence>
  </span>
);

const formatBytes = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 100 ? Math.round(value) : Number(value.toFixed(1))} ${units[unit]}`;
};

const formatTime = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

const pickFiles = (
  input: HTMLInputElement | null,
  onFiles?: (files: File[]) => void
) => {
  const files = [...(input?.files ?? [])];
  if (input) {
    input.value = "";
  }
  if (files.length > 0) {
    onFiles?.(files);
  }
};

type AttachmentDropzoneProps = Omit<
  React.ComponentProps<"div">,
  "title" | "onDrop"
> & {
  onFiles?: (files: File[]) => void;
  onReject?: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  /** Largest accepted file, in bytes. */
  maxSize?: number;
  title?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
};

const AttachmentDropzone = ({
  onFiles,
  onReject,
  accept,
  multiple = true,
  maxSize,
  title = "Drop files here or",
  description,
  disabled = false,
  className,
  ...props
}: AttachmentDropzoneProps) => {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const depth = React.useRef(0);
  const [over, setOver] = React.useState(false);
  const [rejected, setRejected] = React.useState(false);
  const reduceMotion = useReducedMotion();

  React.useEffect(() => {
    if (!rejected) {
      return;
    }
    const timer = setTimeout(() => setRejected(false), 2400);
    return () => clearTimeout(timer);
  }, [rejected]);
  const hint =
    description ??
    (maxSize === undefined ? undefined : `Up to ${formatBytes(maxSize)} each`);

  const accepts = (file: File) => {
    if (!accept) {
      return true;
    }
    return accept.split(",").some((rule) => {
      const pattern = rule.trim().toLowerCase();
      if (pattern.startsWith(".")) {
        return file.name.toLowerCase().endsWith(pattern);
      }
      if (pattern.endsWith("/*")) {
        return file.type.startsWith(pattern.slice(0, -1));
      }
      return file.type === pattern;
    });
  };

  const receive = (incoming: File[]) => {
    const files = multiple ? incoming : incoming.slice(0, 1);
    const ok = files.filter(
      (file) => accepts(file) && (maxSize === undefined || file.size <= maxSize)
    );
    const bad = files.filter((file) => !ok.includes(file));
    if (ok.length > 0) {
      onFiles?.(ok);
    }
    if (bad.length > 0) {
      setRejected(true);
      if (triggerRef.current && !reduceMotion) {
        animate(
          triggerRef.current,
          { x: [0, -7, 6, -4, 3, 0] },
          { duration: 0.4 }
        );
      }
      onReject?.(bad);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-slot="attachment-dropzone"
        data-dragging={over || undefined}
        className={cn(
          "bg-muted/60 ring-border/60 rounded-[20px] p-1 ring-1 dark:bg-white/[0.03]",
          className
        )}
        onDragEnter={(event) => {
          if (disabled || !event.dataTransfer.types.includes("Files")) {
            return;
          }
          event.preventDefault();
          depth.current += 1;
          setOver(true);
        }}
        onDragOver={(event) => {
          if (!disabled && event.dataTransfer.types.includes("Files")) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
          }
        }}
        onDragLeave={() => {
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) {
            setOver(false);
          }
        }}
        onDrop={(event) => {
          if (disabled) {
            return;
          }
          event.preventDefault();
          depth.current = 0;
          setOver(false);
          receive([...event.dataTransfer.files]);
        }}
        {...props}
      >
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          data-slot="attachment-dropzone-trigger"
          onClick={() => inputRef.current?.click()}
          className="bg-card ring-border/60 focus-visible:ring-ring/50 group relative flex h-44 w-full flex-col items-center justify-center gap-3 rounded-[16px] px-6 text-center shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 outline-none transition-colors focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 dark:bg-neutral-950"
        >
          <motion.span
            aria-hidden="true"
            animate={over ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-muted/50 absolute inset-0 rounded-[16px] dark:bg-white/[0.03]"
          />
          <svg
            aria-hidden="true"
            className="text-foreground/30 pointer-events-none absolute inset-[6px] size-[calc(100%-12px)] overflow-visible"
          >
            <motion.rect
              width="100%"
              height="100%"
              rx="11"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeDasharray="5 5"
              initial={false}
              animate={
                over
                  ? { opacity: 1, strokeDashoffset: [0, -20] }
                  : { opacity: 0, strokeDashoffset: 0 }
              }
              transition={
                over
                  ? {
                      opacity: { duration: 0.2 },
                      strokeDashoffset: {
                        duration: 0.8,
                        ease: "linear",
                        repeat: Number.POSITIVE_INFINITY,
                      },
                    }
                  : { duration: 0.2 }
              }
            />
          </svg>
          <motion.span
            aria-hidden="true"
            animate={
              over
                ? { rotate: -6, scale: 1.08, y: -4 }
                : { rotate: 0, scale: 1, y: 0 }
            }
            transition={SPRING}
            className="bg-muted border-background text-foreground relative grid size-10 place-items-center rounded-[11px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.14)] group-hover:-translate-y-0.5 transition-transform dark:shadow-none"
          >
            <ArrowUpFromLineIcon className="size-4" />
          </motion.span>
          <span className="relative flex flex-col items-center gap-1">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={over ? "drop" : "idle"}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="text-sm font-medium"
              >
                {over ? (
                  "Release to upload"
                ) : (
                  <>
                    {title}{" "}
                    <span className="decoration-foreground/30 group-hover:decoration-foreground underline underline-offset-4 transition-colors">
                      browse
                    </span>
                  </>
                )}
              </motion.span>
            </AnimatePresence>
            {hint && (
              <span
                className={cn(
                  "text-muted-foreground text-xs transition-colors",
                  rejected && "text-destructive"
                )}
              >
                {hint}
              </span>
            )}
          </span>
        </button>
        <input
          ref={inputRef}
          type="file"
          tabIndex={-1}
          hidden
          accept={accept}
          multiple={multiple}
          onChange={(event) => pickFiles(event.currentTarget, receive)}
        />
      </div>
    </MotionConfig>
  );
};

type AttachmentListProps = React.ComponentProps<"div"> & {
  label?: React.ReactNode;
  /** Shown at the end of the header, e.g. the total size. */
  summary?: React.ReactNode;
};

const AttachmentList = ({
  label = "Attachments",
  summary,
  className,
  children,
  ...props
}: AttachmentListProps) => {
  const labelId = React.useId();
  const count = React.Children.toArray(children).length;
  return (
    <MotionConfig reducedMotion="user">
      <div
        data-slot="attachment-list"
        className={cn(
          "bg-muted/60 ring-border/60 rounded-[20px] p-1 ring-1 dark:bg-white/[0.03]",
          className
        )}
        {...props}
      >
        <div className="flex h-9 items-center gap-2 px-3">
          <p id={labelId} className="text-sm font-medium">
            {label}
          </p>
          <span className="border-border/60 bg-background text-muted-foreground grid h-5 min-w-5 overflow-hidden rounded-md border px-1 text-xs tabular-nums dark:bg-white/[0.06]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={count}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={SPRING}
                className="col-start-1 row-start-1 place-self-center"
              >
                {count}
              </motion.span>
            </AnimatePresence>
          </span>
          {summary && (
            <span className="text-muted-foreground ml-auto text-xs tabular-nums">
              <Roll value={summary} />
            </span>
          )}
        </div>
        <div
          role="list"
          aria-labelledby={labelId}
          className="bg-card ring-border/60 overflow-hidden rounded-[16px] shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 dark:bg-neutral-950"
        >
          <AnimatePresence initial={false}>{children}</AnimatePresence>
          {count === 0 && (
            <p className="text-muted-foreground px-4 py-6 text-center text-sm">
              Nothing attached yet
            </p>
          )}
        </div>
      </div>
    </MotionConfig>
  );
};

const RemoveButton = ({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) => {
  const [armed, setArmed] = React.useState(false);

  React.useEffect(() => {
    if (!armed) {
      return;
    }
    const timer = setTimeout(() => setArmed(false), 2500);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <motion.button
      layout
      type="button"
      aria-label={armed ? `Confirm: ${label}` : label}
      data-slot="attachment-remove"
      data-armed={armed || undefined}
      onClick={() => (armed ? onRemove() : setArmed(true))}
      onBlur={() => setArmed(false)}
      whileTap={{ scale: 0.92 }}
      transition={SPRING}
      style={{ borderRadius: 6 }}
      className="text-muted-foreground hover:bg-muted hover:text-destructive focus-visible:ring-ring/50 data-armed:bg-destructive/10 data-armed:text-destructive flex h-7 min-w-7 shrink-0 items-center justify-center gap-1 overflow-hidden px-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-[3px] dark:hover:bg-white/[0.06]"
    >
      <motion.span
        layout="position"
        animate={armed ? { rotate: [0, -14, 12, -8, 0] } : { rotate: 0 }}
        transition={{ duration: 0.45 }}
        className="flex"
      >
        <Trash2Icon className="size-3.5" />
      </motion.span>
      <AnimatePresence initial={false} mode="popLayout">
        {armed && (
          <motion.span
            key="confirm"
            initial={{ filter: "blur(2px)", opacity: 0, x: -4 }}
            animate={{ filter: "blur(0px)", opacity: 1, x: 0 }}
            exit={{ filter: "blur(2px)", opacity: 0, x: -4 }}
            transition={{ duration: 0.15 }}
          >
            Remove
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

const AttachmentRow = ({
  onRemove,
  removeLabel,
  className,
  children,
  ...props
}: Omit<HTMLMotionProps<"div">, "children"> & {
  onRemove?: () => void;
  removeLabel: string;
  children: React.ReactNode;
}) => (
  <motion.div
    role="listitem"
    initial={{ height: 0, opacity: 0 }}
    animate={{ height: "auto", opacity: 1 }}
    exit={{ height: 0, opacity: 0 }}
    transition={COLLAPSE}
    className="border-border/60 overflow-hidden [&+&]:border-t"
    {...props}
  >
    <motion.div
      initial={{ filter: "blur(4px)", scale: 0.98, x: -12 }}
      animate={{ filter: "blur(0px)", scale: 1, x: 0 }}
      exit={{ filter: "blur(4px)", scale: 0.98, x: 24 }}
      transition={SPRING}
      data-slot="attachment-item"
      className={cn(
        "group/row hover:bg-muted/40 relative flex min-h-14 items-center gap-3 py-2.5 pr-2 pl-2.5 transition-colors dark:hover:bg-white/[0.02]",
        className
      )}
    >
      {children}
      {onRemove && <RemoveButton label={removeLabel} onRemove={onRemove} />}
    </motion.div>
  </motion.div>
);

const IconTile = ({
  children,
  done,
}: {
  children: React.ReactNode;
  done?: boolean;
}) => (
  <motion.span
    animate={done ? { scale: [1, 1.12, 1] } : { scale: 1 }}
    transition={{ duration: 0.4 }}
    className={cn(
      "border-background relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[10px] border-2 shadow-[0_1px_3px_rgb(0_0_0/0.12)] transition-[background-color,color,rotate] duration-300 group-hover/row:-rotate-6 dark:shadow-none [&_svg:not([class*='size-'])]:size-4",
      done ? "bg-emerald-500 text-white" : "bg-muted text-foreground/80"
    )}
  >
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={done ? "done" : "icon"}
        initial={{ opacity: 0, rotate: -60, scale: 0.4 }}
        animate={{ opacity: 1, rotate: 0, scale: 1 }}
        exit={{ opacity: 0, rotate: 60, scale: 0.4 }}
        transition={POP}
        className="col-start-1 row-start-1 flex"
      >
        {done ? <CheckIcon strokeWidth={3} /> : children}
      </motion.span>
    </AnimatePresence>
  </motion.span>
);

type AttachmentItemProps = Omit<HTMLMotionProps<"div">, "children"> & {
  name: string;
  icon?: React.ReactNode;
  meta?: React.ReactNode;
  action?: React.ReactNode;
  /** Upload progress from 0 to 100. Leave it out once the file is in place. */
  progress?: number;
  onRemove?: () => void;
};

const AttachmentItem = ({
  name,
  icon,
  meta,
  action,
  progress,
  onRemove,
  ...props
}: AttachmentItemProps) => {
  const uploading = progress !== undefined && progress < 100;
  const [done, setDone] = React.useState(false);
  const wasUploading = React.useRef(uploading);

  React.useEffect(() => {
    if (wasUploading.current && !uploading) {
      setDone(true);
      const timer = setTimeout(() => setDone(false), 1400);
      wasUploading.current = false;
      return () => clearTimeout(timer);
    }
    wasUploading.current = uploading;
  }, [uploading]);

  return (
    <AttachmentRow
      onRemove={onRemove}
      removeLabel={`Remove ${name}`}
      {...props}
    >
      {icon && <IconTile done={done}>{icon}</IconTile>}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-sm font-medium">{name}</span>
        {uploading ? (
          <span className="flex items-center gap-2">
            <span
              role="progressbar"
              aria-label={`Uploading ${name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              className="bg-muted h-1 flex-1 overflow-hidden rounded-full dark:bg-white/10"
            >
              <motion.span
                className="bg-foreground block h-full w-full origin-left rounded-full"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: progress / 100 }}
                transition={COLLAPSE}
              />
            </span>
            <span className="text-muted-foreground w-8 text-right text-xs tabular-nums">
              {Math.round(progress)}%
            </span>
          </span>
        ) : (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-muted-foreground truncate text-xs tabular-nums"
          >
            {meta}
          </motion.span>
        )}
      </span>
      <AnimatePresence initial={false}>
        {!uploading && action && (
          <motion.span
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={SPRING}
            className="flex"
          >
            {action}
          </motion.span>
        )}
      </AnimatePresence>
    </AttachmentRow>
  );
};

type AttachmentActionProps = React.ComponentProps<"a"> &
  React.ComponentProps<"button"> & { href?: string };

const actionClass =
  "text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 -mr-1 grid size-7 place-items-center rounded-md outline-none transition-colors focus-visible:ring-[3px] dark:hover:bg-white/[0.06] [&_svg:not([class*='size-'])]:size-3.5";

const AttachmentAction = ({
  href,
  className,
  ...props
}: AttachmentActionProps) =>
  href ? (
    <a
      href={href}
      data-slot="attachment-action"
      className={cn(actionClass, className)}
      {...(props as React.ComponentProps<"a">)}
    />
  ) : (
    <button
      type="button"
      data-slot="attachment-action"
      className={cn(actionClass, className)}
      {...(props as React.ComponentProps<"button">)}
    />
  );

const DEFAULT_PEAKS = [
  0.55, 0.8, 0.45, 0.7, 0.95, 0.6, 0.35, 0.1, 0.4, 0.5, 0.3, 0.65, 0.85, 0.5,
  0.4, 0.6, 0.45, 0.5, 0.3, 0.55, 0.1, 0.35, 0.1, 0.1, 0.25, 0.5, 0.75, 0.55,
  0.45, 0.6, 0.4, 0.55, 0.35, 0.2, 0.45, 0.8,
];

type AttachmentAudioProps = Omit<HTMLMotionProps<"div">, "children"> & {
  /** Length in seconds. Read from the file once it loads when `src` is set. */
  duration: number;
  src?: string;
  /** Bar heights from 0 to 1. */
  peaks?: number[];
  label?: string;
  onRemove?: () => void;
};

const AttachmentAudio = ({
  duration: durationProp,
  src,
  peaks = DEFAULT_PEAKS,
  label = "Voice note",
  onRemove,
  ...props
}: AttachmentAudioProps) => {
  const audioRef = React.useRef<HTMLAudioElement>(null);
  const waveRef = React.useRef<HTMLDivElement>(null);
  const [duration, setDuration] = React.useState(durationProp);
  const [playing, setPlaying] = React.useState(false);
  const [second, setSecond] = React.useState(0);
  const progress = useMotionValue(0);
  const clip = useTransform(
    progress,
    (value) => `inset(0 ${100 - value * 100}% 0 0)`
  );

  useMotionValueEvent(progress, "change", (value) => {
    const next = Math.floor(value * duration);
    setSecond((current) => (current === next ? current : next));
  });

  React.useEffect(() => {
    if (!playing) {
      return;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const audio = audioRef.current;
      if (audio) {
        progress.set(duration > 0 ? audio.currentTime / duration : 0);
      } else {
        const next = progress.get() + (now - last) / 1000 / duration;
        if (next >= 1) {
          progress.set(1);
          setPlaying(false);
          animate(progress, 0, { delay: 0.4, duration: 0.5 });
          return;
        }
        progress.set(next);
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, playing, progress]);

  const seek = (ratio: number) => {
    const clamped = Math.min(1, Math.max(0, ratio));
    progress.set(clamped);
    if (audioRef.current) {
      audioRef.current.currentTime = clamped * duration;
    }
  };

  const toggle = async () => {
    const audio = audioRef.current;
    if (!playing && progress.get() >= 1) {
      seek(0);
    }
    setPlaying(!playing);
    if (!audio) {
      return;
    }
    if (playing) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch {
      setPlaying(false);
    }
  };

  const seekFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = waveRef.current?.getBoundingClientRect();
    if (rect) {
      seek((event.clientX - rect.left) / rect.width);
    }
  };

  const bars = (tone: string) => (
    <span className="flex h-full items-center justify-between gap-[2px]">
      {peaks.map((peak, index) => (
        <motion.span
          key={`${index}-${peak}`}
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ ...POP, delay: 0.1 + index * 0.018 }}
          className={cn("w-[2.5px] shrink-0 rounded-full", tone)}
          style={{ height: `${Math.max(2.5, peak * 24)}px` }}
        />
      ))}
    </span>
  );

  return (
    <AttachmentRow
      onRemove={onRemove}
      removeLabel={`Remove ${label}`}
      {...props}
    >
      <span className="relative grid shrink-0">
        <AnimatePresence>
          {playing && (
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0.35, scale: 1 }}
              animate={{ opacity: 0, scale: 1.7 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 1.4,
                ease: "easeOut",
                repeat: Number.POSITIVE_INFINITY,
              }}
              className="bg-foreground absolute inset-0 rounded-full"
            />
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          aria-label={playing ? `Pause ${label}` : `Play ${label}`}
          data-slot="attachment-play"
          onClick={toggle}
          whileTap={{ scale: 0.88 }}
          className="bg-foreground text-background focus-visible:ring-ring/50 relative grid size-9 place-items-center overflow-hidden rounded-full outline-none focus-visible:ring-[3px]"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={playing ? "pause" : "play"}
              initial={{ opacity: 0, rotate: -45, scale: 0.4 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 45, scale: 0.4 }}
              transition={SPRING}
              className="flex"
            >
              {playing ? (
                <PauseIcon className="size-3.5 fill-current" />
              ) : (
                <PlayIcon className="ml-px size-3.5 fill-current" />
              )}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </span>
      <div
        ref={waveRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} position`}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={second}
        aria-valuetext={`${formatTime(second)} of ${formatTime(duration)}`}
        data-slot="attachment-waveform"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          seekFromPointer(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            seekFromPointer(event);
          }
        }}
        onKeyDown={(event) => {
          const step = {
            ArrowLeft: -5,
            ArrowRight: 5,
            End: duration,
            Home: -duration,
          }[event.key];
          if (step === undefined) {
            return;
          }
          event.preventDefault();
          seek(progress.get() + step / duration);
        }}
        className="focus-visible:ring-ring/50 relative h-7 min-w-0 flex-1 cursor-pointer touch-none overflow-hidden rounded-md outline-none focus-visible:ring-[3px]"
      >
        <motion.span className="absolute inset-0">
          {bars("bg-muted-foreground/45")}
          <motion.span className="absolute inset-0" style={{ clipPath: clip }}>
            {bars("bg-foreground")}
          </motion.span>
        </motion.span>
      </div>
      <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
        <span className="text-foreground">{formatTime(second)}</span> /{" "}
        {formatTime(duration)}
      </span>
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onLoadedMetadata={(event) => {
            if (Number.isFinite(event.currentTarget.duration)) {
              setDuration(event.currentTarget.duration);
            }
          }}
          onEnded={() => {
            setPlaying(false);
            animate(progress, 0, { delay: 0.4, duration: 0.5 });
          }}
        >
          <track kind="captions" />
        </audio>
      )}
    </AttachmentRow>
  );
};

const AttachmentGallery = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => (
  <MotionConfig reducedMotion="user">
    <div
      role="list"
      data-slot="attachment-gallery"
      className={cn("relative flex flex-wrap gap-2", className)}
      {...props}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {children}
      </AnimatePresence>
    </div>
  </MotionConfig>
);

type AttachmentImageProps = Omit<HTMLMotionProps<"div">, "children"> & {
  src: string;
  alt: string;
  size?: number;
  progress?: number;
  onRemove?: () => void;
  imageClassName?: string;
};

const AttachmentImage = ({
  src,
  alt,
  size,
  progress,
  onRemove,
  className,
  imageClassName,
  ...props
}: AttachmentImageProps) => {
  const uploading = progress !== undefined && progress < 100;
  return (
    <motion.div
      layout
      role="listitem"
      data-slot="attachment-image"
      initial={{ filter: "blur(4px)", opacity: 0, rotate: 8, scale: 0.6 }}
      animate={{ filter: "blur(0px)", opacity: 1, rotate: 0, scale: 1 }}
      exit={{ filter: "blur(4px)", opacity: 0, rotate: -8, scale: 0.6 }}
      whileHover={{ rotate: -2, y: -2 }}
      transition={POP}
      className={cn("relative shrink-0", className)}
      {...props}
    >
      <div className="bg-muted ring-border/60 group relative size-20 overflow-hidden rounded-[14px] ring-1">
        <img
          src={src}
          alt={alt}
          draggable={false}
          className={cn(
            "size-full object-cover transition-transform duration-500 group-hover:scale-105",
            imageClassName
          )}
        />
        <AnimatePresence initial={false}>
          {uploading && (
            <motion.span
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 grid place-items-center bg-black/40"
            >
              <svg
                viewBox="0 0 36 36"
                role="progressbar"
                aria-label={`Uploading ${alt}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                className="size-8 -rotate-90"
              >
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="white"
                  strokeOpacity="0.3"
                  strokeWidth="3"
                />
                <motion.circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: progress / 100 }}
                  transition={COLLAPSE}
                />
              </svg>
            </motion.span>
          )}
        </AnimatePresence>
        {size !== undefined && !uploading && (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-1.5 pt-4 pb-1 text-[11px] leading-none font-medium text-white tabular-nums opacity-0 transition-opacity duration-200 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
            {formatBytes(size)}
          </span>
        )}
        {onRemove && (
          <motion.button
            type="button"
            aria-label={`Remove ${alt}`}
            data-slot="attachment-image-remove"
            onClick={onRemove}
            whileTap={{ scale: 0.85 }}
            className="focus-visible:ring-ring/50 absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-sm outline-none transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-[3px] [@media(hover:none)]:opacity-100"
          >
            <XIcon className="size-3" />
          </motion.button>
        )}
      </div>
    </motion.div>
  );
};

type AttachmentAddProps = Omit<
  HTMLMotionProps<"button">,
  "children" | "ref"
> & {
  ref?: React.Ref<HTMLDivElement>;
  onFiles?: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  label?: string;
};

const AttachmentAdd = ({
  onFiles,
  accept = "image/*",
  multiple = true,
  label = "Add images",
  ref,
  className,
  ...props
}: AttachmentAddProps) => {
  const inputRef = React.useRef<HTMLInputElement>(null);
  return (
    <motion.div ref={ref} layout className="shrink-0">
      <motion.button
        type="button"
        aria-label={label}
        data-slot="attachment-add"
        onClick={() => inputRef.current?.click()}
        whileTap={{ scale: 0.94 }}
        className={cn(
          "border-border text-muted-foreground hover:border-foreground/30 hover:bg-muted/60 hover:text-foreground focus-visible:ring-ring/50 group grid size-20 place-items-center rounded-[14px] border border-dashed outline-none transition-colors focus-visible:ring-[3px]",
          className
        )}
        {...props}
      >
        <PlusIcon className="size-5 transition-transform duration-300 group-hover:rotate-90" />
      </motion.button>
      <input
        ref={inputRef}
        type="file"
        tabIndex={-1}
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(event) => pickFiles(event.currentTarget, onFiles)}
      />
    </motion.div>
  );
};

const AttachmentChips = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => (
  <MotionConfig reducedMotion="user">
    <div
      role="list"
      data-slot="attachment-chips"
      className={cn("relative flex flex-wrap gap-1.5", className)}
      {...props}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {children}
      </AnimatePresence>
    </div>
  </MotionConfig>
);

type AttachmentChipProps = Omit<HTMLMotionProps<"div">, "children"> & {
  label: string;
  avatar?: string;
  onRemove?: () => void;
};

const AttachmentChip = ({
  label,
  avatar,
  onRemove,
  className,
  ...props
}: AttachmentChipProps) => (
  <motion.div
    layout
    role="listitem"
    data-slot="attachment-chip"
    initial={{ filter: "blur(3px)", opacity: 0, scale: 0.6, y: 6 }}
    animate={{ filter: "blur(0px)", opacity: 1, scale: 1, y: 0 }}
    exit={{ filter: "blur(3px)", opacity: 0, scale: 0.6 }}
    transition={POP}
    className={cn(
      "border-border/70 bg-card flex h-7 items-center gap-1.5 rounded-lg border pr-1 pl-0.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] dark:bg-white/[0.04]",
      className
    )}
    {...props}
  >
    {avatar ? (
      <img
        src={avatar}
        alt=""
        draggable={false}
        className="bg-muted size-5.5 rounded-[6px] object-cover"
      />
    ) : (
      <span className="bg-muted text-muted-foreground grid size-5.5 place-items-center rounded-[6px]">
        <ImageIcon className="size-3" />
      </span>
    )}
    <span className="text-[13px] font-medium">{label}</span>
    {onRemove && (
      <button
        type="button"
        aria-label={`Remove ${label}`}
        onClick={onRemove}
        className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 grid size-5 place-items-center rounded-[5px] outline-none transition-colors focus-visible:ring-[3px] dark:hover:bg-white/[0.08]"
      >
        <XIcon className="size-3" />
      </button>
    )}
  </motion.div>
);

export {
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
};
export type {
  AttachmentAudioProps,
  AttachmentChipProps,
  AttachmentDropzoneProps,
  AttachmentImageProps,
  AttachmentItemProps,
};
