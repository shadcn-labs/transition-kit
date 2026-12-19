"use client";

import {
  CheckIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  ImageIcon,
  PaperclipIcon,
  XIcon,
} from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "motion/react";
import type { HTMLMotionProps } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";
import {
  PromptInput,
  PromptInputAttachments,
  PromptInputButton,
  PromptInputItem,
  usePromptInput,
  usePromptInputRemove,
} from "@/registry/motion/prompt-input";
import type { PromptInputProps } from "@/registry/motion/prompt-input";

const SPRING = { bounce: 0.2, duration: 0.45, type: "spring" } as const;
const PILL = { bounce: 0, duration: 0.3, type: "spring" } as const;
const POP = { bounce: 0.45, duration: 0.45, type: "spring" } as const;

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

const matches = (file: File, accept?: string) => {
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

const ComposerContext = React.createContext<{
  receive: (files: File[]) => void;
  accept?: string;
} | null>(null);

const FAN = [
  {
    className: "bg-red-50 text-red-500 dark:bg-red-500/15",
    icon: <FileTextIcon />,
    rotate: -14,
    x: -26,
    y: 4,
  },
  {
    className: "bg-sky-50 text-sky-500 dark:bg-sky-500/15",
    icon: <ImageIcon />,
    rotate: 0,
    x: 0,
    y: -6,
  },
  {
    className: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15",
    icon: <FileSpreadsheetIcon />,
    rotate: 14,
    x: 26,
    y: 4,
  },
];

const DropOverlay = ({
  title,
  description,
}: {
  title: React.ReactNode;
  description: React.ReactNode;
}) => (
  <motion.div
    data-slot="prompt-composer-drop"
    aria-hidden="true"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.18 }}
    className="bg-card/85 pointer-events-none absolute inset-1 z-20 flex flex-col items-center justify-center gap-3 rounded-[22px] backdrop-blur-md dark:bg-neutral-950/85"
  >
    <svg className="text-foreground/30 absolute inset-[5px] size-[calc(100%-10px)] overflow-visible">
      <motion.rect
        width="100%"
        height="100%"
        rx="17"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="6 6"
        animate={{ strokeDashoffset: [0, -24] }}
        transition={{
          duration: 0.9,
          ease: "linear",
          repeat: Number.POSITIVE_INFINITY,
        }}
      />
    </svg>
    <span className="relative grid h-14 w-28 place-items-center">
      {FAN.map((tile, index) => (
        <motion.span
          key={tile.rotate}
          initial={{ rotate: 0, scale: 0.6, x: 0, y: 10 }}
          animate={{ rotate: tile.rotate, scale: 1, x: tile.x, y: tile.y }}
          exit={{ rotate: 0, scale: 0.6, x: 0, y: 10 }}
          transition={{ ...POP, delay: index * 0.04 }}
          className={cn(
            "border-background col-start-1 row-start-1 grid size-11 place-items-center rounded-xl border-2 shadow-[0_2px_6px_rgb(0_0_0/0.12)] [&_svg]:size-5",
            index === 1 && "z-10",
            tile.className
          )}
        >
          {tile.icon}
        </motion.span>
      ))}
    </span>
    <motion.span
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={SPRING}
      className="relative flex flex-col items-center gap-0.5 text-center"
    >
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-muted-foreground text-xs">{description}</span>
    </motion.span>
  </motion.div>
);

type PromptComposerProps = PromptInputProps & {
  onFiles?: (files: File[]) => void;
  onReject?: (files: File[]) => void;
  accept?: string;
  /** Largest accepted file, in bytes. */
  maxSize?: number;
  dropTitle?: React.ReactNode;
  dropDescription?: React.ReactNode;
};

