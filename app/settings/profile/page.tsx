"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { SettingsPageHeader } from "@/components/settings/settings-shell";
import { useSettingsTenant } from "@/components/settings/tenant-session-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, LogOut, Mail } from "lucide-react";

export default function SettingsProfilePage() {
  const { snapshot, isMutating, updateProfile, acceptInvite, signOut } =
    useSettingsTenant();
  const [fullName, setFullName] = useState(snapshot.user?.fullName || "");

  useEffect(() => {
    setFullName(snapshot.user?.fullName || "");
  }, [snapshot.user?.fullName]);

  const user = snapshot.user;
  if (!user) return null;

  const initials = (user.fullName || user.email || "CS")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fullName.trim();
    if (!trimmed) {
      toast.error("Display name cannot be empty.");
      return;
    }
    await updateProfile(trimmed);
  };

  return (
    <>
      <SettingsPageHeader
        title="Account Profile"
        description="Update how your identity appears to teammates across organizations and portals."
      />

      {/* Pending Organization Invitations */}
      {snapshot.pendingInvitesForUser.length > 0 && (
        <Card className="border-sky-500/30 bg-sky-500/5 shadow-none">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="font-sans text-base flex items-center gap-2">
                  <Mail className="size-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                  <span>Pending Organization Invitations</span>
                </CardTitle>
                <CardDescription className="font-sans text-xs">
                  You have been invited to collaborate in the following
                  organizations.
                </CardDescription>
              </div>
              <Badge variant="blue" className="tabular-nums text-xs">
                {snapshot.pendingInvitesForUser.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {snapshot.pendingInvitesForUser.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-sans text-sm font-medium text-foreground">
                    {inv.organizationName || "Organization"}
                  </p>
                  <p className="font-sans text-xs text-muted-foreground">
                    Invited as{" "}
                    <span className="capitalize font-medium text-foreground">
                      {inv.role}
                    </span>
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => acceptInvite(inv.id)}
                  className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
                >
                  <Check className="size-3.5" aria-hidden="true" />
                  <span>Accept invite</span>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Personal Identity Card */}
      <Card className="shadow-none">
        <form onSubmit={handleSaveProfile}>
          <CardHeader>
            <CardTitle className="font-sans text-base">
              Personal Details
            </CardTitle>
            <CardDescription className="font-sans text-xs">
              Your display name and primary email associated with this session.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex items-center gap-3.5">
              <Avatar className="size-12 rounded-lg border border-border">
                {user.avatarUrl && (
                  <AvatarImage
                    src={user.avatarUrl}
                    alt={user.fullName || "User avatar"}
                  />
                )}
                <AvatarFallback className="rounded-lg bg-muted font-sans text-sm font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-sans text-sm font-medium text-foreground">
                  {user.fullName || "Workspace Member"}
                </p>
                <p className="truncate font-sans text-xs text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="portal-profile-name"
                  className="font-sans text-xs font-medium"
                >
                  Display name
                </Label>
                <Input
                  id="portal-profile-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  className="h-9 rounded-md font-sans text-xs"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="portal-profile-email"
                  className="font-sans text-xs font-medium"
                >
                  Email address
                </Label>
                <Input
                  id="portal-profile-email"
                  value={user.email || ""}
                  disabled
                  className="h-9 rounded-md font-sans text-xs bg-muted/40 text-muted-foreground"
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="mt-6 border-t justify-between gap-2">
            <span className="font-sans text-xs text-muted-foreground">
              Account ID:{" "}
              <span className="font-mono text-foreground">
                {user.id.slice(0, 8)}
              </span>
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={isMutating}
              className="h-8 rounded-md px-3 font-sans text-xs shadow-none"
            >
              Save profile
            </Button>
          </CardFooter>
        </form>
      </Card>

      {/* Session Card */}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="font-sans text-base">Session</CardTitle>
          <CardDescription className="font-sans text-xs">
            Sign out of your current workspace session on this device.
          </CardDescription>
        </CardHeader>
        <CardFooter className="border-t justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isMutating}
            onClick={signOut}
            className="h-8 rounded-md px-3 font-sans text-xs gap-1.5 shadow-none"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </CardFooter>
      </Card>
    </>
  );
}
