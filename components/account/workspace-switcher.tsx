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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { TenantContextSnapshot } from "@/lib/auth/types";
import {
  Activity,
  Building2,
  Check,
  ChevronsUpDown,
  FolderKanban,
  KeyRound,
  LogIn,
  LogOut,
  Plus,
  Settings,
  User,
  UserPlus,
  Users,
} from "lucide-react";

export interface WorkspaceSwitcherProps {
  snapshot: TenantContextSnapshot;
  isLoading?: boolean;
  onOpenAuth: () => void;
  onSwitchOrganization: (orgId: string) => void;
  onSwitchWorkspace: (workspaceId: string) => void;
  onAcceptInvite: (inviteId: string) => void;
  onSignOut: () => void;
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
  onOpenAuth,
  onSwitchOrganization,
  onSwitchWorkspace,
  onAcceptInvite,
  onSignOut,
}: WorkspaceSwitcherProps) {
  if (!snapshot.authenticated || !snapshot.user) {
    return (
      <div className="px-2 pt-2 group-data-[collapsible=icon]:px-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={onOpenAuth}
              aria-label="Sign in to unlock multi-tenant workspaces"
              className="w-full h-9 justify-between rounded-lg border-sidebar-border bg-sidebar-accent/40 hover:bg-background px-2.5 shadow-none font-sans group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground">
                  <LogIn className="size-3" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span className="truncate text-xs font-medium text-sidebar-foreground group-data-[collapsible=icon]:hidden">
                  {isLoading ? "Loading..." : "Personal Sandbox"}
                </span>
              </span>
              <Badge
                variant="outline"
                className="rounded-sm px-1.5 py-0 text-[10px] font-sans font-medium text-muted-foreground group-data-[collapsible=icon]:hidden"
              >
                Sign in
              </Badge>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" className="font-sans text-xs">
            Sign in for team workspaces &amp; cloud registries
          </TooltipContent>
        </Tooltip>
      </div>
    );
  }

  const activeOrg = snapshot.activeOrganization;
  const activeWs = snapshot.activeWorkspace;
  const pendingCount = snapshot.pendingInvitesForUser.length;
  const initials = getInitials(
    activeOrg?.name || snapshot.user.fullName,
    snapshot.user.email
  );

  return (
    <div className="px-2 pt-2 group-data-[collapsible=icon]:px-1.5">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            aria-label="Switch organization or workspace"
            className="w-full h-10 justify-between rounded-lg border border-sidebar-border bg-sidebar-accent/35 hover:bg-background px-2 font-sans shadow-none group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Avatar className="size-6 rounded-md border border-border/70 shrink-0">
                {snapshot.user.avatarUrl && (
                  <AvatarImage
                    src={snapshot.user.avatarUrl}
                    alt={snapshot.user.fullName || "Workspace avatar"}
                  />
                )}
                <AvatarFallback className="rounded-md bg-muted font-sans text-[11px] font-semibold text-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-col items-start text-left group-data-[collapsible=icon]:hidden">
                <span className="truncate max-w-[132px] font-sans text-xs font-medium leading-tight text-sidebar-foreground">
                  {activeOrg?.name || "Studio"}
                </span>
                <span className="truncate max-w-[132px] font-sans text-[10px] leading-tight text-muted-foreground">
                  {activeWs?.name || "Default Workspace"}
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
          align="start"
          side="right"
          sideOffset={8}
          className="w-64 rounded-lg border-border bg-popover p-1.5 font-sans shadow-md"
        >
          {/* User Identity Header */}
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="min-w-0">
              <p className="truncate font-sans text-xs font-medium text-foreground">
                {snapshot.user.fullName || "Workspace Member"}
              </p>
              <p className="truncate font-sans text-[11px] text-muted-foreground">
                {snapshot.user.email}
              </p>
            </div>
            {activeOrg && (
              <Badge variant="eyebrow" className="shrink-0">
                {activeOrg.planTier}
              </Badge>
            )}
          </div>

          {pendingCount > 0 && (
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

          <DropdownMenuSeparator />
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
                className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Building2
                    className="size-3.5 shrink-0 text-muted-foreground"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="truncate">{org.name}</span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  <Badge
                    variant="secondary"
                    className="rounded-sm px-1 py-0 text-[10px] font-sans capitalize"
                  >
                    {org.role}
                  </Badge>
                  {isCurrent && (
                    <Check
                      className="size-3.5 text-foreground"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </DropdownMenuItem>
            );
          })}

          {snapshot.workspaces.length > 0 && (
            <>
              <DropdownMenuSeparator />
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
                    className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FolderKanban
                        className="size-3.5 shrink-0 text-muted-foreground"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span className="truncate">{ws.name}</span>
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      {ws.isClientPortal && (
                        <Badge
                          variant="outline"
                          className="rounded-sm px-1 py-0 text-[10px] font-sans"
                        >
                          Portal
                        </Badge>
                      )}
                      {isCurrent && (
                        <Check
                          className="size-3.5 text-foreground"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </DropdownMenuItem>
                );
              })}
            </>
          )}

          <DropdownMenuSeparator />
          <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1">
            Portal Settings
          </DropdownMenuLabel>
          <DropdownMenuItem asChild className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer">
            <Link href="/settings/profile" className="flex items-center gap-2">
              <User className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Profile &amp; account</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer">
            <Link href="/settings/workspaces" className="flex items-center gap-2">
              <Plus className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Workspaces &amp; portals</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer">
            <Link href="/settings" className="flex items-center gap-2">
              <Settings className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Organization settings</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer">
            <Link href="/settings/members" className="flex items-center gap-2">
              <Users className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Members &amp; roles</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer">
            <Link href="/settings/usage" className="flex items-center gap-2">
              <Activity className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Usage &amp; credits</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className="rounded-md px-2 py-1.5 font-sans text-xs cursor-pointer">
            <Link href="/settings/api-keys" className="flex items-center gap-2">
              <KeyRound className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>API keys</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={onSignOut}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 font-sans text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