const PromptComposer = ({
  onFiles,
  onReject,
  accept,
  maxSize,
  dropTitle = "Drop to attach",
  dropDescription,
  disabled = false,
  ref,
  children,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  onPaste,
  ...props
}: PromptComposerProps) => {
  const shell = React.useRef<HTMLFormElement | null>(null);
  const depth = React.useRef(0);
  const [over, setOver] = React.useState(false);
  const reduceMotion = useReducedMotion();
  const hint =
    dropDescription ??
    (maxSize === undefined
      ? "Images, documents and spreadsheets"
      : `Up to ${formatBytes(maxSize)} each`);

  const receive = React.useCallback(
    (files: File[]) => {
      const ok = files.filter(
        (file) =>
          matches(file, accept) &&
          (maxSize === undefined || file.size <= maxSize)
      );
      const bad = files.filter((file) => !ok.includes(file));
      if (ok.length > 0) {
        onFiles?.(ok);
      }
      if (bad.length > 0) {
        if (shell.current && !reduceMotion) {
          animate(
            shell.current,
            { x: [0, -7, 6, -4, 3, 0] },
            { duration: 0.4 }
          );
        }
        onReject?.(bad);
      }
    },
    [accept, maxSize, onFiles, onReject, reduceMotion]
  );

  const context = React.useMemo(() => ({ accept, receive }), [accept, receive]);
  const hasFiles = (event: React.DragEvent) =>
    !disabled && event.dataTransfer.types.includes("Files");

  return (
    <ComposerContext value={context}>
      <PromptInput
        ref={(node: HTMLFormElement | null) => {
          shell.current = node;
          if (typeof ref === "function") {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        data-dragging={over || undefined}
        disabled={disabled}
        onDragEnter={(event) => {
          onDragEnter?.(event);
          if (!hasFiles(event)) {
            return;
          }
          event.preventDefault();
          depth.current += 1;
          setOver(true);
        }}
        onDragOver={(event) => {
          onDragOver?.(event);
          if (hasFiles(event)) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
          }
        }}
        onDragLeave={(event) => {
          onDragLeave?.(event);
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) {
            setOver(false);
          }
        }}
        onDrop={(event) => {
          onDrop?.(event);
          depth.current = 0;
          setOver(false);
          if (!hasFiles(event)) {
            return;
          }
          event.preventDefault();
          receive([...event.dataTransfer.files]);
        }}
        onPaste={(event) => {
          onPaste?.(event);
          const files = [...event.clipboardData.files];
          if (disabled || event.defaultPrevented || files.length === 0) {
            return;
          }
          event.preventDefault();
          receive(files);
        }}
        {...props}
      >
        {children}
        <AnimatePresence>
          {over && <DropOverlay title={dropTitle} description={hint} />}
        </AnimatePresence>
      </PromptInput>
    </ComposerContext>
  );
};

type PromptComposerAttachProps = Omit<
  React.ComponentProps<typeof PromptInputButton>,
  "label"
> & {
  label?: string;
  multiple?: boolean;
};

const PromptComposerAttach = ({
  label = "Attach files",
  multiple = true,
  children,
  onClick,
  ...props
}: PromptComposerAttachProps) => {
  const context = React.use(ComposerContext);
  const inputRef = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <PromptInputButton
        label={label}
        onClick={(event) => {
          onClick?.(event);
          inputRef.current?.click();
        }}
        {...props}
      >
        {children ?? <PaperclipIcon />}
      </PromptInputButton>
      <input
        ref={inputRef}
        type="file"
        hidden
        tabIndex={-1}
        accept={context?.accept}
        multiple={multiple}
        onChange={(event) => {
          const files = [...(event.currentTarget.files ?? [])];
          event.currentTarget.value = "";
          if (files.length > 0) {
            context?.receive(files);
          }
        }}
      />
    </>
  );
};

type PromptComposerTrayProps = React.ComponentProps<
  typeof PromptInputAttachments
>;

const PromptComposerTray = ({
  className,
  ...props
}: PromptComposerTrayProps) => (
  <PromptInputAttachments
    data-slot="prompt-composer-tray"
    className={className}
    {...props}
  />
);

const useFinished = (progress?: number) => {
  const uploading = progress !== undefined && progress < 100;
  const [finished, setFinished] = React.useState(false);
  const was = React.useRef(uploading);
  React.useEffect(() => {
    if (was.current && !uploading) {
      setFinished(true);
      const timer = setTimeout(() => setFinished(false), 1400);
      was.current = uploading;
      return () => clearTimeout(timer);
    }
    was.current = uploading;
  }, [uploading]);
  return { finished, uploading };
};

const Percent = ({ value }: { value: number }) => (
  <span className="relative inline-grid overflow-hidden tabular-nums">
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={SPRING}
        className="col-start-1 row-start-1"
      >
        {value}%
      </motion.span>
    </AnimatePresence>
  </span>
);

