"use client";

import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const MORPH = { bounce: 0.14, duration: 0.5, type: "spring" } as const;
const RADIUS = { content: 12, trigger: 8 };

type Side = "top" | "bottom";
type Align = "start" | "center" | "end";

interface MorphingPopoverContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  id: string;
  titleId: string | undefined;
  setTitleId: (id: string | undefined) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
}

const MorphingPopoverContext =
  React.createContext<MorphingPopoverContextValue | null>(null);

const useMorphingPopoverContext = () => {
  const context = React.useContext(MorphingPopoverContext);
  if (!context) {
    throw new Error(
      "MorphingPopover parts must be used within <MorphingPopover>."
    );
  }
  return context;
};

const useMorphingPopover = () => {
  const { open, setOpen } = useMorphingPopoverContext();
  return { open, setOpen };
};

const fields =
  'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable="true"]';

const assignRef = <T,>(ref: React.Ref<T> | undefined, node: T | null) => {
  if (typeof ref === "function") {
    ref(node);
  } else if (ref) {
    ref.current = node;
  }
};

const MorphingPopover = ({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}) => {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const [titleId, setTitleId] = React.useState<string>();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const open = openProp ?? uncontrolled;
  const openRef = React.useRef(open);
  React.useLayoutEffect(() => {
    openRef.current = open;
  });

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openRef.current === next) {
        return;
      }
      openRef.current = next;
      setUncontrolled(next);
      onOpenChange?.(next);
    },
    [onOpenChange]
  );

  const previous = React.useRef(open);
  React.useEffect(() => {
    if (previous.current === open) {
      return;
    }
    previous.current = open;
    if (open) {
      const content = contentRef.current;
      const target =
        content?.querySelector<HTMLElement>("[data-autofocus]") ??
        content?.querySelector<HTMLElement>(fields) ??
        content;
      target?.focus({ preventScroll: true });
      return;
    }
    const active = document.activeElement;
    if (
      !active ||
      active === document.body ||
      contentRef.current?.contains(active)
    ) {
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const path = event.composedPath();
      if (
        (contentRef.current && path.includes(contentRef.current)) ||
        (triggerRef.current && path.includes(triggerRef.current))
      ) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, setOpen]);

  const context = React.useMemo(
    () => ({
      contentRef,
      id,
      open,
      setOpen,
      setTitleId,
      titleId,
      triggerRef,
    }),
    [id, open, setOpen, titleId]
  );

  return (
    <MotionConfig reducedMotion="user" transition={MORPH}>
      <LayoutGroup id={id}>
        <MorphingPopoverContext.Provider value={context}>
          <div
            data-slot="morphing-popover"
            data-state={open ? "open" : "closed"}
            className={cn("relative inline-flex align-top", className)}
            {...props}
          />
        </MorphingPopoverContext.Provider>
      </LayoutGroup>
    </MotionConfig>
  );
};

const MorphingPopoverTrigger = ({
  className,
  children,
  onClick,
  ref,
  ...props
}: React.ComponentProps<"button">) => {
  const { id, open, setOpen, triggerRef } = useMorphingPopoverContext();

  return (
    <button
      ref={(node) => {
        triggerRef.current = node;
        assignRef(ref, node);
      }}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={`${id}-content`}
      data-state={open ? "open" : "closed"}
      data-slot="morphing-popover-trigger"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          setOpen(true);
        }
      }}
      className={cn(
        "group text-popover-foreground focus-visible:ring-ring/50 relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-lg px-3 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-[3px] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {open ? null : (
        <motion.span
          aria-hidden="true"
          layoutId="surface"
          style={{ borderRadius: RADIUS.trigger }}
          className="bg-popover ring-border/60 group-hover:bg-accent absolute inset-0 ring-1 transition-colors dark:ring-white/[0.08]"
        />
      )}
      <motion.span
        layoutId={open ? undefined : "label"}
        layout={open ? undefined : "position"}
        data-slot="morphing-popover-label"
        className={cn(
          "relative inline-flex items-center gap-2",
          open && "invisible"
        )}
      >
        {children}
      </motion.span>
    </button>
  );
};

