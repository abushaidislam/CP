"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

function TooltipProvider({
  delayDuration = 220,
  skipDelayDuration = 350,
  ...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      delayDuration={delayDuration}
      skipDelayDuration={skipDelayDuration}
      {...props}
    />
  );
}

/**
 * Root Tooltip wrapper that also dismisses open tooltips on `window.blur`
 * (for example, when pointer focus moves into a sandboxed preview iframe).
 */
function Tooltip({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    },
    [isControlled, onOpenChange]
  );

  React.useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const handleWindowBlur = () => {
      handleOpenChange(false);
    };
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [isOpen, handleOpenChange]);

  return (
    <TooltipPrimitive.Root
      open={isOpen}
      onOpenChange={handleOpenChange}
      {...props}
    />
  );
}

/**
 * TooltipTrigger that prevents programmatic focus (such as Dialog
 * `onOpenAutoFocus` or DropdownMenu focus restoration) from popping tooltips
 * open automatically, while preserving keyboard Tab (`:focus-visible`) hints.
 */
const TooltipTrigger = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Trigger>
>(({ onFocus, ...props }, ref) => (
  <TooltipPrimitive.Trigger
    ref={ref}
    onFocus={(event) => {
      onFocus?.(event);
      if (event.defaultPrevented) return;
      const target = event.currentTarget;
      let isFocusVisible = false;
      try {
        isFocusVisible =
          typeof target?.matches === "function" &&
          target.matches(":focus-visible");
      } catch {
        isFocusVisible = false;
      }
      if (!isFocusVisible) {
        event.preventDefault();
      }
    }}
    {...props}
  />
));
TooltipTrigger.displayName = TooltipPrimitive.Trigger.displayName;

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 6, collisionPadding = 8, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      data-tooltip-content="true"
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        "z-[60] max-w-[260px] origin-[var(--radix-tooltip-content-transform-origin)] overflow-hidden rounded-md bg-foreground px-2.5 py-1.5 font-sans text-xs font-medium leading-snug tracking-[0.005em] text-background break-words ring-1 ring-inset ring-background/10 shadow-[0_8px_24px_-4px_oklch(0_0_0/0.24),0_2px_6px_-1px_oklch(0_0_0/0.14)] dark:shadow-[0_10px_28px_-4px_oklch(0_0_0/0.55),0_2px_8px_-1px_oklch(0_0_0/0.35)] select-none",
        className
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

function TooltipShortcut({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[4px] border border-background/20 bg-background/15 px-1 py-0.5 font-mono text-[10px] font-medium leading-none text-background/85",
        className
      )}
      {...props}
    />
  );
}

export interface AppTooltipProps {
  label?: React.ReactNode;
  shortcut?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  delayDuration?: number;
  disabled?: boolean;
  wrapDisabled?: boolean;
  contentClassName?: string;
  children: React.ReactElement;
}

/**
 * Unified, high-contrast tooltip wrapper for all interactive controls.
 * Use `wrapDisabled` when wrapping a button that may be `disabled` so hover
 * and focus hints remain accessible via a non-disabled inline wrapper.
 */
function AppTooltip({
  label,
  shortcut,
  side = "bottom",
  align = "center",
  sideOffset,
  delayDuration,
  disabled = false,
  wrapDisabled = false,
  contentClassName,
  children,
}: AppTooltipProps) {
  if (!label || disabled) {
    return children;
  }

  const triggerNode = wrapDisabled ? (
    <span className="inline-flex">{children}</span>
  ) : (
    children
  );

  return (
    <Tooltip delayDuration={delayDuration}>
      <TooltipTrigger asChild>{triggerNode}</TooltipTrigger>
      <TooltipContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        className={cn(
          shortcut && "flex items-center gap-1.5",
          contentClassName
        )}
      >
        <span>{label}</span>
        {shortcut ? <TooltipShortcut>{shortcut}</TooltipShortcut> : null}
      </TooltipContent>
    </Tooltip>
  );
}

export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  TooltipShortcut,
  AppTooltip,
};
