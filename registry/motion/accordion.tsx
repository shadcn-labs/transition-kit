"use client";

import { ChevronDownIcon } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const EXPAND = { bounce: 0.1, duration: 0.42, type: "spring" } as const;

type Update = (open: string[]) => string[];

interface AccordionContextValue {
  value: string[];
  id: string;
  rootRef: React.RefObject<HTMLDivElement | null>;
  toggle: (item: string) => void;
  reveal: (item: string) => void;
}

const AccordionContext = React.createContext<AccordionContextValue | null>(
  null
);

const useAccordion = () => {
  const context = React.useContext(AccordionContext);
  if (!context) {
    throw new Error("Accordion parts must be used within <Accordion>.");
  }
  return context;
};

interface AccordionItemContextValue {
  value: string;
  open: boolean;
  disabled: boolean;
}

const AccordionItemContext =
  React.createContext<AccordionItemContextValue | null>(null);

const useAccordionItem = () => {
  const context = React.useContext(AccordionItemContext);
  if (!context) {
    throw new Error(
      "AccordionTrigger and AccordionContent must be used within <AccordionItem>."
    );
  }
  return context;
};

interface AccordionSingleProps {
  type: "single";
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Lets the open item close, leaving none open. */
  collapsible?: boolean;
}

interface AccordionMultipleProps {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  collapsible?: never;
}

type AccordionProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "value"
> &
  (AccordionSingleProps | AccordionMultipleProps);

const toItems = (value: string | string[] | undefined) => {
  if (value === undefined) {
    return;
  }
  if (Array.isArray(value)) {
    return value;
  }
  return value ? [value] : [];
};

const Accordion = ({
  type,
  value: valueProp,
  defaultValue,
  onValueChange,
  collapsible = false,
  className,
  ...props
}: AccordionProps) => {
  const [uncontrolled, setUncontrolled] = React.useState<string[]>(
    () => toItems(defaultValue) ?? []
  );
  const rootRef = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const controlled = toItems(valueProp);
  const value = controlled ?? uncontrolled;

  const valueRef = React.useRef(value);
  React.useLayoutEffect(() => {
    valueRef.current = value;
  });

  const commit = React.useCallback(
    (update: Update) => {
      const next = update(valueRef.current);
      if (next === valueRef.current) {
        return;
      }
      valueRef.current = next;
      setUncontrolled(next);
      if (type === "single") {
        onValueChange?.(next[0] ?? "");
      } else {
        onValueChange?.(next);
      }
    },
    [type, onValueChange]
  );

  const toggle = React.useCallback(
    (item: string) =>
      commit((open) => {
        if (!open.includes(item)) {
          return type === "single" ? [item] : [...open, item];
        }
        if (type === "single" && !collapsible) {
          return open;
        }
        return open.filter((openItem) => openItem !== item);
      }),
    [commit, type, collapsible]
  );

  const reveal = React.useCallback(
    (item: string) =>
      commit((open) => {
        if (open.includes(item)) {
          return open;
        }
        return type === "single" ? [item] : [...open, item];
      }),
    [commit, type]
  );

  const context = React.useMemo(
    () => ({ id, reveal, rootRef, toggle, value }),
    [id, reveal, toggle, value]
  );

  return (
    <MotionConfig reducedMotion="user" transition={EXPAND}>
      <AccordionContext.Provider value={context}>
        <div
          ref={rootRef}
          data-slot="accordion"
          className={cn("w-full", className)}
          {...props}
        />
      </AccordionContext.Provider>
    </MotionConfig>
  );
};

const AccordionItem = ({
  value,
  disabled = false,
  className,
  ...props
}: React.ComponentProps<"div"> & { value: string; disabled?: boolean }) => {
  const { value: open } = useAccordion();
  const isOpen = open.includes(value);
  const context = React.useMemo(
    () => ({ disabled, open: isOpen, value }),
    [disabled, isOpen, value]
  );

  return (
    <AccordionItemContext.Provider value={context}>
      <div
        data-slot="accordion-item"
        data-state={isOpen ? "open" : "closed"}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          "border-border/60 border-t first:border-t-0 dark:border-white/[0.06]",
          className
        )}
        {...props}
      />
    </AccordionItemContext.Provider>
  );
};

const AccordionTrigger = ({
  className,
  children,
  onClick,
  onKeyDown,
  ...props
}: React.ComponentProps<"button">) => {
  const { id, rootRef, toggle } = useAccordion();
  const { disabled, open, value } = useAccordionItem();

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) {
      return;
    }
    const root = rootRef.current;
    const triggers = [
      ...(root?.querySelectorAll<HTMLButtonElement>(
        '[data-slot="accordion-trigger"]:not([disabled])'
      ) ?? []),
    ].filter((trigger) => trigger.closest('[data-slot="accordion"]') === root);
    const index = triggers.indexOf(event.currentTarget);
    const target = {
      ArrowDown: triggers[(index + 1) % triggers.length],
      ArrowUp: triggers[(index - 1 + triggers.length) % triggers.length],
      End: triggers.at(-1),
      Home: triggers[0],
    }[event.key];
    if (!target) {
      return;
    }
    event.preventDefault();
    target.focus();
  };

  return (
    <h3 data-slot="accordion-header" className="flex">
      <button
        type="button"
        id={`${id}-trigger-${value}`}
        aria-expanded={open}
        aria-controls={`${id}-content-${value}`}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        data-state={open ? "open" : "closed"}
        data-slot="accordion-trigger"
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) {
            toggle(value);
          }
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          "hover:text-foreground/80 focus-visible:ring-ring/50 flex flex-1 cursor-pointer items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        {...props}
      >
        {children}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          className="text-muted-foreground pointer-events-none mt-0.5 inline-flex shrink-0"
        >
          <ChevronDownIcon className="size-4" />
        </motion.span>
      </button>
    </h3>
  );
};

const AccordionContent = ({
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<"div">,
  "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"
>) => {
  const { id, reveal } = useAccordion();
  const { open, value } = useAccordionItem();
  const ref = React.useRef<HTMLDivElement>(null);
  const [settled, setSettled] = React.useState(!open);
  const hide = !open && settled;

  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    if (!hide) {
      element.removeAttribute("hidden");
      return;
    }
    if (!("onbeforematch" in (element as object))) {
      element.setAttribute("hidden", "");
      return;
    }
    element.setAttribute("hidden", "until-found");
    const handleBeforeMatch = () => reveal(value);
    element.addEventListener("beforematch", handleBeforeMatch);
    return () => element.removeEventListener("beforematch", handleBeforeMatch);
  }, [hide, reveal, value]);

  React.useLayoutEffect(() => {
    if (open) {
      setSettled(false);
    }
  }, [open]);

  return (
    <motion.div
      ref={ref}
      role="region"
      id={`${id}-content-${value}`}
      aria-labelledby={`${id}-trigger-${value}`}
      inert={!open}
      data-state={open ? "open" : "closed"}
      data-slot="accordion-content"
      initial={false}
      animate={
        open
          ? { filter: "blur(0px)", height: "auto", opacity: 1 }
          : { filter: "blur(2px)", height: 0, opacity: 0 }
      }
      onAnimationComplete={() => {
        if (!open) {
          setSettled(true);
        }
      }}
      className="overflow-hidden text-sm"
      {...props}
    >
      <motion.div
        initial={false}
        animate={{ y: open ? 0 : -6 }}
        className={cn("pt-0 pb-4", className)}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
