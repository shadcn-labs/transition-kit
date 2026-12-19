"use client";

import {
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  PaperclipIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useIsPresent,
} from "motion/react";
import type { HTMLMotionProps, Variants } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.2, duration: 0.42, type: "spring" } as const;
const COLLAPSE = { bounce: 0, duration: 0.34, type: "spring" } as const;
const PILL = { bounce: 0, duration: 0.3, type: "spring" } as const;

const POP = { bounce: 0.45, duration: 0.45, type: "spring" } as const;

interface PromptInputContextValue {
  value: string;
  setValue: (value: string) => void;
  submit: () => void;
  canSubmit: boolean;
  loading: boolean;
  disabled: boolean;
  sent: number;
  onStop?: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

const PromptInputContext = React.createContext<PromptInputContextValue | null>(
  null
);

const usePromptInput = () => {
  const context = React.use(PromptInputContext);
  if (!context) {
    throw new Error("PromptInput parts must be used inside <PromptInput>");
  }
  return context;
};

type PromptInputProps = Omit<
  React.ComponentProps<"form">,
  "onSubmit" | "defaultValue"
> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onStop?: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** Lets an empty prompt be sent, e.g. when files are attached. */
  allowEmpty?: boolean;
};

const PromptInput = ({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSubmit,
  onStop,
  loading = false,
  disabled = false,
  allowEmpty = false,
  className,
  children,
  ...props
}: PromptInputProps) => {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const [sent, setSent] = React.useState(0);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const controlled = valueProp !== undefined;
  const value = controlled ? valueProp : uncontrolled;
  const canSubmit =
    !disabled && !loading && (allowEmpty || value.trim().length > 0);

  const setValue = React.useCallback(
    (next: string) => {
      if (!controlled) {
        setUncontrolled(next);
      }
      onValueChange?.(next);
    },
    [controlled, onValueChange]
  );

  const submit = React.useCallback(() => {
    if (!canSubmit) {
      return;
    }
    setSent((count) => count + 1);
    onSubmit?.(value);
    if (!controlled) {
      setUncontrolled("");
    }
  }, [canSubmit, controlled, onSubmit, value]);

  const context = React.useMemo(
    () => ({
      canSubmit,
      disabled,
      loading,
      onStop,
      sent,
      setValue,
      submit,
      textareaRef,
      value,
    }),
    [canSubmit, disabled, loading, onStop, sent, setValue, submit, value]
  );

  return (
    <MotionConfig reducedMotion="user">
      <PromptInputContext value={context}>
        <form
          data-slot="prompt-input"
          data-loading={loading || undefined}
          aria-busy={loading || undefined}
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className={cn(
            "@container/prompt-input border-border/60 bg-muted/60 relative flex w-full flex-col rounded-[26px] border p-1 dark:bg-card",
            className
          )}
          {...props}
        >
          {children}
        </form>
      </PromptInputContext>
    </MotionConfig>
  );
};

const PromptInputBody = ({
  className,
  onPointerDown,
  ...props
}: React.ComponentProps<"div">) => {
  const { textareaRef } = usePromptInput();
  return (
    <div
      data-slot="prompt-input-body"
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented && event.target === event.currentTarget) {
          event.preventDefault();
          textareaRef.current?.focus();
        }
      }}
      className={cn(
        "bg-card relative z-10 flex cursor-text flex-col rounded-[22px] shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-background dark:shadow-none",
        className
      )}
      {...props}
    />
  );
};

type PromptInputTextareaProps = Omit<
  React.ComponentProps<"textarea">,
  "value" | "defaultValue"
> & {
  /** Tallest the field grows before it scrolls, in pixels. */
  maxHeight?: number;
};

