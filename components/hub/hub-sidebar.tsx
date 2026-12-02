"use client";

import React from "react";
import Link from "next/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { AppLogo } from "@/components/ui/app-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { APP_VERSION_LABEL } from "@/lib/app-version";
import {
  Clock,
  Cpu,
  CreditCard,
  FolderGit2,
  Keyboard,
  Layers,
  LayoutGrid,
  Lock,
  MousePointerClick,
  Palette,
  PanelTop,
  Shapes,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import type { CategoryType } from "./component-hub";

export interface HubSidebarProps {
  categories: readonly CategoryType[];
  selectedCategory: CategoryType;
  categoryCounts: Record<CategoryType, number>;
  onSelectCategory: (category: CategoryType) => void;
  isOwnerAuthenticated: boolean;
  onOpenRepoSync: () => void;
  onOpenMcpConnect: () => void;
  onOpenSecurity: () => void;
  onOpenShortcuts: () => void;
}

const CATEGORY_ICONS: Record<
  CategoryType,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  All: LayoutGrid,
  Newest: Sparkles,
  "Recent Work": Clock,
  Heroes: PanelTop,
  Cards: CreditCard,
  Buttons: MousePointerClick,
  Badges: Tag,
  Custom: Shapes,
};

export function HubSidebar({
  categories,
  selectedCategory,
  categoryCounts,
  onSelectCategory,
  isOwnerAuthenticated,
  onOpenRepoSync,
  onOpenMcpConnect,
  onOpenSecurity,
  onOpenShortcuts,
}: HubSidebarProps) {
  return (
    <Sidebar collapsible="icon" className="font-sans">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <AppLogo size="md" priority className="shrink-0" />
          <div className="flex min-w-0 items-center gap-2 group-data-[collapsible=icon]:hidden">
            <span className="truncate font-sans text-sm font-semibold tracking-tight text-sidebar-foreground">
              Comp
            </span>
            <Badge
              variant="eyebrow"
              className="rounded-md font-sans tabular-nums"
              title={`App version ${APP_VERSION_LABEL}`}
            >
              {APP_VERSION_LABEL}
            </Badge>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="font-sans">Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive
                  tooltip="Component Library"
                  onClick={() => onSelectCategory("All")}
                  className="font-sans"
                >
                  <Layers className="size-4" strokeWidth={1.65} aria-hidden="true" />
                  <span>Component Library</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Design System" className="font-sans">
                  <Link href="/design-system">
                    <Palette className="size-4" strokeWidth={1.65} aria-hidden="true" />
                    <span>Design System</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="font-sans">Categories</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {categories.map((category) => {
                const isActive = selectedCategory === category;
                const count = categoryCounts[category];
                const Icon = CATEGORY_ICONS[category];

                return (
                  <SidebarMenuItem key={category}>
                    <SidebarMenuButton
                      isActive={isActive}
                      tooltip={category}
                      onClick={() => onSelectCategory(category)}
                      aria-pressed={isActive}
                      className="font-sans"
                    >
                      <Icon className="size-4 shrink-0" strokeWidth={1.65} aria-hidden="true" />
                      <span className="truncate">{category}</span>
                      <Badge
                        variant={isActive ? "default" : "secondary"}
                        suppressHydrationWarning
                        className="ml-auto rounded-md px-1.5 py-0 text-[10px] font-sans tabular-nums group-data-[collapsible=icon]:hidden"
                      >
                        {count}
                      </Badge>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2.5">
        <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:flex-col">
          <div className="flex items-center gap-0.5 rounded-md border border-sidebar-border bg-sidebar-accent/40 p-0.5 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onOpenRepoSync}
                  aria-label="Sync components to project repository & GitHub"
                  className="size-7 rounded-sm text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <FolderGit2 className="size-3.5" strokeWidth={1.65} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="font-sans text-xs">
                Repo Sync (registry/components/)
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onOpenMcpConnect}
                  aria-label="Connect AI via MCP (Gemini, Antigravity, Claude, Cursor)"
                  className="size-7 rounded-sm text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <Cpu className="size-3.5" strokeWidth={1.65} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="font-sans text-xs">
                MCP Connect (Gemini, Antigravity, Claude, Cursor)
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onOpenSecurity}
                  className="relative size-7 rounded-sm text-muted-foreground hover:bg-background hover:text-foreground"
                  aria-label={
                    isOwnerAuthenticated
                      ? "Security Shield (Owner Session Active)"
                      : "Security Shield (Read-Only · Unlock Owner Session)"
                  }
                >
                  {isOwnerAuthenticated ? (
                    <ShieldCheck className="size-3.5" strokeWidth={1.65} aria-hidden="true" />
                  ) : (
                    <Lock className="size-3.5" strokeWidth={1.65} aria-hidden="true" />
                  )}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-1 right-1 size-1.5 rounded-full",
                      isOwnerAuthenticated ? "bg-emerald-500" : "bg-amber-500"
                    )}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="font-sans text-xs">
                {isOwnerAuthenticated
                  ? "Security Shield: Owner Verified"
                  : "Security Shield: Read-Only Mode"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onOpenShortcuts}
                  aria-label="Keyboard shortcuts"
                  className="size-7 rounded-sm text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <Keyboard className="size-3.5" strokeWidth={1.65} aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="font-sans text-xs">
                Keyboard shortcuts (?)
              </TooltipContent>
            </Tooltip>
          </div>

          <ThemeToggle className="size-8 rounded-md border border-sidebar-border bg-sidebar-accent/40 hover:bg-background shadow-none" />
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