const MorphingPopoverContent = ({
  side = "bottom",
  align = "start",
  className,
  onKeyDown,
  onBlur,
  ref,
  ...props
}: Omit<
  React.ComponentProps<"div">,
  "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"
> & {
  /** `bottom` grows down from the trigger's top edge, `top` grows up from its bottom edge. */
  side?: Side;
  /** Which trigger edge the panel lines up with. */
  align?: Align;
}) => {
  const { contentRef, id, open, setOpen, titleId, triggerRef } =
    useMorphingPopoverContext();

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          ref={(node: HTMLDivElement | null) => {
            contentRef.current = node;
            assignRef(ref, node);
          }}
          id={`${id}-content`}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          data-state="open"
          data-side={side}
          data-align={align}
          data-slot="morphing-popover-content"
          layoutId="surface"
          style={{ borderRadius: RADIUS.content }}
          exit={{ opacity: 0, transition: { delay: 0.18, duration: 0.12 } }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.key === "Escape" && !event.defaultPrevented) {
              event.preventDefault();
              setOpen(false);
            }
          }}
          onBlur={(event) => {
            onBlur?.(event);
            const next = event.relatedTarget;
            if (
              next instanceof Node &&
              !event.currentTarget.contains(next) &&
              !triggerRef.current?.contains(next)
            ) {
              setOpen(false);
            }
          }}
          className={cn(
            "bg-popover text-popover-foreground ring-border/60 absolute z-50 flex w-72 flex-col gap-3 overflow-hidden p-3 text-sm shadow-[0_8px_30px_-12px_rgb(0_0_0/0.15)] ring-1 outline-none dark:ring-white/[0.08]",
            side === "top" ? "bottom-0" : "top-0",
            align === "start" && "start-0",
            align === "end" && "end-0",
            align === "center" && "left-1/2 -translate-x-1/2",
            className
          )}
          {...props}
        />
      ) : null}
    </AnimatePresence>
  );
};

const MorphingPopoverBody = ({
  className,
  ...props
}: Omit<
  React.ComponentProps<"div">,
  "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"
>) => (
  <motion.div
    data-slot="morphing-popover-body"
    layout="position"
    initial={{ filter: "blur(4px)", opacity: 0 }}
    animate={{
      filter: "blur(0px)",
      opacity: 1,
      transition: { delay: 0.12, duration: 0.25, ease: "easeOut" },
    }}
    exit={{ filter: "blur(4px)", opacity: 0, transition: { duration: 0.1 } }}
    className={cn("flex flex-col gap-3", className)}
    {...props}
  />
);

const MorphingPopoverTitle = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  const { id, setTitleId } = useMorphingPopoverContext();
  const titleId = `${id}-title`;

  React.useLayoutEffect(() => {
    setTitleId(titleId);
    return () => setTitleId(undefined);
  }, [titleId, setTitleId]);

  return (
    <div
      id={titleId}
      data-slot="morphing-popover-title"
      className={cn(
        "flex items-center text-sm leading-none font-medium [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <motion.span
        layoutId="label"
        layout="position"
        className="inline-flex items-center gap-2"
      >
        {children}
      </motion.span>
    </div>
  );
};

const MorphingPopoverClose = ({
  onClick,
  ...props
}: React.ComponentProps<"button">) => {
  const { setOpen } = useMorphingPopoverContext();
  return (
    <button
      type="button"
      data-slot="morphing-popover-close"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          setOpen(false);
        }
      }}
      {...props}
    />
  );
};

export {
  MorphingPopover,
  MorphingPopoverBody,
  MorphingPopoverClose,
  MorphingPopoverContent,
  MorphingPopoverTitle,
  MorphingPopoverTrigger,
  useMorphingPopover,
};
