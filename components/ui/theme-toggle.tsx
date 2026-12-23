"use client";

import React from "react";
import { CircleHalf } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAppTheme } from "@/lib/hooks/use-app-theme";
import { cn } from "@/lib/utils";

export interface ThemeToggleProps {
  className?: string;
  iconClassName?: string;
}

/**
 * Header button that switches between light and dark themes using
 * Phosphor's filled half-circle rotating smoothly across theme swaps.
 */
export function ThemeToggle({ className, iconClassName }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useAppTheme();
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => toggleTheme(e)}
          aria-label={label}
          className={cn(
            "size-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground",
            className
          )}
        >
          <CircleHalf
            data-theme-toggle-icon=""
            weight="fill"
            aria-hidden="true"
            className={cn(
              "size-4 origin-center motion-safe:transition-transform motion-safe:duration-[var(--duration-very-slow)] motion-safe:ease-[var(--expo-out)]",
              isDark ? "rotate-180" : "rotate-0",
              iconClassName
            )}
          />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="font-sans text-xs">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
