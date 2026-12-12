"use client";

import React from "react";
import {
  DEFAULT_TEMPLATE_PREVIEWS,
  type StudioFileName,
  type UserComponent,
} from "@/lib/store/studio-store";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Shared shadcn-styled tooltip wrapper so interactive controls never fall back
 * to unstyled native browser `title` popups.
 */
export function QuickPreviewTooltip({
  label,
  shortcut,
  side = "bottom",
  children,
}: {
  label: React.ReactNode;
  shortcut?: string;
  side?: "top" | "right" | "bottom" | "left";
  children: React.ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        className="flex items-center gap-1.5 font-sans text-xs"
      >
        <span>{label}</span>
        {shortcut && (
          <kbd className="rounded border border-border/80 bg-muted/80 px-1 py-0.5 text-[10px] font-mono leading-none text-muted-foreground">
            {shortcut}
          </kbd>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

export function formatOptionLabel(opt: string): string {
  if (opt.toLowerCase() === "auto") return "Auto";
  if (opt.toLowerCase() === "light") return "Light";
  if (opt.toLowerCase() === "dark") return "Dark";
  return opt.charAt(0).toUpperCase() + opt.slice(1);
}

export function getUsablePreviewSrc(
  item?: UserComponent | null
): string | undefined {
  if (!item) return undefined;
  const candidate = item.previewImage;
  if (
    candidate &&
    candidate !== "./preview.png" &&
    !candidate.startsWith("./") &&
    candidate !== DEFAULT_TEMPLATE_PREVIEWS["blank"]
  ) {
    return candidate;
  }
  const fallback = DEFAULT_TEMPLATE_PREVIEWS[item.id];
  if (fallback && fallback !== DEFAULT_TEMPLATE_PREVIEWS["blank"]) {
    return fallback;
  }
  return undefined;
}

export function getComponentMonogram(name: string): string {
  const parts = name
    .trim()
    .split(/[\s-_]+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "UI";
}

export function resolveComponentFile(
  component: UserComponent | null,
  fileKey: StudioFileName
): string {
  if (!component?.files) return "";
  if (fileKey === "default.tsx" || fileKey === "demo.tsx") {
    return component.files["default.tsx"] ?? component.files["demo.tsx"] ?? "";
  }
  return component.files[fileKey] || "";
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback or ignore
  }
  return false;
}
