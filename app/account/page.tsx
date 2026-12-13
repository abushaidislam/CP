"use client";

import React, { useState } from "react";
import Link from "next/link";
import { WorkspaceSettingsPanel } from "@/components/account/workspace-settings-panel";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useTenantSession } from "@/lib/hooks/use-tenant-session";
import { ArrowLeft, LogIn, LogOut } from "lucide-react";

export default function AccountPage() {
  const {
    snapshot,
    isLoading,
    isMutating,
    refresh,
    updateProfile,
    createOrganization,
    createWorkspace,
    switchWorkspace,
    acceptInvite,
    signOut,
  } = useTenantSession();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <main className="min-h-screen bg-background text-foreground font-sans">
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-8 rounded-md px-2 font-sans text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <Link href="/">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Hub</span>
              </Link>
            </Button>
            <h1 className="font-sans text-sm font-semibold tracking-tight text-foreground">
              Workspace Settings
            </h1>
            {snapshot.activeOrganization && (
              <Badge variant="eyebrow">
                @{snapshot.activeOrganization.slug}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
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
                <span>Sign out</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setAuthOpen(true)}
                className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
              >
                <LogIn className="size-3.5" aria-hidden="true" />
                <span>Sign in</span>
              </Button>
            )}
            <ThemeToggle className="size-8 rounded-md border border-border bg-card shadow-none" />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
          {isLoading ? (
            <div className="py-12 text-center font-sans text-xs text-muted-foreground">
              Loading workspace settings...
            </div>
          ) : (
            <WorkspaceSettingsPanel
              snapshot={snapshot}
              isMutating={isMutating}
              onUpdateProfile={updateProfile}
              onCreateOrganization={createOrganization}
              onCreateWorkspace={createWorkspace}
              onSwitchWorkspace={switchWorkspace}
              onAcceptInvite={acceptInvite}
            />
          )}
        </div>
      </div>

      <AuthDialog
        open={authOpen}
        onOpenChange={setAuthOpen}
        onAuthenticated={refresh}
      />
    </main>
  );
}