const PromptInputTextarea = ({
  maxHeight = 240,
  className,
  onChange,
  onKeyDown,
  style,
  ...props
}: PromptInputTextareaProps) => {
  const { value, setValue, submit, disabled, textareaRef } = usePromptInput();

  React.useLayoutEffect(() => {
    const element = textareaRef.current;
    if (!element) {
      return;
    }
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, maxHeight)}px`;
  }, [maxHeight, textareaRef, value]);

  return (
    <textarea
      ref={textareaRef}
      data-slot="prompt-input-textarea"
      rows={2}
      value={value}
      disabled={disabled}
      onChange={(event) => {
        onChange?.(event);
        setValue(event.target.value);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          !event.defaultPrevented &&
          event.key === "Enter" &&
          !event.shiftKey &&
          !event.nativeEvent.isComposing
        ) {
          event.preventDefault();
          submit();
        }
      }}
      style={{ maxHeight, ...style }}
      className={cn(
        "placeholder:text-muted-foreground/70 block min-h-20 w-full resize-none bg-transparent px-5 pt-4 pb-2 text-[15px] leading-6 outline-none @max-sm/prompt-input:min-h-16 @max-sm/prompt-input:px-4 @max-sm/prompt-input:pt-3 @max-sm/prompt-input:text-sm disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
};

const PromptInputToolbar = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="prompt-input-toolbar"
    className={cn(
      "flex items-center gap-1.5 px-3 pt-1 pb-3 @max-sm/prompt-input:gap-1 @max-sm/prompt-input:px-2 @max-sm/prompt-input:pb-2 @max-[16rem]/prompt-input:gap-0.5 @max-[16rem]/prompt-input:px-1.5",
      className
    )}
    {...props}
  />
);

const useHint = () => {
  const [shown, setShown] = React.useState(false);
  const timer = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const hide = () => {
    clearTimeout(timer.current);
    setShown(false);
  };
  return {
    handlers: {
      onBlur: hide,
      onFocus: (event: React.FocusEvent<HTMLElement>) => {
        if (event.currentTarget.matches(":focus-visible")) {
          setShown(true);
        }
      },
      onPointerDown: hide,
      onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
        if (event.pointerType !== "mouse") {
          return;
        }
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setShown(true), 350);
      },
      onPointerLeave: hide,
    },
    hide,
    shown,
  };
};

const Hint = ({ shown, label }: { shown: boolean; label: string }) => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2"
  >
    <AnimatePresence>
      {shown && (
        <motion.span
          initial={{ filter: "blur(2px)", opacity: 0, scale: 0.9, y: 4 }}
          animate={{ filter: "blur(0px)", opacity: 1, scale: 1, y: 0 }}
          exit={{ filter: "blur(2px)", opacity: 0, scale: 0.9, y: 4 }}
          transition={{ bounce: 0.3, duration: 0.3, type: "spring" }}
          className="bg-foreground text-background block origin-bottom rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap shadow-md"
        >
          {label}
        </motion.span>
      )}
    </AnimatePresence>
  </span>
);

type PromptInputButtonProps = Omit<HTMLMotionProps<"button">, "children"> & {
  children?: React.ReactNode;
  /** Accessible name, also shown as a tooltip. */
  label: string;
};

const PromptInputButton = ({
  label,
  className,
  children,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  ...props
}: PromptInputButtonProps) => {
  const hint = useHint();
  return (
    <motion.button
      type="button"
      data-slot="prompt-input-button"
      aria-label={label}
      whileTap={{ scale: 0.92 }}
      transition={POP}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        hint.handlers.onPointerEnter(event);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        hint.handlers.onPointerLeave();
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        hint.handlers.onPointerDown();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        hint.handlers.onFocus(event);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        hint.handlers.onBlur();
      }}
      className={cn(
        "bg-card ring-border/70 text-foreground/75 hover:text-foreground focus-visible:ring-ring/50 relative inline-grid size-9 shrink-0 place-items-center rounded-xl @max-sm/prompt-input:size-8 shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 outline-none transition-colors focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 dark:bg-neutral-900 [&_svg]:size-[18px]",
        className
      )}
      {...props}
    >
      {children}
      <Hint shown={hint.shown} label={label} />
    </motion.button>
  );
};

type PromptInputFileButtonProps = Omit<PromptInputButtonProps, "label"> & {
  onFiles?: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  label?: string;
};

const PromptInputFileButton = ({
  onFiles,
  accept,
  multiple = true,
  label = "Attach files",
  children,
  onClick,
  ...props
}: PromptInputFileButtonProps) => {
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
        accept={accept}
        multiple={multiple}
        onChange={(event) => {
          const files = [...(event.currentTarget.files ?? [])];
          event.currentTarget.value = "";
          if (files.length > 0) {
            onFiles?.(files);
          }
        }}
      />
    </>
  );
};

interface ToolsContextValue {
  value: string;
  select: (value: string) => void;
  pillId: string;
}

const ToolsContext = React.createContext<ToolsContextValue | null>(null);

type PromptInputToolsProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  value: string;
  onValueChange: (value: string) => void;
};

const ARROW_STEPS: Record<string, number> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

const PromptInputTools = ({
  value,
  onValueChange,
  className,
  onKeyDown,
  ...props
}: PromptInputToolsProps) => {
  const pillId = React.useId();
  const context = React.useMemo(
    () => ({
      pillId,
      select: (next: string) => {
        if (next !== value) {
          onValueChange(next);
        }
      },
      value,
    }),
    [onValueChange, pillId, value]
  );
  return (
    <ToolsContext value={context}>
      <div
        role="radiogroup"
        data-slot="prompt-input-tools"
        onKeyDown={(event) => {
          onKeyDown?.(event);
          const step = ARROW_STEPS[event.key] ?? 0;
          if (step === 0) {
            return;
          }
          event.preventDefault();
          const radios = [
            ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
              '[role="radio"]:not(:disabled)'
            ),
          ];
          const index = radios.indexOf(
            document.activeElement as HTMLButtonElement
          );
          const next =
            radios[(index + step + radios.length) % radios.length] ?? radios[0];
          next?.focus();
          next?.click();
        }}
        className={cn(
          "bg-muted/80 ring-border/50 flex shrink-0 items-center gap-0.5 rounded-xl p-0.5 ring-1 dark:bg-white/[0.04]",
          className
        )}
        {...props}
      />
    </ToolsContext>
  );
};

type PromptInputToolProps = Omit<
  HTMLMotionProps<"button">,
  "value" | "children"
> & {
  children?: React.ReactNode;
  value: string;
  label: string;
};

const PromptInputTool = ({
  value,
  label,
  className,
  children,
  onClick,
  ...props
}: PromptInputToolProps) => {
  const context = React.use(ToolsContext);
  if (!context) {
    throw new Error("PromptInputTool must be used inside <PromptInputTools>");
  }
  const hint = useHint();
  const checked = context.value === value;
  return (
    <motion.button
      type="button"
      role="radio"
      data-slot="prompt-input-tool"
      data-state={checked ? "on" : "off"}
      aria-checked={checked}
      aria-label={label}
      tabIndex={checked ? 0 : -1}
      whileTap={{ scale: 0.9 }}
      transition={POP}
      onClick={(event) => {
        onClick?.(event);
        hint.hide();
        context.select(value);
      }}
      {...hint.handlers}
      className={cn(
        "text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 data-[state=on]:text-foreground relative inline-grid size-8 place-items-center rounded-[10px] outline-none transition-colors duration-300 ease-out focus-visible:ring-[3px] @max-sm/prompt-input:size-7 [&_svg]:size-[17px] @max-sm/prompt-input:[&_svg]:size-4",
        className
      )}
      {...props}
    >
      {checked && (
        <motion.span
          layoutId={context.pillId}
          transition={PILL}
          style={{ borderRadius: 10 }}
          className="bg-card absolute inset-0 rounded-[10px] shadow-[0_1px_2px_rgb(0_0_0/0.1)] dark:bg-neutral-800 dark:shadow-none"
        />
      )}
      <motion.span
        initial={false}
        animate={
          checked ? { rotate: [0, -14, 8, 0], scale: 1 } : { scale: 0.92 }
        }
        transition={checked ? { duration: 0.45 } : SPRING}
        className="relative z-10 grid place-items-center"
      >
        {children}
      </motion.span>
      <Hint shown={hint.shown} label={label} />
    </motion.button>
  );
};

interface PromptInputModelOption {
  value: string;
  label: string;
  /** Heading the model is listed under, e.g. "Latest". */
  group?: string;
  /** Shown in the footer while the model is highlighted. */
  description?: string;
  icon?: React.ReactNode;
  /** Context window shown in the footer, e.g. "200K". */
  context?: string;
  /** Capability tags shown in the footer, e.g. ["Vision"]. */
  tags?: string[];
}

const MENU: Variants = {
  hidden: { filter: "blur(4px)", opacity: 0, scale: 0.96 },
  visible: { filter: "blur(0px)", opacity: 1, scale: 1 },
};

const groupModels = (models: PromptInputModelOption[]) => {
  const groups: { name?: string; models: PromptInputModelOption[] }[] = [];
  for (const model of models) {
    const last = groups.at(-1);
    if (last && last.name === model.group) {
      last.models.push(model);
    } else {
      groups.push({ models: [model], name: model.group });
    }
  }
  return groups;
};

const ModelFooter = ({ model }: { model?: PromptInputModelOption }) => {
  if (!model || (!model.description && !model.context && !model.tags?.length)) {
    return null;
  }
  return (
    <div className="border-border/60 flex flex-col gap-2 border-t px-3 py-2.5 text-xs">
      {model.description && (
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={model.value}
            initial={{ filter: "blur(2px)", opacity: 0 }}
            animate={{ filter: "blur(0px)", opacity: 1 }}
            exit={{ filter: "blur(2px)", opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="text-foreground/90 truncate font-medium"
          >
            {model.description}
          </motion.p>
        </AnimatePresence>
      )}
      <div className="text-muted-foreground flex items-center gap-1.5">
        {model.context && (
          <span className="mr-auto tabular-nums">{model.context} context</span>
        )}
        {model.tags?.map((tag) => (
          <span
            key={tag}
            className="bg-muted rounded-md px-1.5 py-0.5 text-[11px] font-medium dark:bg-white/[0.06]"
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
};

const ModelOption = ({
  model,
  id,
  selected,
  active,
  onActivate,
  onPick,
}: {
  model: PromptInputModelOption;
  id: string;
  selected: boolean;
  active: boolean;
  onActivate: () => void;
  onPick: () => void;
}) => (
  <div
    id={id}
    role="option"
    aria-selected={selected}
    data-active={active || undefined}
    onPointerMove={() => {
      if (!active) {
        onActivate();
      }
    }}
    onPointerDown={(event) => event.preventDefault()}
    onClick={onPick}
    className="data-[active]:bg-muted flex h-9 cursor-default items-center gap-2.5 rounded-lg px-2.5 text-sm select-none dark:data-[active]:bg-white/[0.06] [&_svg]:size-4"
  >
    {model.icon && (
      <span className="text-foreground/80 grid shrink-0 place-items-center">
        {model.icon}
      </span>
    )}
    <span className="min-w-0 flex-1 truncate font-medium">{model.label}</span>
    {selected && (
      <motion.span
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={POP}
        className="text-foreground grid place-items-center"
      >
        <CheckIcon />
      </motion.span>
    )}
  </div>
);

type PromptInputModelSelectProps = Omit<
  React.ComponentProps<"div">,
  "onChange"
> & {
  models: PromptInputModelOption[];
  value: string;
  onValueChange: (value: string) => void;
  /** Opens the menu above or below the trigger; "auto" picks the side with more room. */
  side?: "top" | "bottom" | "auto";
  label?: string;
  searchPlaceholder?: string;
  emptyText?: string;
};

const PromptInputModelSelect = ({
  models,
  value,
  onValueChange,
  side = "auto",
  label = "Model",
  searchPlaceholder = "Search models",
  emptyText = "No models found",
  className,
  ...props
}: PromptInputModelSelectProps) => {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(value);
  const [placement, setPlacement] = React.useState<"top" | "bottom">("top");
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const baseId = React.useId();
  const listId = `${baseId}-list`;
  const optionId = (model: string) => `${baseId}-option-${model}`;
  const current = models.find((model) => model.value === value) ?? models[0];

  const search = query.trim().toLowerCase();
  const visible = search
    ? models.filter((model) =>
        `${model.label} ${model.group ?? ""}`.toLowerCase().includes(search)
      )
    : models;
  const groups = groupModels(visible);
  const highlighted =
    visible.find((model) => model.value === active) ?? visible[0];

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  React.useEffect(() => {
    if (open) {
      searchRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  React.useEffect(() => {
    if (open) {
      const list = listRef.current;
      const row = list?.querySelector<HTMLElement>("[data-active]");
      if (list && row) {
        if (row.offsetTop < list.scrollTop) {
          list.scrollTop = row.offsetTop - 4;
        } else if (
          row.offsetTop + row.offsetHeight >
          list.scrollTop + list.clientHeight
        ) {
          list.scrollTop =
            row.offsetTop + row.offsetHeight - list.clientHeight + 4;
        }
      }
    }
  });

  const show = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (side === "auto" && rect) {
      setPlacement(
        rect.top > window.innerHeight - rect.bottom ? "top" : "bottom"
      );
    } else if (side !== "auto") {
      setPlacement(side);
    }
    setQuery("");
    setActive(value);
    setOpen(true);
  };

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) {
      triggerRef.current?.focus();
    }
  };

  const pick = (next: string) => {
    if (next !== value) {
      onValueChange(next);
    }
    close(true);
  };

  const move = (step: number) => {
    if (visible.length === 0) {
      return;
    }
    const index = highlighted ? visible.indexOf(highlighted) : -1;
    const next = visible[(index + step + visible.length) % visible.length];
    if (next) {
      setActive(next.value);
    }
  };

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (highlighted) {
        pick(highlighted.value);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") {
      close(false);
    }
  };

  return (
    <div
      ref={rootRef}
      data-slot="prompt-input-model"
      className={cn("relative shrink-0", className)}
      {...props}
    >
      <motion.button
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${current?.label ?? ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        whileTap={{ scale: 0.96 }}
        transition={POP}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            show();
          }
        }}
        className="bg-card ring-border/70 hover:bg-muted/40 focus-visible:ring-ring/50 inline-flex h-9 items-center gap-2 rounded-xl pr-2.5 pl-3 text-sm font-medium @max-sm/prompt-input:h-8 @max-sm/prompt-input:gap-1 @max-sm/prompt-input:pr-1.5 @max-sm/prompt-input:pl-2 @max-[16rem]/prompt-input:pr-1 @max-[16rem]/prompt-input:pl-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 outline-none transition-colors focus-visible:ring-[3px] dark:bg-neutral-900 [&_svg]:size-4"
      >
        {current?.icon && (
          <span className="text-foreground/80 grid place-items-center">
            {current.icon}
          </span>
        )}
        <span className="relative inline-grid overflow-hidden @max-sm/prompt-input:hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={current?.value}
              initial={{ filter: "blur(2px)", opacity: 0, y: 10 }}
              animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
              exit={{ filter: "blur(2px)", opacity: 0, y: -10 }}
              transition={SPRING}
              className="col-start-1 row-start-1 whitespace-nowrap"
            >
              {current?.label}
            </motion.span>
          </AnimatePresence>
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={SPRING}
          className="text-muted-foreground grid place-items-center"
        >
          <ChevronDownIcon />
        </motion.span>
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={label}
            variants={MENU}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={SPRING}
            className={cn(
              "bg-popover ring-border/70 absolute left-0 z-50 flex w-72 flex-col overflow-hidden rounded-2xl shadow-[0_12px_32px_-8px_rgb(0_0_0/0.2),0_2px_6px_rgb(0_0_0/0.06)] ring-1 dark:bg-neutral-900",
              placement === "top"
                ? "bottom-full mb-2 origin-bottom-left"
                : "top-full mt-2 origin-top-left"
            )}
          >
            <div className="border-border/60 flex h-11 items-center gap-2 border-b px-3">
              <SearchIcon
                aria-hidden="true"
                className="text-muted-foreground size-4 shrink-0"
              />
              <input
                ref={searchRef}
                role="combobox"
                aria-label={searchPlaceholder}
                aria-expanded
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={
                  highlighted ? optionId(highlighted.value) : undefined
                }
                value={query}
                placeholder={searchPlaceholder}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onSearchKeyDown}
                className="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </div>
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={label}
              className="relative max-h-56 overflow-y-auto overscroll-contain p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {visible.length === 0 && (
                <p className="text-muted-foreground px-3 py-6 text-center text-sm">
                  {emptyText}
                </p>
              )}
              {groups.map((group, index) => (
                <div
                  key={`${group.name ?? ""}-${index}`}
                  role="group"
                  aria-label={group.name}
                >
                  {group.name && (
                    <p
                      aria-hidden="true"
                      className="text-muted-foreground px-2.5 pt-2 pb-1 text-xs font-medium"
                    >
                      {group.name}
                    </p>
                  )}
                  {group.models.map((model) => (
                    <ModelOption
                      key={model.value}
                      model={model}
                      id={optionId(model.value)}
                      selected={model.value === value}
                      active={model.value === highlighted?.value}
                      onActivate={() => setActive(model.value)}
                      onPick={() => pick(model.value)}
                    />
                  ))}
                </div>
              ))}
            </div>
            <ModelFooter model={highlighted} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const PromptInputSubmit = ({
  className,
  onClick,
  ...props
}: HTMLMotionProps<"button">) => {
  const { canSubmit, loading, onStop, sent } = usePromptInput();
  const stoppable = loading && onStop !== undefined;
  return (
    <motion.button
      type={loading ? "button" : "submit"}
      data-slot="prompt-input-submit"
      aria-label={loading ? "Stop" : "Send"}
      disabled={loading ? !stoppable : !canSubmit}
      whileTap={{ scale: 0.9 }}
      transition={POP}
      onClick={(event) => {
        onClick?.(event);
        if (loading && !event.defaultPrevented) {
          onStop?.();
        }
      }}
      className={cn(
        "bg-foreground text-background focus-visible:ring-ring/50 disabled:bg-muted disabled:text-muted-foreground/60 relative ml-auto inline-grid size-9 shrink-0 place-items-center overflow-hidden rounded-full @max-sm/prompt-input:size-8 outline-none transition-colors focus-visible:ring-[3px] disabled:cursor-not-allowed dark:disabled:bg-white/[0.06] [&_svg]:size-[18px]",
        loading && "disabled:bg-foreground disabled:text-background",
        className
      )}
      {...props}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {loading ? (
          <motion.span
            key="stop"
            initial={{ opacity: 0, rotate: -90, scale: 0.4 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 90, scale: 0.4 }}
            transition={POP}
            className="col-start-1 row-start-1 grid place-items-center"
          >
            <span className="size-3 rounded-[3px] bg-current" />
          </motion.span>
        ) : (
          <motion.span
            key={`send-${sent}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={SPRING}
            className="col-start-1 row-start-1 grid place-items-center"
          >
            <ArrowUpIcon strokeWidth={2.25} />
          </motion.span>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {loading && (
          <motion.svg
            key="spinner"
            aria-hidden="true"
            viewBox="0 0 36 36"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, rotate: 360 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.2 },
              rotate: {
                duration: 1,
                ease: "linear",
                repeat: Number.POSITIVE_INFINITY,
              },
            }}
            className="pointer-events-none absolute inset-0 size-full"
          >
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="22 100"
            />
          </motion.svg>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