type CardProps = Omit<HTMLMotionProps<"li">, "children"> & {
  name: string;
  onRemove?: () => void;
  children: React.ReactNode;
};

const Card = ({ name, onRemove, className, children, ...props }: CardProps) => {
  const remove = usePromptInputRemove(onRemove);
  return (
    <PromptInputItem {...props}>
      <motion.div
        data-slot="prompt-composer-card"
        initial={{ filter: "blur(4px)", opacity: 0, scale: 0.85 }}
        animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
        exit={{ filter: "blur(4px)", opacity: 0, scale: 0.85 }}
        transition={SPRING}
        className={cn(
          "group bg-card relative flex h-9 items-center rounded-xl shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-background dark:shadow-none",
          className
        )}
      >
        {children}
        {onRemove && (
          <motion.button
            type="button"
            data-remove=""
            aria-label={`Remove ${name}`}
            whileTap={{ scale: 0.8 }}
            transition={POP}
            onClick={remove}
            className="bg-card ring-border/80 text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute -top-1.5 -right-1.5 z-10 grid size-5 scale-75 place-items-center rounded-full opacity-0 shadow-[0_1px_3px_rgb(0_0_0/0.12)] ring-1 outline-none transition-[opacity,scale,color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:scale-100 group-hover:opacity-100 focus-visible:ring-[3px] dark:bg-neutral-800 [@media(hover:none)]:scale-100 [@media(hover:none)]:opacity-100"
          >
            <XIcon className="size-3" strokeWidth={2.5} />
          </motion.button>
        )}
      </motion.div>
    </PromptInputItem>
  );
};

type PromptComposerFileProps = Omit<CardProps, "children"> & {
  icon?: React.ReactNode;
  /** Upload progress from 0 to 100. */
  progress?: number;
};

const MINI_RING = 2 * Math.PI * 7.5;

const MiniRing = ({ progress }: { progress: number }) => (
  <svg viewBox="0 0 20 20" className="size-4 -rotate-90">
    <circle
      cx="10"
      cy="10"
      r="7.5"
      fill="none"
      stroke="currentColor"
      strokeOpacity="0.2"
      strokeWidth="2.5"
    />
    <motion.circle
      cx="10"
      cy="10"
      r="7.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeDasharray={MINI_RING}
      initial={false}
      animate={{ strokeDashoffset: MINI_RING * (1 - progress / 100) }}
      transition={SPRING}
    />
  </svg>
);

const PromptComposerFile = ({
  name,
  icon,
  progress,
  className,
  ...props
}: PromptComposerFileProps) => {
  const { finished, uploading } = useFinished(progress);
  let state: "uploading" | "done" | "idle" = "idle";
  if (uploading) {
    state = "uploading";
  } else if (finished) {
    state = "done";
  }
  return (
    <Card
      name={name}
      className={cn(
        "max-w-52 gap-2 pr-3 pl-2 text-[13px] font-medium",
        className
      )}
      {...props}
    >
      <span className="relative grid size-5 shrink-0 place-items-center [&_svg]:size-4">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={state}
            initial={{
              filter: "blur(2px)",
              opacity: 0,
              rotate: -45,
              scale: 0.4,
            }}
            animate={{ filter: "blur(0px)", opacity: 1, rotate: 0, scale: 1 }}
            exit={{ filter: "blur(2px)", opacity: 0, scale: 0.4 }}
            transition={POP}
            className="col-start-1 row-start-1 grid place-items-center"
          >
            {state === "uploading" && (
              <span className="text-foreground/70">
                <MiniRing progress={progress ?? 0} />
              </span>
            )}
            {state === "done" && (
              <span className="grid size-4 place-items-center rounded-full bg-emerald-500 text-white">
                <CheckIcon className="size-2.5!" strokeWidth={3} />
              </span>
            )}
            {state === "idle" && icon}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="truncate">{name}</span>
      {uploading && (
        <span className="text-muted-foreground shrink-0 text-[11px]">
          <Percent value={Math.round(progress ?? 0)} />
        </span>
      )}
    </Card>
  );
};

type PromptComposerImageProps = Omit<CardProps, "children"> & {
  src: string;
  alt?: string;
  progress?: number;
};

