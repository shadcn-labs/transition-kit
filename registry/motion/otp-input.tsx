"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

type OtpPattern = "digits" | "alphanumeric";
type OtpStatus = "idle" | "error" | "success";

type OtpInputProps = Omit<
  React.ComponentProps<"div">,
  | "defaultValue"
  | "onChange"
  | "onDrag"
  | "onDragStart"
  | "onDragEnd"
  | "onAnimationStart"
> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onChange?: (value: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  pattern?: OtpPattern;
  separator?: number | React.ReactNode;
  status?: OtpStatus;
  autoFocus?: boolean;
  disabled?: boolean;
  label?: string;
};

interface OtpSlotProps {
  char: string | undefined;
  index: number;
  isActive: boolean;
  status: OtpStatus;
  caretId: string;
  reduceMotion: boolean | null;
}

const CARET_SPRING = { bounce: 0.22, duration: 0.32, type: "spring" } as const;
const CHAR_SPRING = { bounce: 0.3, duration: 0.28, type: "spring" } as const;

const sanitizeOtp = (
  raw: string,
  pattern: OtpPattern,
  length: number
): string => {
  const cleaned = raw.replaceAll(/[\s-]/g, "");
  const filtered =
    pattern === "digits"
      ? cleaned.replaceAll(/[^0-9]/g, "")
      : cleaned.replaceAll(/[^a-zA-Z0-9]/g, "");
  return filtered.slice(0, Math.max(1, length));
};

const statusSlotClass = (status: OtpStatus): string => {
  if (status === "error") {
    return "border-destructive bg-destructive/10 text-destructive";
  }
  if (status === "success") {
    return "border-emerald-500/70 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
  }
  return "";
};

const caretRingClass = (status: OtpStatus): string => {
  if (status === "error") {
    return "border-destructive ring-destructive/30";
  }
  if (status === "success") {
    return "border-emerald-500 ring-emerald-500/30";
  }
  return "";
};

const OtpSlot = ({
  char,
  index,
  isActive,
  status,
  caretId,
  reduceMotion,
}: OtpSlotProps) => {
  const animateSuccess = status === "success" && !reduceMotion;

  return (
    <motion.div
      data-slot="otp-input-slot"
      data-active={isActive || undefined}
      data-filled={char ? true : undefined}
      data-status={status}
      animate={animateSuccess ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={
        animateSuccess
          ? { delay: index * 0.045, duration: 0.34, ease: "easeOut" }
          : { duration: 0.15 }
      }
      className={cn(
        "border-border bg-background relative flex h-11 w-9 items-center justify-center overflow-hidden rounded-lg border text-base font-semibold tabular-nums shadow-xs transition-colors duration-200 sm:h-12 sm:w-10 sm:text-lg",
        statusSlotClass(status)
      )}
    >
      {animateSuccess && (
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 0.45, x: "-100%" }}
          animate={{ opacity: 0, x: "100%" }}
          transition={{
            delay: index * 0.045,
            duration: 0.45,
            ease: "easeOut",
          }}
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-emerald-500/25 to-transparent"
        />
      )}

      {isActive && (
        <motion.span
          layoutId={`otp-caret-${caretId}`}
          aria-hidden="true"
          transition={reduceMotion ? { duration: 0 } : CARET_SPRING}
          className={cn(
            "ring-ring/60 border-foreground pointer-events-none absolute inset-0 rounded-lg border ring-[3px]",
            caretRingClass(status)
          )}
        />
      )}

      <AnimatePresence initial={false} mode="popLayout">
        {char ? (
          <motion.span
            key={`${index}-${char}`}
            data-slot="otp-input-char"
            initial={
              reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.55, y: 7 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.55, y: -7 }
            }
            transition={reduceMotion ? { duration: 0 } : CHAR_SPRING}
            className="relative z-[1]"
          >
            {char}
          </motion.span>
        ) : (
          isActive && (
            <motion.span
              key="caret-bar"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: [1, 0, 1] }}
              transition={{
                duration: 1,
                ease: "easeInOut",
                repeat: Number.POSITIVE_INFINITY,
              }}
              className="bg-foreground h-4 w-0.5 rounded-full"
            />
          )
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const renderSeparator = (
  index: number,
  slotCount: number,
  separator: number | React.ReactNode
) => {
  if (index >= slotCount - 1) {
    return null;
  }
  const groupSize = typeof separator === "number" ? separator : 3;
  if (!groupSize || groupSize <= 0 || (index + 1) % groupSize !== 0) {
    return null;
  }
  return (
    <span
      key={`sep-${index}`}
      aria-hidden="true"
      data-slot="otp-input-separator"
      className={cn(
        "text-muted-foreground/70 select-none",
        typeof separator === "number"
          ? "px-0.5 text-sm font-medium"
          : "flex items-center"
      )}
    >
      {typeof separator === "number" ? "-" : separator}
    </span>
  );
};

