"use client";

import { ChevronsUpDown } from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const MORPH = { bounce: 0.12, duration: 0.42, type: "spring" } as const;
const RADIUS = 8;

interface SelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

const SelectLabel = ({
  option,
  layoutId,
}: {
  option: SelectOption;
  layoutId?: string;
}) => (
  <motion.span
    layoutId={layoutId}
    layout={layoutId ? "position" : undefined}
    transition={MORPH}
    className="relative flex min-w-0 items-center gap-2"
  >
    {option.icon}
    <span className="truncate">{option.label}</span>
  </motion.span>
);

const Select = ({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  placeholder = "Select…",
  name: inputName,
  form,
  disabled = false,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"
> & {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  form?: string;
  disabled?: boolean;
}) => {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const [open, setOpenState] = React.useState(false);
  const [active, setActiveState] = React.useState(0);
  const activeRef = React.useRef(0);
  const openRef = React.useRef(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const typed = React.useRef({ at: 0, text: "" });
  const id = React.useId();
  const selected = options.find((option) => option.value === value);
  const optionId = (index: number) => `${id}-option-${index}`;

  const setActive = (index: number) => {
    activeRef.current = index;
    setActiveState(index);
  };

  const enabled = React.useCallback(
    (index: number) => options[index] && !options[index].disabled,
    [options]
  );

  const setOpen = React.useCallback((next: boolean) => {
    if (openRef.current === next) {
      return;
    }
    openRef.current = next;
    setOpenState(next);
  }, []);

  const choose = (next: string) => {
    setOpen(false);
    if (next !== value) {
      setUncontrolled(next);
      onValueChange?.(next);
    }
  };

  const show = () => {
    if (disabled) {
      return;
    }
    const index = options.findIndex((option) => option.value === value);
    setActive(index === -1 ? options.findIndex((_, i) => enabled(i)) : index);
    setOpen(true);
  };

  React.useLayoutEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open, setOpen]);

  React.useLayoutEffect(() => {
    if (open) {
      listRef.current
        ?.querySelector(`#${CSS.escape(optionId(active))}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  });

  const previous = React.useRef(open);
  React.useLayoutEffect(() => {
    if (previous.current === open) {
      return;
    }
    previous.current = open;
    if (open) {
      listRef.current?.focus({ preventScroll: true });
    } else if (
      !document.activeElement ||
      document.activeElement === document.body ||
      listRef.current?.contains(document.activeElement)
    ) {
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (listRef.current && event.composedPath().includes(listRef.current)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, setOpen]);

  const move = (from: number, step: number) => {
    for (let offset = 1; offset <= options.length; offset += 1) {
      const index = (from + step * offset + options.length) % options.length;
      if (enabled(index)) {
        return index;
      }
    }
    return from;
  };

  const commit = () => {
    const option = options[activeRef.current];
    if (option && !option.disabled) {
      choose(option.value);
    }
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      " ": commit,
      ArrowDown: () => setActive(move(activeRef.current, 1)),
      ArrowUp: () => setActive(move(activeRef.current, -1)),
      End: () => setActive(move(0, -1)),
      Enter: commit,
      Escape: () => setOpen(false),
      Home: () => setActive(move(options.length - 1, 1)),
    };
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
      return;
    }
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
      const now = Date.now();
      const text =
        (now - typed.current.at < 600 ? typed.current.text : "") +
        event.key.toLowerCase();
      typed.current = { at: now, text };
      const match = options.findIndex(
        (option, index) =>
          enabled(index) && option.label.toLowerCase().startsWith(text)
      );
      if (match !== -1) {
        setActive(match);
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user" transition={MORPH}>
      <LayoutGroup id={id}>
        <div
          data-slot="select"
          data-state={open ? "open" : "closed"}
          className={cn("relative w-56", className)}
          {...props}
        >
          <button
            ref={triggerRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? `${id}-list` : undefined}
            id={`${id}-trigger`}
            aria-label={ariaLabel}
            aria-labelledby={
              ariaLabelledBy ? `${ariaLabelledBy} ${id}-trigger` : undefined
            }
            disabled={disabled}
            data-state={open ? "open" : "closed"}
            data-slot="select-trigger"
            onClick={show}
            onKeyDown={(event) => {
              if (["ArrowDown", "ArrowUp"].includes(event.key)) {
                event.preventDefault();
                show();
              }
            }}
            className="group text-popover-foreground focus-visible:ring-ring/50 relative flex h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 text-sm outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            {open ? null : (
              <motion.span
                aria-hidden="true"
                layoutId="surface"
                style={{ borderRadius: RADIUS }}
                className="bg-popover ring-border/60 group-hover:bg-muted/60 absolute inset-0 ring-1 transition-colors dark:ring-white/[0.08]"
              />
            )}
            {selected && !open ? (
              <SelectLabel
                option={selected}
                layoutId={`label-${selected.value}`}
              />
            ) : (
              <span
                className={cn(
                  "relative flex min-w-0 items-center gap-2",
                  !selected && "text-muted-foreground",
                  open && "invisible"
                )}
              >
                {selected?.icon}
                <span className="truncate">
                  {selected?.label ?? placeholder}
                </span>
              </span>
            )}
            <ChevronsUpDown
              className={cn(
                "text-muted-foreground relative",
                open && "invisible"
              )}
              aria-hidden
            />
          </button>
          <AnimatePresence>
            {open ? (
              <motion.div
                ref={listRef}
                id={`${id}-list`}
                role="listbox"
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledBy}
                aria-activedescendant={optionId(active)}
                tabIndex={-1}
                data-slot="select-content"
                layoutId="surface"
                style={{ borderRadius: RADIUS }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                onKeyDown={handleListKeyDown}
                onBlur={(event) => {
                  if (
                    event.relatedTarget instanceof Node &&
                    !event.currentTarget.contains(event.relatedTarget)
                  ) {
                    setOpen(false);
                  }
                }}
                className="bg-popover text-popover-foreground ring-border/60 absolute start-0 top-0 z-50 flex max-h-72 w-full min-w-max flex-col overflow-x-hidden overflow-y-auto overscroll-contain p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-sm shadow-[0_8px_30px_-12px_rgb(0_0_0/0.15)] ring-1 outline-none dark:ring-white/[0.08]"
              >
                {options.map((option, index) => {
                  const isSelected = option.value === value;
                  return (
                    <motion.div
                      key={option.value}
                      id={optionId(index)}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={option.disabled || undefined}
                      data-active={index === active ? "" : undefined}
                      data-slot="select-item"
                      initial={isSelected ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: 0.04 + index * 0.02,
                        duration: 0.18,
                        ease: "easeOut",
                      }}
                      onPointerMove={() => {
                        if (!option.disabled && index !== active) {
                          setActive(index);
                        }
                      }}
                      onClick={() => {
                        if (!option.disabled) {
                          choose(option.value);
                        }
                      }}
                      className="aria-selected:font-medium relative z-10 data-[active]:z-0 flex h-8 shrink-0 cursor-pointer items-center justify-between gap-3 rounded-md px-2 select-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
                    >
                      {index === active ? (
                        <motion.span
                          aria-hidden="true"
                          layoutId="highlight"
                          transition={{
                            bounce: 0,
                            duration: 0.2,
                            type: "spring",
                          }}
                          className="bg-muted absolute inset-0 rounded-md"
                        />
                      ) : null}
                      <SelectLabel
                        option={option}
                        layoutId={`label-${option.value}`}
                      />
                    </motion.div>
                  );
                })}
              </motion.div>
            ) : null}
          </AnimatePresence>
          {inputName ? (
            <input
              type="hidden"
              name={inputName}
              form={form}
              value={value ?? ""}
              disabled={disabled}
            />
          ) : null}
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
};

export { Select };
export type { SelectOption };