const RING = 2 * Math.PI * 15;

const PromptComposerImage = ({
  name,
  src,
  alt = "",
  progress,
  className,
  ...props
}: PromptComposerImageProps) => {
  const { finished, uploading } = useFinished(progress);
  return (
    <Card
      name={name}
      title={name}
      className={cn("size-9 p-0", className)}
      {...props}
    >
      <span className="bg-muted relative block size-full overflow-hidden rounded-xl">
        <motion.img
          src={src}
          alt={alt}
          draggable={false}
          initial={false}
          animate={
            uploading
              ? { filter: "blur(4px) saturate(0.6)", scale: 1.1 }
              : { filter: "blur(0px) saturate(1)", scale: 1 }
          }
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="size-full object-cover"
        />
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" />
        <AnimatePresence>
          {(uploading || finished) && (
            <motion.span
              key="ring"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={POP}
              className="absolute inset-0 grid place-items-center"
            >
              <span className="grid size-6 place-items-center rounded-full bg-black/35 text-white backdrop-blur-sm">
                {finished ? (
                  <motion.span
                    initial={{ rotate: -45, scale: 0 }}
                    animate={{ rotate: 0, scale: 1 }}
                    transition={POP}
                  >
                    <CheckIcon className="size-3" strokeWidth={3} />
                  </motion.span>
                ) : (
                  <svg viewBox="0 0 36 36" className="size-6 -rotate-90">
                    <circle
                      cx="18"
                      cy="18"
                      r="15"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.3"
                      strokeWidth="3"
                    />
                    <motion.circle
                      cx="18"
                      cy="18"
                      r="15"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={RING}
                      initial={false}
                      animate={{
                        strokeDashoffset: RING * (1 - (progress ?? 0) / 100),
                      }}
                      transition={SPRING}
                    />
                  </svg>
                )}
              </span>
            </motion.span>
          )}
        </AnimatePresence>
        {uploading && (
          <span className="sr-only">
            Uploading {Math.round(progress ?? 0)}%
          </span>
        )}
      </span>
    </Card>
  );
};

interface PromptComposerOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  /** Shown at the end of the row, e.g. "Spreadsheet". */
  description?: React.ReactNode;
}

interface Trigger {
  char: "@" | "/";
  query: string;
  start: number;
  end: number;
}

const TRIGGER = /(?:^|\s)([@/])([^\s@/]{0,32})$/u;

const findTrigger = (text: string, caret: number): Trigger | null => {
  const before = text.slice(0, caret);
  const match = TRIGGER.exec(before);
  if (!match) {
    return null;
  }
  const char = match[1] as Trigger["char"];
  const query = match[2] ?? "";
  const start = caret - query.length - 1;
  if (char === "/" && before.slice(0, start).trim() !== "") {
    return null;
  }
  return { char, end: caret, query, start };
};

const COPIED = [
  "boxSizing",
  "width",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "letterSpacing",
  "lineHeight",
  "textTransform",
  "wordSpacing",
  "textIndent",
] as const;

const copyText = (from: HTMLElement, to: HTMLElement) => {
  const style = getComputedStyle(from);
  for (const key of COPIED) {
    to.style[key] = style[key];
  }
  to.style.borderStyle = "solid";
  to.style.borderColor = "transparent";
};

const caretPoint = (
  textarea: HTMLTextAreaElement,
  mirror: HTMLDivElement,
  index: number
) => {
  copyText(textarea, mirror);
  const marker = document.createElement("span");
  marker.textContent = "\u200B";
  mirror.replaceChildren(textarea.value.slice(0, index), marker);
  const point = {
    height: marker.offsetHeight,
    left: marker.offsetLeft,
    top: marker.offsetTop - textarea.scrollTop,
  };
  mirror.replaceChildren();
  return point;
};

const clipTop = (element: HTMLElement) => {
  let parent = element.parentElement;
  while (parent) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY !== "visible") {
      return Math.max(0, parent.getBoundingClientRect().top);
    }
    parent = parent.parentElement;
  }
  return 0;
};

const escapeRegExp = (text: string) =>
  text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

