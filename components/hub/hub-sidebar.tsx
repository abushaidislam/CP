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

const CATEGORY_ICONS: Record<CategoryType, React.ComponentType<{ className?: string }>> = {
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
                  <Layers className="size-4" aria-hidden="true" />
                  <span>Component Library</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip="Design System" className="font-sans">
                  <Link href="/design-system">
                    <Palette className="size-4" aria-hidden="true" />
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
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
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

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <div className="flex items-center justify-between gap-1 group-data-[collapsible=icon]:flex-col">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onOpenRepoSync}
                aria-label="Sync components to project repository & GitHub"
                className="size-8 rounded-md text-muted-foreground hover:text-foreground"
              >
                <FolderGit2 className="size-4 text-primary" aria-hidden="true" />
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
                className="size-8 rounded-md text-muted-foreground hover:text-foreground"
              >
                <Cpu className="size-4 text-sky-400" aria-hidden="true" />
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
                className={cn(
                  "size-8 rounded-md",
                  isOwnerAuthenticated
                    ? "text-emerald-500 hover:bg-emerald-500/10"
                    : "text-amber-500 hover:text-amber-400"
                )}
                aria-label={
                  isOwnerAuthenticated
                    ? "Security Shield (Owner Session Active)"
                    : "Security Shield (Read-Only · Unlock Owner Session)"
                }
              >
                {isOwnerAuthenticated ? (
                  <ShieldCheck className="size-4 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Lock className="size-4 text-amber-500" aria-hidden="true" />
                )}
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
                className="size-8 rounded-md text-muted-foreground hover:text-foreground"
              >
                <Keyboard className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="font-sans text-xs">
              Keyboard shortcuts (?)
            </TooltipContent>
          </Tooltip>

          <ThemeToggle className="border-0 bg-transparent shadow-none" />
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
