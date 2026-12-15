"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppLogo } from "@/components/ui/app-logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronsUpDown,
  FolderKanban,
  LogIn,
  LogOut,
  ShieldAlert,
} from "lucide-react";
import { SETTINGS_NAV_ITEMS, findSettingsNavItem } from "./settings-nav";
import { useSettingsTenant } from "./tenant-session-provider";

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || "CS").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function SettingsPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="font-sans text-xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="font-sans text-sm text-muted-foreground">{description}</p>
      </div>
      {actions ? (
        <div className="flex items-center gap-2 shrink-0">{actions}</div>
      ) : null}
    </div>
  );
}

/**
 * Dedicated multi-page Dashboard Portal shell modeled after Vercel / Notion
 * workspace settings (sticky header with breadcrumb & context switcher,
 * grouped left navigation rail, and spacious content canvas).
 */
export function SettingsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/settings";
  const currentNav = findSettingsNavItem(pathname);
  const {
    snapshot,
    isLoading,
    isMutating,
    switchOrganization,
    switchWorkspace,
    signOut,
    openAuth,
  } = useSettingsTenant();

  const activeOrg = snapshot.activeOrganization;
  const activeWs = snapshot.activeWorkspace;
  const pendingInviteCount = snapshot.pendingInvitesForUser.length;

  const accountItems = SETTINGS_NAV_ITEMS.filter(
    (item) => item.group === "account"
  );
  const orgItems = SETTINGS_NAV_ITEMS.filter(
    (item) => item.group === "organization"
  );

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Top Portal Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-8 rounded-md px-2 font-sans text-xs text-muted-foreground hover:text-foreground gap-1.5 shrink-0"
            >
              <Link href="/">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Hub</span>
              </Link>
            </Button>

            <span
              aria-hidden="true"
              className="h-4 w-px bg-border shrink-0"
            />

            <div className="flex min-w-0 items-center gap-2">
              <AppLogo size="sm" className="size-5 shrink-0" />
              <Breadcrumb>
                <BreadcrumbList className="font-sans text-xs sm:text-sm flex-nowrap">
                  <BreadcrumbItem className="hidden sm:inline-flex">
                    <BreadcrumbLink asChild>
                      <Link href="/settings">Settings</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden sm:inline-flex" />
                  <BreadcrumbItem>
                    <BreadcrumbPage className="font-medium truncate">
                      {currentNav.label}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {snapshot.authenticated && activeOrg && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isMutating}
                    aria-label="Switch active organization or workspace"
                    className="h-8 max-w-[220px] rounded-md px-2.5 font-sans text-xs gap-1.5 shadow-none"
                  >
                    <Building2
                      className="size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium">
                      {activeOrg.name}
                    </span>
                    {activeWs && (
                      <span className="hidden md:inline truncate text-muted-foreground">
                        / {activeWs.name}
                      </span>
                    )}
                    <ChevronsUpDown
                      className="size-3 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-64 rounded-lg p-1.5 font-sans"
                >
                  <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1">
                    Organizations
                  </DropdownMenuLabel>
                  {snapshot.organizations.map((org) => {
                    const isCurrent = org.id === activeOrg.id;
                    return (
                      <DropdownMenuItem
                        key={org.id}
                        onClick={() => {
                          if (!isCurrent) switchOrganization(org.id);
                        }}
                        className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Building2
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <span className="truncate">{org.name}</span>
                        </span>
                        {isCurrent && (
                          <Check className="size-3.5 shrink-0" aria-hidden="true" />
                        )}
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
                              if (!isCurrent) switchWorkspace(ws.id);
                            }}
                            className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs cursor-pointer"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <FolderKanban
                                className="size-3.5 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <span className="truncate">{ws.name}</span>
                            </span>
                            {isCurrent && (
                              <Check
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </DropdownMenuItem>
                        );
                      })}
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {snapshot.authenticated ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isMutating}
                onClick={signOut}
                className="h-8 rounded-md px-2.5 font-sans text-xs gap-1.5 shadow-none"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={openAuth}
                className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
              >
                <LogIn className="size-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </Button>
            )}

            <ThemeToggle className="size-8 rounded-md border border-border bg-card shadow-none" />
          </div>
        </div>

        {/* Mobile horizontal sub-nav */}
        <nav
          aria-label="Settings sections"
          className="lg:hidden border-t border-border/70 bg-background/95"
        >
          <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
            {SETTINGS_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === currentNav.href;
              return (
                <Button
                  key={item.href}
                  asChild
                  variant={isActive ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "h-8 shrink-0 rounded-md px-2.5 font-sans text-xs gap-1.5",
                    isActive
                      ? "font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Link href={item.href}>
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                    {item.href === "/settings/profile" &&
                      pendingInviteCount > 0 && (
                        <Badge
                          variant="blue"
                          className="rounded-sm px-1 py-0 text-[10px] tabular-nums"
                        >
                          {pendingInviteCount}
                        </Badge>
                      )}
                  </Link>
                </Button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Two-Column Portal Layout */}
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:gap-10 lg:px-8">
        {/* Desktop Left Navigation Rail */}
        <aside
          aria-label="Settings sidebar"
          className="hidden lg:sticky lg:top-20 lg:self-start lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:gap-6"
        >
          {snapshot.authenticated && snapshot.user && (
            <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-2.5">
                <Avatar className="size-9 rounded-lg border border-border/70 shrink-0">
                  {snapshot.user.avatarUrl && (
                    <AvatarImage
                      src={snapshot.user.avatarUrl}
                      alt={snapshot.user.fullName || "Workspace avatar"}
                    />
                  )}
                  <AvatarFallback className="rounded-lg bg-muted font-sans text-xs font-semibold text-foreground">
                    {getInitials(
                      activeOrg?.name || snapshot.user.fullName,
                      snapshot.user.email
                    )}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-xs font-semibold text-foreground">
                    {activeOrg?.name || snapshot.user.fullName || "Personal"}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    {activeOrg && (
                      <span className="truncate font-mono text-[11px] text-muted-foreground">
                        {`@${activeOrg.slug}`}
                      </span>
                    )}
                    {activeOrg && (
                      <Badge
                        variant="secondary"
                        className="rounded-sm px-1.5 py-0 text-[10px] capitalize"
                      >
                        {activeOrg.planTier}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              {activeWs && (
                <div className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/30 px-2.5 py-1.5">
                  <span className="flex min-w-0 items-center gap-1.5 font-sans text-[11px] text-muted-foreground">
                    <FolderKanban className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate text-foreground font-medium">
                      {activeWs.name}
                    </span>
                  </span>
                  <Link
                    href="/settings/workspaces"
                    className="shrink-0 font-sans text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    Switch
                  </Link>
                </div>
              )}
            </div>
          )}

          <nav aria-label="Portal navigation" className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              <span className="px-2.5 pb-1 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Account
              </span>
              {accountItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.href === currentNav.href;
                return (
                  <Button
                    key={item.href}
                    asChild
                    variant={isActive ? "secondary" : "ghost"}
                    size="sm"
                    className={cn(
                      "h-9 w-full justify-start rounded-md px-2.5 font-sans text-xs gap-2.5",
                      isActive
                        ? "font-medium text-foreground shadow-none"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Link href={item.href}>
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.href === "/settings/profile" &&
                        pendingInviteCount > 0 && (
                          <Badge
                            variant="blue"
                            className="rounded-sm px-1.5 py-0 text-[10px] tabular-nums"
                          >
                            {pendingInviteCount}
                          </Badge>
                        )}
                    </Link>
                  </Button>
                );
              })}
            </div>

            <div className="flex flex-col gap-1">
              <span className="px-2.5 pb-1 font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Organization
              </span>
              {orgItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.href === currentNav.href;
                return (
                  <Button
                    key={item.href}
                    asChild
                    variant={isActive ? "secondary" : "ghost"}
                    size="sm"
                    className={cn(
                      "h-9 w-full justify-start rounded-md px-2.5 font-sans text-xs gap-2.5",
                      isActive
                        ? "font-medium text-foreground shadow-none"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Link href={item.href}>
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-left">{item.label}</span>
                    </Link>
                  </Button>
                );
              })}
            </div>
          </nav>
        </aside>

        {/* Right Portal Content */}
        <main className="min-w-0 flex-1 max-w-4xl">
          {isLoading ? (
            <div className="space-y-6">
              <div className="space-y-2 border-b border-border pb-5">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-80" />
              </div>
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-52 w-full rounded-xl" />
            </div>
          ) : !snapshot.authenticated || !snapshot.user ? (
            <Card className="border-dashed shadow-none">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ShieldAlert
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <CardTitle className="font-sans text-base">
                    Sign in to access the Workspace Portal
                  </CardTitle>
                </div>
                <CardDescription className="font-sans text-xs">
                  Manage your profile, organizations, client portals, team
                  roles, AI credits, and scoped API keys in one dedicated
                  dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={openAuth}
                  className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
                >
                  <LogIn className="size-3.5" aria-hidden="true" />
                  <span>Sign in or create account</span>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-md px-3 font-sans text-xs shadow-none"
                >
                  <Link href="/">Return to Hub</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="flex flex-col gap-6">{children}</div>
          )}
        </main>
      </div>
    </div>
  );
}