const Matched = ({ text, query }: { text: string; query: string }) => {
  const index = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (index < 0) {
    return text;
  }
  return (
    <>
      {text.slice(0, index)}
      <span className="text-foreground">
        {text.slice(index, index + query.length)}
      </span>
      {text.slice(index + query.length)}
    </>
  );
};

const MENU_WIDTH = 256;
const ROW = 36;

interface PromptComposerMentionsProps {
  /** Shown after "@", e.g. the attached files or teammates. */
  mentions?: PromptComposerOption[];
  /** Shown after "/" at the start of the prompt. */
  commands?: PromptComposerOption[];
  onMention?: (value: string) => void;
  /** Called with the command's value; its "/text" is removed from the prompt. */
  onCommand?: (value: string) => void;
  mentionsLabel?: string;
  commandsLabel?: string;
}

const PromptComposerMentions = ({
  mentions = [],
  commands = [],
  onMention,
  onCommand,
  mentionsLabel = "Mention",
  commandsLabel = "Commands",
}: PromptComposerMentionsProps) => {
  const { value, setValue, textareaRef } = usePromptInput();
  const id = React.useId();
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const mirrorRef = React.useRef<HTMLDivElement>(null);
  const [trigger, setTrigger] = React.useState<Trigger | null>(null);
  const [dismissed, setDismissed] = React.useState<number | null>(null);
  const [active, setActive] = React.useState(0);
  const [place, setPlace] = React.useState({ below: false, left: 0, top: 0 });

  const options = React.useMemo(() => {
    if (!trigger) {
      return [];
    }
    const source = trigger.char === "@" ? mentions : commands;
    const query = trigger.query.toLowerCase();
    return source
      .filter(
        (option) =>
          option.label.toLowerCase().includes(query) ||
          option.value.toLowerCase().includes(query)
      )
      .slice(0, 6);
  }, [trigger, mentions, commands]);

  const open =
    trigger !== null && trigger.start !== dismissed && options.length > 0;

  const sync = React.useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }
    const focused = document.activeElement === textarea;
    if (focused && textarea.selectionStart !== textarea.selectionEnd) {
      setTrigger(null);
      return;
    }
    const caret = focused ? textarea.selectionStart : textarea.value.length;
    const next = findTrigger(textarea.value, caret);
    setTrigger((current) =>
      current &&
      next &&
      current.start === next.start &&
      current.end === next.end &&
      current.query === next.query
        ? current
        : next
    );
  }, [textareaRef]);

  React.useLayoutEffect(sync, [sync, value]);

  React.useEffect(() => {
    const onSelection = () => {
      if (document.activeElement === textareaRef.current) {
        sync();
      }
    };
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, [sync, textareaRef]);

  React.useEffect(() => {
    setActive(0);
    if (!trigger) {
      setDismissed(null);
    }
  }, [trigger]);

  React.useLayoutEffect(() => {
    const textarea = textareaRef.current;
    const mirror = mirrorRef.current;
    if (!open || !textarea || !mirror || !trigger) {
      return;
    }
    const point = caretPoint(textarea, mirror, trigger.start);
    const container = textarea.offsetParent as HTMLElement | null;
    const maxLeft = (container?.clientWidth ?? MENU_WIDTH) - MENU_WIDTH - 8;
    const left = Math.max(
      8,
      Math.min(textarea.offsetLeft + point.left - 12, maxLeft)
    );
    const top = textarea.offsetTop + point.top;
    const height = options.length * ROW + 72;
    const below =
      textarea.getBoundingClientRect().top + point.top - height <
      clipTop(textarea);
    setPlace({ below, left, top: below ? top + point.height + 6 : top - 6 });
  }, [open, trigger, options.length, textareaRef]);

  const choose = React.useCallback(
    (option: PromptComposerOption | undefined) => {
      const textarea = textareaRef.current;
      if (!trigger || !option) {
        return;
      }
      const rest = value.slice(trigger.end).replace(/^ /u, "");
      let next: string;
      let caret: number;
      if (trigger.char === "@") {
        const insert = `@${option.label} `;
        next = value.slice(0, trigger.start) + insert + rest;
        caret = trigger.start + insert.length;
        onMention?.(option.value);
      } else {
        next = value.slice(0, trigger.start) + rest;
        caret = trigger.start;
        onCommand?.(option.value);
      }
      setValue(next);
      setTrigger(null);
      if (textarea && document.activeElement === textarea) {
        requestAnimationFrame(() => textarea.setSelectionRange(caret, caret));
      }
    },
    [trigger, value, setValue, onMention, onCommand, textareaRef]
  );

  React.useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || !open || !trigger) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) {
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActive((index) => (index + step + options.length) % options.length);
      } else if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault();
        choose(options[active]);
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setDismissed(trigger.start);
      }
    };
    textarea.addEventListener("keydown", onKeyDown);
    return () => textarea.removeEventListener("keydown", onKeyDown);
  }, [open, trigger, options, active, choose, textareaRef]);

  React.useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }
    const onBlur = () => {
      if (trigger) {
        setDismissed(trigger.start);
      }
    };
    textarea.addEventListener("blur", onBlur);
    if (open) {
      textarea.setAttribute("aria-autocomplete", "list");
      textarea.setAttribute("aria-controls", `${id}-list`);
      textarea.setAttribute("aria-expanded", "true");
      textarea.setAttribute("aria-activedescendant", `${id}-${active}`);
    }
    return () => {
      textarea.removeEventListener("blur", onBlur);
      for (const name of [
        "aria-autocomplete",
        "aria-controls",
        "aria-expanded",
        "aria-activedescendant",
      ]) {
        textarea.removeAttribute(name);
      }
    };
  }, [open, active, id, trigger, textareaRef]);

  const pattern = React.useMemo(() => {
    const labels = mentions
      .map((option) => option.label)
      .filter(Boolean)
      .toSorted((a, b) => b.length - a.length)
      .map(escapeRegExp);
    return labels.length > 0
      ? new RegExp(`@(?:${labels.join("|")})`, "gu")
      : null;
  }, [mentions]);

  const segments = React.useMemo(() => {
    if (!pattern) {
      return [{ mention: false, start: 0, text: value }];
    }
    const parts: { mention: boolean; start: number; text: string }[] = [];
    let last = 0;
    for (const match of value.matchAll(pattern)) {
      if (match.index > last) {
        parts.push({
          mention: false,
          start: last,
          text: value.slice(last, match.index),
        });
      }
      parts.push({ mention: true, start: match.index, text: match[0] });
      last = match.index + match[0].length;
    }
    if (last < value.length) {
      parts.push({ mention: false, start: last, text: value.slice(last) });
    }
    return parts;
  }, [pattern, value]);

  React.useLayoutEffect(() => {
    const textarea = textareaRef.current;
    const overlay = overlayRef.current;
    if (!textarea || !overlay) {
      return;
    }
    const measure = () => {
      copyText(textarea, overlay);
      Object.assign(overlay.style, {
        height: `${textarea.offsetHeight}px`,
        left: `${textarea.offsetLeft}px`,
        top: `${textarea.offsetTop}px`,
        width: `${textarea.offsetWidth}px`,
      });
      overlay.scrollTop = textarea.scrollTop;
    };
    measure();
    const onScroll = () => {
      overlay.scrollTop = textarea.scrollTop;
    };
    const observer = new ResizeObserver(measure);
    observer.observe(textarea);
    textarea.addEventListener("scroll", onScroll);
    return () => {
      observer.disconnect();
      textarea.removeEventListener("scroll", onScroll);
    };
  }, [textareaRef, value]);

  const heading = trigger?.char === "/" ? commandsLabel : mentionsLabel;

  return (
    <>
      <div
        ref={mirrorRef}
        aria-hidden="true"
        className="invisible absolute top-0 left-0 -z-10 break-words whitespace-pre-wrap"
      />
      <div
        ref={overlayRef}
        aria-hidden="true"
        data-slot="prompt-composer-highlight"
        className="pointer-events-none absolute -z-10 overflow-hidden break-words whitespace-pre-wrap text-transparent"
      >
        {segments.map((segment) =>
          segment.mention ? (
            <motion.mark
              key={`${segment.start}-${segment.text}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={POP}
              className="inline-block rounded-[5px] bg-sky-500/15 text-transparent shadow-[0_0_0_2px_rgb(14_165_233/0.15)] dark:bg-sky-400/20 dark:shadow-[0_0_0_2px_rgb(56_189_248/0.2)]"
            >
              {segment.text}
            </motion.mark>
          ) : (
            <React.Fragment key={segment.start}>{segment.text}</React.Fragment>
          )
        )}
        {"\u200B"}
      </div>
      <div
        className={cn("absolute z-50", !place.below && "-translate-y-full")}
        style={{ left: place.left, top: place.top, width: MENU_WIDTH }}
      >
        <AnimatePresence>
          {open && trigger && (
            <motion.div
              key={trigger.char}
              id={`${id}-list`}
              role="listbox"
              aria-label={heading}
              data-slot="prompt-composer-menu"
              initial={{
                filter: "blur(4px)",
                opacity: 0,
                scale: 0.95,
                y: place.below ? -6 : 6,
              }}
              animate={{ filter: "blur(0px)", opacity: 1, scale: 1, y: 0 }}
              exit={{
                filter: "blur(4px)",
                opacity: 0,
                scale: 0.95,
                transition: { duration: 0.14 },
              }}
              transition={SPRING}
              className={cn(
                "bg-popover ring-border/70 flex flex-col overflow-hidden rounded-2xl shadow-[0_12px_32px_-8px_rgb(0_0_0/0.2),0_2px_6px_rgb(0_0_0/0.06)] ring-1 dark:bg-neutral-900",
                place.below ? "origin-top-left" : "origin-bottom-left"
              )}
            >
              <span className="text-muted-foreground flex items-center gap-1.5 px-3.5 pt-2.5 pb-1 text-xs font-medium">
                <span className="bg-muted text-foreground/80 grid h-4 min-w-4 place-items-center rounded-[4px] px-1 font-mono text-[10px] dark:bg-white/[0.08]">
                  {trigger.char}
                </span>
                {heading}
              </span>
              <motion.div
                layout="size"
                transition={SPRING}
                className="isolate p-1"
              >
                {options.map((option, index) => (
                  <div
                    key={option.value}
                    id={`${id}-${index}`}
                    role="option"
                    tabIndex={-1}
                    aria-selected={index === active}
                    onPointerDown={(event) => event.preventDefault()}
                    onPointerMove={() => setActive(index)}
                    onClick={() => choose(option)}
                    className="relative z-10 aria-selected:z-0 flex h-9 cursor-default items-center gap-2.5 rounded-xl px-2.5 text-sm select-none"
                  >
                    {index === active && (
                      <motion.span
                        layoutId={`${id}-pill`}
                        transition={PILL}
                        className="bg-muted absolute inset-0 rounded-xl dark:bg-white/[0.06]"
                      />
                    )}
                    {option.icon && (
                      <span className="text-foreground/80 relative grid size-5 shrink-0 place-items-center [&_img]:size-5 [&_img]:rounded-[5px] [&_img]:object-cover [&_svg]:size-4">
                        {option.icon}
                      </span>
                    )}
                    <span className="text-foreground/75 relative min-w-0 flex-1 truncate font-medium">
                      <Matched text={option.label} query={trigger.query} />
                    </span>
                    {option.description && (
                      <span className="text-muted-foreground relative max-w-24 shrink-0 truncate text-xs">
                        {option.description}
                      </span>
                    )}
                  </div>
                ))}
              </motion.div>
              <span className="border-border/60 text-muted-foreground flex items-center gap-3 border-t px-3.5 py-2 text-[11px]">
                <span>↑↓ to move</span>
                <span>↵ to pick</span>
                <span className="ml-auto">esc to close</span>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};

const compact = new Intl.NumberFormat("en", {
  maximumFractionDigits: 1,
  notation: "compact",
});

const USAGE_RADIUS = 7;
const USAGE_RING = 2 * Math.PI * USAGE_RADIUS;

const USAGE_TONES = {
  danger: { bar: "bg-red-500", text: "text-red-500" },
  ok: { bar: "bg-foreground", text: "text-foreground/70" },
  warn: { bar: "bg-amber-500", text: "text-amber-500" },
} as const;

const usageLevel = (ratio: number): keyof typeof USAGE_TONES => {
  if (ratio >= 0.9) {
    return "danger";
  }
  if (ratio >= 0.7) {
    return "warn";
  }
  return "ok";
};

type PromptComposerUsageProps = Omit<
  React.ComponentProps<"button">,
  "children"
> & {
  /** Tokens the prompt and attachments take up. */
  used: number;
  /** The selected model's context window, in tokens. */
  limit: number;
  label?: string;
  /** Shown in the card once usage passes 90%. */
  warning?: React.ReactNode;
};

const PromptComposerUsage = ({
  used,
  limit,
  label = "Context window",
  warning = "Almost full. Remove a file or pick a model with a larger window.",
  className,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: PromptComposerUsageProps) => {
  const [shown, setShown] = React.useState(false);
  const reduceMotion = useReducedMotion();
  const ratio = limit > 0 ? used / limit : 0;
  const level = usageLevel(ratio);
  const tone = USAGE_TONES[level];
  const percent = Math.min(100, Math.round(ratio * 100));
  return (
    <span
      data-slot="prompt-composer-usage"
      data-level={level}
      className="relative ml-auto shrink-0 @max-sm/prompt-input:hidden @sm/prompt-input:[&+*]:ml-0!"
    >
      <button
        type="button"
        aria-label={`${label}: ${compact.format(used)} of ${compact.format(limit)} tokens used`}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          if (event.pointerType === "mouse") {
            setShown(true);
          }
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          setShown(false);
        }}
        onFocus={(event) => {
          onFocus?.(event);
          setShown(true);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          setShown(false);
        }}
        className={cn(
          "hover:bg-muted/70 focus-visible:ring-ring/50 grid size-9 place-items-center rounded-xl outline-none transition-colors focus-visible:ring-[3px] @max-sm/prompt-input:size-8 dark:hover:bg-white/[0.06]",
          className
        )}
        {...props}
      >
        <motion.svg
          viewBox="0 0 20 20"
          animate={
            level === "danger" && !reduceMotion
              ? { scale: [1, 1.14, 1] }
              : { scale: 1 }
          }
          transition={
            level === "danger"
              ? { duration: 1.2, ease: "easeInOut", repeat: Infinity }
              : SPRING
          }
          className={cn(
            "size-5 -rotate-90 transition-colors duration-500",
            tone.text
          )}
        >
          <circle
            cx="10"
            cy="10"
            r={USAGE_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="2.5"
          />
          <motion.circle
            cx="10"
            cy="10"
            r={USAGE_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={USAGE_RING}
            initial={false}
            animate={{
              strokeDashoffset: USAGE_RING * (1 - Math.min(ratio, 1)),
            }}
            transition={SPRING}
          />
        </motion.svg>
      </button>
      <AnimatePresence>
        {shown && (
          <motion.span
            role="status"
            initial={{ filter: "blur(3px)", opacity: 0, scale: 0.95, y: 6 }}
            animate={{ filter: "blur(0px)", opacity: 1, scale: 1, y: 0 }}
            exit={{ filter: "blur(3px)", opacity: 0, scale: 0.95, y: 6 }}
            transition={SPRING}
            className="bg-popover ring-border/70 pointer-events-none absolute right-0 bottom-full z-50 mb-2 flex w-60 origin-bottom-right flex-col gap-2 rounded-xl p-3 text-xs shadow-[0_12px_32px_-8px_rgb(0_0_0/0.2),0_2px_6px_rgb(0_0_0/0.06)] ring-1 dark:bg-neutral-900"
          >
            <span className="flex items-center justify-between font-medium">
              {label}
              <span className={cn("transition-colors", tone.text)}>
                <Percent value={percent} />
              </span>
            </span>
            <span className="bg-muted block h-1.5 overflow-hidden rounded-full dark:bg-white/[0.08]">
              <motion.span
                className={cn(
                  "block h-full rounded-full transition-colors",
                  tone.bar
                )}
                initial={false}
                animate={{ width: `${percent}%` }}
                transition={SPRING}
              />
            </span>
            <span className="text-muted-foreground tabular-nums">
              {compact.format(used)} of {compact.format(limit)} tokens
            </span>
            {level === "danger" && (
              <span className="text-red-600 dark:text-red-400">{warning}</span>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};

export {
  PromptComposer,
  PromptComposerAttach,
  PromptComposerFile,
  PromptComposerImage,
  PromptComposerMentions,
  PromptComposerTray,
  PromptComposerUsage,
  formatBytes,
};
export type { PromptComposerOption };