const OtpInput = ({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onChange,
  onComplete,
  length = 6,
  pattern = "digits",
  separator = 3,
  status = "idle",
  autoFocus = false,
  disabled = false,
  label = "One-time verification code",
  className,
  ...props
}: OtpInputProps) => {
  const slotCount = Math.max(1, Math.floor(length));
  const inputRef = React.useRef<HTMLInputElement>(null);
  const lastCompletedRef = React.useRef<string | null>(null);
  const caretId = React.useId();
  const reduceMotion = useReducedMotion();

  const [uncontrolled, setUncontrolled] = React.useState(() =>
    sanitizeOtp(defaultValue, pattern, slotCount)
  );
  const [focused, setFocused] = React.useState(false);

  const value =
    valueProp === undefined
      ? uncontrolled
      : sanitizeOtp(valueProp, pattern, slotCount);

  const chars = React.useMemo(() => value.split(""), [value]);
  const activeIndex = Math.min(value.length, slotCount - 1);

  const commitValue = (raw: string) => {
    const next = sanitizeOtp(raw, pattern, slotCount);
    if (valueProp === undefined) {
      setUncontrolled(next);
    }
    onValueChange?.(next);
    onChange?.(next);

    if (next.length === slotCount && lastCompletedRef.current !== next) {
      lastCompletedRef.current = next;
      onComplete?.(next);
    } else if (next.length < slotCount) {
      lastCompletedRef.current = null;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        data-slot="otp-input"
        data-status={status}
        data-focused={focused || undefined}
        data-disabled={disabled || undefined}
        animate={
          status === "error" && !reduceMotion
            ? { x: [0, -7, 7, -5, 5, -2, 2, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.4, ease: "easeInOut" }}
        onClick={() => {
          if (!disabled) {
            inputRef.current?.focus();
          }
        }}
        className={cn(
          "relative inline-flex items-center select-none",
          disabled && "cursor-not-allowed opacity-50",
          className
        )}
        {...(props as React.ComponentProps<typeof motion.div>)}
      >
        <input
          ref={inputRef}
          type="text"
          inputMode={pattern === "digits" ? "numeric" : "text"}
          autoComplete="one-time-code"
          autoCapitalize={pattern === "alphanumeric" ? "characters" : "off"}
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          disabled={disabled}
          maxLength={slotCount * 2}
          aria-label={label}
          aria-invalid={status === "error" || undefined}
          data-slot="otp-input-field"
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => commitValue(event.target.value)}
          className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0 disabled:cursor-not-allowed"
        />

        <div
          data-slot="otp-input-group"
          className="flex items-center gap-1.5 sm:gap-2"
        >
          {Array.from({ length: slotCount }).map((_, index) => (
            <React.Fragment key={index}>
              <OtpSlot
                char={chars[index]}
                index={index}
                isActive={focused && !disabled && index === activeIndex}
                status={status}
                caretId={caretId}
                reduceMotion={reduceMotion}
              />
              {renderSeparator(index, slotCount, separator)}
            </React.Fragment>
          ))}
        </div>
      </motion.div>
    </MotionConfig>
  );
};

export { OtpInput };
export type { OtpInputProps, OtpPattern, OtpStatus };
