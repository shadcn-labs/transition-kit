"use client";

import { ChevronRightIcon } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useIsPresent,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

const SPRING = { bounce: 0.2, duration: 0.35, type: "spring" } as const;
const EDGE_MARGIN = 8;
const TYPEAHEAD_RESET_MS = 500;
const LONG_PRESS_MS = 500;
const LONG_PRESS_TOLERANCE = 10;

interface ContextMenuItem {
  label: string;
  icon?: React.ReactNode;
  shortcut?: string;
  destructive?: boolean;
  onSelect?: () => void;
  items?: ContextMenuItem[];
}

const hasSubmenu = (item?: ContextMenuItem) => Boolean(item?.items?.length);

interface MenuListProps {
  items: ContextMenuItem[];
  label: string;
  depth: number;
  onClose: (restoreFocus?: boolean) => void;
  closingRef: { current: boolean };
  onExit?: () => void;
  focusFirst?: boolean;
  focusKey?: unknown;
}

const MenuList = ({
  items,
  label,
  depth,
  onClose,
  closingRef,
  onExit,
  focusFirst = false,
  focusKey,
}: MenuListProps) => {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [openSub, setOpenSub] = React.useState<{
    index: number;
    keyboard: boolean;
  } | null>(null);
  const [side, setSide] = React.useState({ flip: false, shift: 0, shiftX: 0 });
  const listRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const hoveredRef = React.useRef(false);
  const typeaheadRef = React.useRef<{ text: string; timer?: number }>({
    text: "",
  });
  const highlightId = React.useId();
  const isPresent = useIsPresent();

  React.useEffect(
    () => () => window.clearTimeout(typeaheadRef.current.timer),
    []
  );

  React.useLayoutEffect(() => {
    if (focusFirst) {
      itemRefs.current[0]?.focus({ preventScroll: true });
    } else if (depth === 0) {
      listRef.current?.focus({ preventScroll: true });
    }
  }, [depth, focusFirst, focusKey]);

  React.useLayoutEffect(() => {
    const panel = panelRef.current;
    const anchor = panel?.offsetParent;
    if (depth === 0 || !panel || !anchor) {
      return;
    }
    const { left, right, top } = anchor.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const width = panel.offsetWidth;
    const maxRight = viewportWidth - EDGE_MARGIN;
    const fitsRight = right + width <= maxRight;
    const fitsLeft = left - width >= EDGE_MARGIN;
    const overflowY = top + panel.offsetHeight - (viewportHeight - EDGE_MARGIN);
    setSide({
      flip: !fitsRight && fitsLeft,
      shift: overflowY > 0 ? -overflowY : 0,
      shiftX: fitsRight || fitsLeft ? 0 : maxRight - (right + width),
    });
  }, [depth]);

  const moveTo = (index: number) => {
    setOpenSub(null);
    itemRefs.current[index]?.focus();
  };

  const onTypeahead = (char: string, current: number) => {
    const state = typeaheadRef.current;
    window.clearTimeout(state.timer);
    state.text += char.toLowerCase();
    state.timer = window.setTimeout(() => {
      state.text = "";
    }, TYPEAHEAD_RESET_MS);

    const start = state.text.length === 1 ? current + 1 : Math.max(current, 0);
    for (let offset = 0; offset < items.length; offset += 1) {
      const index = (start + offset) % items.length;
      if (items[index].label.toLowerCase().startsWith(state.text)) {
        moveTo(index);
        return;
      }
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    hoveredRef.current = false;
    event.stopPropagation();
    const last = items.length - 1;
    const current = itemRefs.current.indexOf(
      document.activeElement as HTMLButtonElement
    );
    const target = {
      ArrowDown: current >= last ? 0 : current + 1,
      ArrowUp: current <= 0 ? last : current - 1,
      End: last,
      Home: 0,
    }[event.key];
    if (event.key === "Escape") {
      event.preventDefault();
      if (openSub) {
        setOpenSub(null);
      } else if (onExit) {
        onExit();
      } else {
        onClose(true);
      }
    } else if (event.key === "ArrowLeft" && onExit) {
      event.preventDefault();
      onExit();
    } else if (event.key === "ArrowRight" && hasSubmenu(items[current])) {
      event.preventDefault();
      setOpenSub({ index: current, keyboard: true });
    } else if (event.key === "Tab") {
      onClose();
    } else if (
      event.key.length === 1 &&
      event.key !== " " &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      onTypeahead(event.key, current);
    } else if (target !== undefined) {
      event.preventDefault();
      moveTo(target);
    }
  };

  const list = (
    <div
      ref={listRef}
      role="menu"
      tabIndex={-1}
      aria-label={label}
      data-slot="context-menu-content"
      onKeyDown={onKeyDown}
      onPointerLeave={(event) => {
        if (!hoveredRef.current) {
          return;
        }
        hoveredRef.current = false;
        setActiveIndex(null);
        setOpenSub(null);
        event.currentTarget.focus({ preventScroll: true });
      }}
      className={cn(
        "bg-popover text-popover-foreground min-w-44 rounded-lg border p-1 shadow-lg outline-none",
        !isPresent && "pointer-events-none"
      )}
    >
      {items.map((item, index) => {
        const hasSub = Boolean(item.items?.length);
        const subOpen = openSub?.index === index;
        return (
          <div key={item.label} role="none" className="relative">
            <button
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              aria-haspopup={hasSub ? "menu" : undefined}
              aria-expanded={hasSub ? subOpen : undefined}
              data-slot="context-menu-item"
              onPointerEnter={() => {
                hoveredRef.current = true;
                itemRefs.current[index]?.focus();
                setOpenSub(hasSub ? { index, keyboard: false } : null);
              }}
              onFocus={() => setActiveIndex(index)}
              onClick={(event) => {
                if (closingRef.current || !isPresent) {
                  return;
                }
                if (hasSub) {
                  setOpenSub({ index, keyboard: event.detail === 0 });
                } else {
                  item.onSelect?.();
                  onClose(true);
                }
              }}
              className={cn(
                "relative isolate flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none",
                item.destructive && "text-destructive"
              )}
            >
              {activeIndex === index && (
                <motion.span
                  layoutId={highlightId}
                  aria-hidden="true"
                  data-slot="context-menu-highlight"
                  className={cn(
                    "absolute inset-0 -z-10 rounded-md",
                    item.destructive ? "bg-destructive/10" : "bg-accent"
                  )}
                />
              )}
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
              {hasSub ? (
                <ChevronRightIcon
                  aria-hidden="true"
                  className="text-muted-foreground size-4"
                />
              ) : (
                item.shortcut && (
                  <kbd className="text-muted-foreground text-xs">
                    {item.shortcut}
                  </kbd>
                )
              )}
            </button>
            {hasSub && (
              <AnimatePresence>
                {subOpen && (
                  <MenuList
                    key="submenu"
                    items={item.items ?? []}
                    label={item.label}
                    depth={depth + 1}
                    focusFirst={openSub?.keyboard}
                    onClose={onClose}
                    closingRef={closingRef}
                    onExit={() => {
                      setOpenSub(null);
                      itemRefs.current[index]?.focus();
                    }}
                  />
                )}
              </AnimatePresence>
            )}
          </div>
        );
      })}
    </div>
  );

  if (depth === 0) {
    return list;
  }

  return (
    <motion.div
      ref={panelRef}
      data-slot="context-menu-submenu"
      style={{
        left: side.flip ? undefined : "100%",
        marginLeft: side.shiftX,
        right: side.flip ? "100%" : undefined,
        top: side.shift - 5,
        transformOrigin: side.flip ? "right top" : "left top",
      }}
      initial={{ opacity: 0, scale: 0.96, x: -8 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.96, x: side.flip ? 8 : -8 }}
      className="absolute z-10"
    >
      {list}
    </motion.div>
  );
};

type ContextMenuProps = React.ComponentProps<"div"> & {
  items: ContextMenuItem[];
  label?: string;
};

const ContextMenu = ({
  items,
  label = "Actions",
  children,
  className,
  onContextMenu,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...props
}: ContextMenuProps) => {
  const [point, setPoint] = React.useState<{ x: number; y: number } | null>(
    null
  );
  const [placement, setPlacement] = React.useState<{
    left: number;
    top: number;
    origin: string;
  } | null>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const returnFocusRef = React.useRef<HTMLElement | null>(null);
  const closingRef = React.useRef(false);
  const longPressRef = React.useRef<{ x: number; y: number; timer?: number }>({
    x: 0,
    y: 0,
  });

  const close = React.useCallback((restoreFocus = false) => {
    closingRef.current = true;
    setPoint(null);
    if (restoreFocus) {
      returnFocusRef.current?.focus();
    }
  }, []);

  const cancelLongPress = React.useCallback(() => {
    window.clearTimeout(longPressRef.current.timer);
  }, []);

  React.useEffect(
    () => () => window.clearTimeout(longPressRef.current.timer),
    []
  );

  const openAt = (x: number, y: number, trigger: HTMLElement) => {
    closingRef.current = false;
    returnFocusRef.current =
      trigger.tabIndex >= 0
        ? trigger
        : (document.activeElement as HTMLElement | null);
    setPlacement(null);
    setPoint({ x, y });
  };

  React.useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!point || !menu) {
      return;
    }
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const flipX = point.x + width > viewportWidth - EDGE_MARGIN;
    const flipY = point.y + height > viewportHeight - EDGE_MARGIN;
    setPlacement({
      left: Math.max(EDGE_MARGIN, flipX ? point.x - width : point.x),
      origin: `${flipX ? "right" : "left"} ${flipY ? "bottom" : "top"}`,
      top: Math.max(EDGE_MARGIN, flipY ? point.y - height : point.y),
    });
  }, [point]);

  React.useEffect(() => {
    if (!point) {
      return;
    }
    const onDocumentPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        close();
      }
    };
    document.addEventListener("pointerdown", onDocumentPointerDown);
    return () =>
      document.removeEventListener("pointerdown", onDocumentPointerDown);
  }, [close, point]);

  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        data-slot="context-menu"
        className={cn("relative [-webkit-touch-callout:none]", className)}
        {...props}
        onContextMenu={(event) => {
          onContextMenu?.(event);
          if (event.defaultPrevented) {
            return;
          }
          event.preventDefault();
          if (menuRef.current?.contains(event.target as Node)) {
            return;
          }
          openAt(event.clientX, event.clientY, event.currentTarget);
        }}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (
            event.pointerType !== "touch" ||
            menuRef.current?.contains(event.target as Node)
          ) {
            return;
          }
          const { clientX: x, clientY: y, currentTarget: trigger } = event;
          window.clearTimeout(longPressRef.current.timer);
          longPressRef.current = {
            timer: window.setTimeout(
              () => openAt(x, y, trigger),
              LONG_PRESS_MS
            ),
            x,
            y,
          };
        }}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          const { x, y } = longPressRef.current;
          if (
            Math.hypot(event.clientX - x, event.clientY - y) >
            LONG_PRESS_TOLERANCE
          ) {
            cancelLongPress();
          }
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          cancelLongPress();
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          cancelLongPress();
        }}
      >
        {children}
        <AnimatePresence>
          {point && (
            <motion.div
              ref={menuRef}
              style={{
                left: placement?.left ?? point.x,
                top: placement?.top ?? point.y,
                transformOrigin: placement?.origin,
              }}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="fixed z-50"
            >
              <MenuList
                items={items}
                label={label}
                depth={0}
                onClose={close}
                closingRef={closingRef}
                focusKey={point}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};

export { ContextMenu };
export type { ContextMenuItem, ContextMenuProps };
