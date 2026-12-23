"use client";

import React from "react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { TenantContextSnapshot } from "@/lib/auth/types";
import { useAppTheme } from "@/lib/hooks/use-app-theme";
import { cn } from "@/lib/utils";
import {
  Building2,
  Check,
  ChevronsUpDown,
  Code2,
  Cpu,
  FolderGit2,
  FolderKanban,
  Keyboard,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Palette,
  Plus,
  Settings,
  ShieldCheck,
  Sun,
  User,
  UserPlus,
} from "lucide-react";

export interface WorkspaceSwitcherProps {
  snapshot: TenantContextSnapshot;
  isLoading?: boolean;
  isOwnerAuthenticated?: boolean;
  onOpenAuth: () => void;
  onSwitchOrganization: (orgId: string) => void;
  onSwitchWorkspace: (workspaceId: string) => void;
  onAcceptInvite: (inviteId: string) => void;
  onSignOut: () => void;
  onOpenRepoSync?: () => void;
  onOpenMcpConnect?: () => void;
  onOpenSecurity?: () => void;
  onOpenShortcuts?: () => void;
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || "CS").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function WorkspaceSwitcher({
  snapshot,
  isLoading = false,
  isOwnerAuthenticated = false,
  onOpenAuth,
  onSwitchOrganization,
  onSwitchWorkspace,
  onAcceptInvite,
  onSignOut,
  onOpenRepoSync,
  onOpenMcpConnect,
  onOpenSecurity,
  onOpenShortcuts,
}: WorkspaceSwitcherProps) {
  const { isDark, toggleTheme } = useAppTheme();
  const isSignedIn = Boolean(snapshot.authenticated && snapshot.user);
  const activeOrg = snapshot.activeOrganization;
  const activeWs = snapshot.activeWorkspace;
  const pendingCount = snapshot.pendingInvitesForUser.length;

  const displayTitle = isSignedIn
    ? activeOrg?.name || snapshot.user?.fullName || "Studio"
    : isLoading
      ? "Loading..."
      : "Personal Sandbox";
  const displaySubtitle = isSignedIn
    ? activeWs?.name || "Personal Workspace"
    : "Local workspace";
  const initials = isSignedIn
    ? getInitials(
        activeOrg?.name || snapshot.user?.fullName,
        snapshot.user?.email
      )
    : "PS";

  const hasStudioControls = Boolean(
    onOpenRepoSync || onOpenMcpConnect || onOpenSecurity || onOpenShortcuts
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label={
            isSignedIn
              ? "Open workspace, settings, and studio menu"
              : "Open sandbox, tools, and sign in menu"
          }
          className="w-full h-11 justify-between rounded-lg border border-transparent bg-transparent hover:border-border hover:bg-accent px-2 font-sans shadow-none group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="relative shrink-0">
              {isSignedIn ? (
                <Avatar className="size-7 rounded-md border border-border">
                  {snapshot.user?.avatarUrl && (
                    <AvatarImage
                      src={snapshot.user.avatarUrl}
                      alt={snapshot.user.fullName || "Workspace avatar"}
                    />
                  )}
                  <AvatarFallback className="rounded-md bg-muted font-sans text-[11px] font-semibold text-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <span className="flex size-7 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
                  <User className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
                </span>
              )}
              {(isOwnerAuthenticated || pendingCount > 0) && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 size-2 rounded-full ring-2 ring-sidebar",
                    pendingCount > 0 ? "bg-sky-500" : "bg-muted-foreground/50"
                  )}
                />
              )}
            </span>

            <span className="flex min-w-0 flex-col items-start text-left group-data-[collapsible=icon]:hidden">
              <span className="truncate max-w-[136px] font-sans text-[13px] font-medium leading-tight text-sidebar-foreground">
                {displayTitle}
              </span>
              <span className="truncate max-w-[136px] font-sans text-xs leading-tight text-muted-foreground">
                {displaySubtitle}
              </span>
            </span>
          </span>

          <span className="flex items-center gap-1 shrink-0 group-data-[collapsible=icon]:hidden">
            {pendingCount > 0 && (
              <Badge
                variant="blue"
                className="rounded-sm px-1 py-0 text-[10px] font-sans tabular-nums"
              >
                {pendingCount}
              </Badge>
            )}
            <ChevronsUpDown
              className="size-3.5 text-muted-foreground"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        side="right"
        sideOffset={8}
        className="w-64 rounded-xl border-border bg-popover p-1.5 font-sans shadow-lg"
      >
        {/* Account / Sandbox Header */}
        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2">
            {isSignedIn ? (
              <Avatar className="size-7 rounded-md border border-border shrink-0">
                {snapshot.user?.avatarUrl && (
                  <AvatarImage
                    src={snapshot.user.avatarUrl}
                    alt={snapshot.user.fullName || "User avatar"}
                  />
                )}
                <AvatarFallback className="rounded-md bg-muted font-sans text-[11px] font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            ) : (
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
                <User className="size-3.5" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate font-sans text-[13px] font-medium text-foreground">
                {isSignedIn
                  ? snapshot.user?.fullName || "Workspace Member"
                  : "Personal Sandbox"}
              </p>
              <p className="truncate font-sans text-xs text-muted-foreground">
                {isSignedIn
                  ? snapshot.user?.email
                  : "Sign in to sync cloud workspaces"}
              </p>
            </div>
          </div>
          {isSignedIn && activeOrg ? (
            <Badge variant="eyebrow" className="shrink-0 capitalize">
              {activeOrg.planTier}
            </Badge>
          ) : (
            <Badge variant="outline" className="shrink-0 text-[10px] px-1.5 py-0">
              Guest
            </Badge>
          )}
        </div>

        {/* Pending Invites (only if present) */}
        {isSignedIn && pendingCount > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1">
              Pending Invites
            </DropdownMenuLabel>
            {snapshot.pendingInvitesForUser.map((inv) => (
              <DropdownMenuItem
                key={inv.id}
                onClick={() => onAcceptInvite(inv.id)}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <UserPlus
                    className="size-3.5 shrink-0 text-sky-500"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    Join {inv.organizationName || "Organization"}
                  </span>
                </span>
                <Badge variant="blue" className="text-[10px] px-1.5 py-0">
                  Accept
                </Badge>
              </DropdownMenuItem>
            ))}
          </>
        )}

        {/* Compact Switcher Submenus when Signed In */}
        {isSignedIn && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="rounded-md px-2 py-1.5 font-sans text-xs">
                <Building2
                  className="size-3.5 text-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="flex-1 truncate">Switch organization</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-56 rounded-lg p-1 font-sans">
                <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1">
                  Organizations
                </DropdownMenuLabel>
                {snapshot.organizations.map((org) => {
                  const isCurrent = org.id === activeOrg?.id;
                  return (
                    <DropdownMenuItem
                      key={org.id}
                      onClick={() => {
                        if (!isCurrent) onSwitchOrganization(org.id);
                      }}
                      className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs"
                    >
                      <span className="truncate">{org.name}</span>
                      <span className="flex items-center gap-1 shrink-0">
                        <Badge
                          variant="secondary"
                          className="rounded-sm px-1 py-0 text-[10px] capitalize"
                        >
                          {org.role}
                        </Badge>
                        {isCurrent && (
                          <Check className="size-3.5 text-foreground" aria-hidden="true" />
                        )}
                      </span>
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="rounded-md px-2 py-1.5 text-xs">
                  <Link href="/settings" className="flex items-center gap-2">
                    <Plus className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>New organization</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>

            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="rounded-md px-2 py-1.5 font-sans text-xs">
                <FolderKanban
                  className="size-3.5 text-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="flex-1 truncate">Switch workspace</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-56 rounded-lg p-1 font-sans">
                <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1">
                  Workspaces
                </DropdownMenuLabel>
                {snapshot.workspaces.map((ws) => {
                  const isCurrent = ws.id === activeWs?.id;
                  return (
                    <DropdownMenuItem
                      key={ws.id}
                      onClick={() => {
                        if (!isCurrent) onSwitchWorkspace(ws.id);
                      }}
                      className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs"
                    >
                      <span className="truncate">{ws.name}</span>
                      <span className="flex items-center gap-1 shrink-0">
                        {ws.isClientPortal && (
                          <Badge
                            variant="outline"
                            className="rounded-sm px-1 py-0 text-[10px]"
                          >
                            Portal
                          </Badge>
                        )}
                        {isCurrent && (
                          <Check className="size-3.5 text-foreground" aria-hidden="true" />
                        )}
                      </span>
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="rounded-md px-2 py-1.5 text-xs">
                  <Link
                    href="/settings/workspaces"
                    className="flex items-center gap-2"
                  >
                    <Plus className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>Manage workspaces</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </>
        )}

        {/* Primary Navigation & Settings */}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          asChild
          className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
        >
          <Link href="/studio" className="flex items-center gap-2">
            <Code2
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>Studio Editor</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          asChild
          className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
        >
          <Link href="/design-system" className="flex items-center gap-2">
            <Palette
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>Design System</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          asChild
          className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
        >
          <Link href="/settings" className="flex items-center gap-2">
            <Settings
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>

        {/* Studio Controls (moved from bottom icon bar) */}
        {hasStudioControls && (
          <>
            <DropdownMenuSeparator />
            {onOpenRepoSync && (
              <DropdownMenuItem
                onClick={onOpenRepoSync}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
              >
                <FolderGit2
                  className="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>Repo Sync</span>
              </DropdownMenuItem>
            )}
            {onOpenMcpConnect && (
              <DropdownMenuItem
                onClick={onOpenMcpConnect}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
              >
                <Cpu
                  className="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>MCP Connect</span>
              </DropdownMenuItem>
            )}
            {onOpenSecurity && (
              <DropdownMenuItem
                onClick={onOpenSecurity}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {isOwnerAuthenticated ? (
                    <ShieldCheck
                      className="size-3.5 text-emerald-500"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                  <span>Security Shield</span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 rounded-full shrink-0",
                    isOwnerAuthenticated ? "bg-emerald-500" : "bg-amber-500"
                  )}
                />
              </DropdownMenuItem>
            )}
            {onOpenShortcuts && (
              <DropdownMenuItem
                onClick={onOpenShortcuts}
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Keyboard
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>Keyboard shortcuts</span>
                </span>
                <kbd className="rounded border border-border bg-muted px-1 py-0 font-mono text-[10px] text-muted-foreground">
                  ?
                </kbd>
              </DropdownMenuItem>
            )}
          </>
        )}

        {/* Theme Switcher */}
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            toggleTheme(e as unknown as React.MouseEvent<HTMLElement>);
          }}
          className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {isDark ? (
              <Sun
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            ) : (
              <Moon
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            )}
            <span>{isDark ? "Light mode" : "Dark mode"}</span>
          </span>
          <Badge
            variant="secondary"
            className="rounded-sm px-1.5 py-0 text-[10px] font-sans"
          >
            {isDark ? "Dark" : "Light"}
          </Badge>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        {isSignedIn ? (
          <DropdownMenuItem
            onClick={onSignOut}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 font-sans text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            onClick={onOpenAuth}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 font-sans text-xs font-medium text-foreground cursor-pointer"
          >
            <LogIn className="size-3.5" aria-hidden="true" />
            <span>Sign in</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