const ScrollContext = React.createContext<React.RefObject<boolean> | null>(
  null
);

const useScrollFade = (ref: React.RefObject<HTMLElement | null>) => {
  const [fade, setFade] = React.useState({ end: false, start: false });
  React.useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const update = () => {
      const max = element.scrollWidth - element.clientWidth;
      const start = element.scrollLeft > 1;
      const end = element.scrollLeft < max - 1;
      setFade((was) =>
        was.start === start && was.end === end ? was : { end, start }
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    for (const child of element.children) {
      observer.observe(child);
    }
    const mutations = new MutationObserver(() => {
      for (const child of element.children) {
        observer.observe(child);
      }
      update();
    });
    mutations.observe(element, { childList: true });
    element.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, [ref]);
  const edge = 28;
  return `linear-gradient(to right, transparent 0, #000 ${fade.start ? edge : 0}px, #000 calc(100% - ${fade.end ? edge : 0}px), transparent 100%)`;
};

type PromptInputAttachmentsProps = React.ComponentProps<"ul"> & {
  label?: string;
};

const AttachmentsScroller = ({
  label,
  className,
  children,
  style,
  ...props
}: PromptInputAttachmentsProps) => {
  const ref = React.useRef<HTMLUListElement>(null);
  const mounted = React.useRef(false);
  const mask = useScrollFade(ref);
  React.useEffect(() => {
    mounted.current = true;
  }, []);
  return (
    <ScrollContext value={mounted}>
      <ul
        ref={ref}
        aria-label={label}
        data-slot="prompt-input-attachments"
        style={{ WebkitMaskImage: mask, maskImage: mask, ...style }}
        className={cn(
          "flex overflow-x-auto overscroll-x-contain px-1.5 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          className
        )}
        {...props}
      >
        <AnimatePresence initial={false}>{children}</AnimatePresence>
      </ul>
    </ScrollContext>
  );
};

const PromptInputAttachments = ({
  label = "Attachments",
  className,
  children,
  ...props
}: PromptInputAttachmentsProps) => {
  const count = React.Children.toArray(children).length;
  return (
    <AnimatePresence initial={false}>
      {count > 0 && (
        <motion.div
          key="attachments"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={COLLAPSE}
          className="shrink-0 overflow-hidden"
        >
          <AttachmentsScroller label={label} className={className} {...props}>
            {children}
          </AttachmentsScroller>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const PromptInputItem = ({
  className,
  children,
  onAnimationComplete,
  ...props
}: Omit<HTMLMotionProps<"li">, "children"> & {
  children?: React.ReactNode;
}) => {
  const ref = React.useRef<HTMLLIElement>(null);
  const mounted = React.use(ScrollContext);
  const added = React.useRef(mounted?.current ?? false);
  const present = useIsPresent();
  return (
    <motion.li
      ref={ref}
      data-slot="prompt-input-item"
      data-exiting={present ? undefined : ""}
      initial={{ opacity: 0, width: 0 }}
      animate={{ opacity: 1, width: "auto" }}
      exit={{ opacity: 0, width: 0 }}
      transition={COLLAPSE}
      onAnimationComplete={(definition) => {
        onAnimationComplete?.(definition);
        if (present && added.current) {
          added.current = false;
          ref.current?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "nearest",
          });
        }
      }}
      className="shrink-0 overflow-hidden"
      {...props}
    >
      <div className={cn("py-1.5 pr-2", className)}>{children}</div>
    </motion.li>
  );
};

const usePromptInputRemove = (onRemove?: () => void) => {
  const { textareaRef } = usePromptInput();
  return (event: React.MouseEvent<HTMLElement>) => {
    const item = event.currentTarget.closest<HTMLElement>(
      '[data-slot="prompt-input-item"]'
    );
    const list = item?.parentElement;
    const buttons = [
      ...(list?.querySelectorAll<HTMLElement>(
        '[data-slot="prompt-input-item"]:not([data-exiting]) [data-remove]'
      ) ?? []),
    ];
    const index = buttons.indexOf(event.currentTarget);
    const next = buttons[index + 1] ?? buttons[index - 1];
    if (next && next !== event.currentTarget) {
      next.focus();
    } else {
      textareaRef.current?.focus();
    }
    onRemove?.();
  };
};

type PromptInputAttachmentProps = Omit<HTMLMotionProps<"li">, "children"> & {
  name: string;
  icon?: React.ReactNode;
  onRemove?: () => void;
};

const PromptInputAttachment = ({
  name,
  icon,
  onRemove,
  className,
  ...props
}: PromptInputAttachmentProps) => {
  const remove = usePromptInputRemove(onRemove);
  return (
    <PromptInputItem {...props}>
      <motion.div
        data-slot="prompt-input-attachment"
        initial={{ filter: "blur(4px)", scale: 0.8 }}
        animate={{ filter: "blur(0px)", scale: 1 }}
        exit={{ filter: "blur(4px)", scale: 0.8 }}
        transition={SPRING}
        className={cn(
          "bg-card flex h-9 items-center gap-2 rounded-xl pr-1 pl-2 text-sm font-medium @max-sm/prompt-input:h-8 @max-sm/prompt-input:gap-1.5 @max-sm/prompt-input:text-xs shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:bg-background dark:shadow-none",
          !onRemove && "pr-3",
          className
        )}
      >
        {icon && (
          <span className="grid size-5 shrink-0 place-items-center [&_img]:size-5 [&_img]:rounded-[5px] [&_img]:object-cover [&_svg]:size-4">
            {icon}
          </span>
        )}
        <span className="max-w-44 truncate @max-sm/prompt-input:max-w-28">
          {name}
        </span>
        {onRemove && (
          <motion.button
            type="button"
            data-remove=""
            aria-label={`Remove ${name}`}
            whileTap={{ scale: 0.85 }}
            transition={POP}
            onClick={remove}
            className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 grid size-7 place-items-center rounded-lg outline-none transition-colors focus-visible:ring-[3px] dark:hover:bg-white/[0.06]"
          >
            <XIcon className="size-4" />
          </motion.button>
        )}
      </motion.div>
    </PromptInputItem>
  );
};

export {
  PromptInput,
  PromptInputAttachment,
  PromptInputAttachments,
  PromptInputBody,
  PromptInputButton,
  PromptInputFileButton,
  PromptInputItem,
  PromptInputModelSelect,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTool,
  PromptInputToolbar,
  PromptInputTools,
  usePromptInput,
  usePromptInputRemove,
};
export type { PromptInputModelOption, PromptInputProps };
