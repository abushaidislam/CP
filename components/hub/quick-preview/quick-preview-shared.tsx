"use client";

import React from "react";
import {
  DEFAULT_TEMPLATE_PREVIEWS,
  type StudioFileName,
  type UserComponent,
} from "@/lib/store/studio-store";
import { AppTooltip } from "@/components/ui/tooltip";

/**
 * Shared Quick Preview tooltip wrapper delegating to the global AppTooltip
 * primitive so all controls share unified motion, elevation, and shortcut pills.
 */
export function QuickPreviewTooltip({
  label,
  shortcut,
  side = "bottom",
  align = "center",
  children,
}: {
  label: React.ReactNode;
  shortcut?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  children: React.ReactElement;
}) {
  return (
    <AppTooltip label={label} shortcut={shortcut} side={side} align={align}>
      {children}
    </AppTooltip>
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
