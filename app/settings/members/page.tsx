"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { SettingsPageHeader } from "@/components/settings/settings-shell";
import { useSettingsTenant } from "@/components/settings/tenant-session-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  hasRequiredRole,
  type OrganizationInvite,
  type OrganizationMember,
  type OrganizationRole,
} from "@/lib/auth/types";
import { AlertCircle, Loader2, Trash2, UserPlus } from "lucide-react";

type ConfirmTarget =
  | { kind: "member"; id: string; label: string }
  | { kind: "invite"; id: string; label: string }
  | null;

export default function SettingsMembersPage() {
  const { snapshot } = useSettingsTenant();
  const activeOrg = snapshot.activeOrganization;
  const canAdminOrg = hasRequiredRole(activeOrg?.role, "admin");

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [invites, setInvites] = useState<OrganizationInvite[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<Exclude<OrganizationRole, "owner">>("editor");
  const [memberActionId, setMemberActionId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);

  const requestIdRef = useRef(0);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const activeOrgIdRef = useRef<string | null>(activeOrg?.id ?? null);

  useEffect(() => {
    activeOrgIdRef.current = activeOrg?.id ?? null;
  }, [activeOrg?.id]);

  const loadMembers = useCallback(async (orgId: string) => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;
    const reqId = ++requestIdRef.current;

    setMembersLoading(true);
    setMembersError(null);
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/members`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);
      if (controller.signal.aborted || reqId !== requestIdRef.current) return;
      if (!res.ok || !data?.success) {
        const message =
          data?.error || `Failed to load members (HTTP ${res.status}).`;
        setMembersError(message);
        toast.error(message);
        return;
      }
      setMembers(Array.isArray(data.members) ? data.members : []);
      setInvites(Array.isArray(data.invites) ? data.invites : []);
    } catch (err) {
      if (
        controller.signal.aborted ||
        reqId !== requestIdRef.current ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        return;
      }
      const message = "Network error while loading members.";
      setMembersError(message);
      toast.error(message);
    } finally {
      if (!controller.signal.aborted && reqId === requestIdRef.current) {
        setMembersLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchAbortRef.current?.abort();
    requestIdRef.current += 1;
    setMembers([]);
    setInvites([]);
    setMembersError(null);
    setInviteEmail("");
    setMemberActionId(null);
    setConfirmTarget(null);

    if (!activeOrg?.id) {
      setMembersLoading(false);
      return;
    }

    loadMembers(activeOrg.id);
    return () => {
      fetchAbortRef.current?.abort();
    };
  }, [activeOrg?.id, loadMembers]);

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg) return;
    const orgId = activeOrg.id;
    const cleanEmail = inviteEmail.trim().toLowerCase();
    if (!cleanEmail) return;

    setMemberActionId("invite");
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: cleanEmail, role: inviteRole }),
      });
      const data = await res.json().catch(() => null);
      if (activeOrgIdRef.current !== orgId) return;
      if (!res.ok || !data?.success) {
        toast.error(data?.error || "Failed to send invite.");
        return;
      }
      toast.success(`Invited ${cleanEmail} as ${inviteRole}.`);
      setInviteEmail("");
      await loadMembers(orgId);
    } catch {
      if (activeOrgIdRef.current !== orgId) return;
      toast.error("Network error while sending invite.");
    } finally {
      if (activeOrgIdRef.current === orgId) {
        setMemberActionId(null);
      }
    }
  };

  const handleChangeMemberRole = async (
    membershipId: string,
    role: OrganizationRole
  ) => {
    if (!activeOrg) return;
    const orgId = activeOrg.id;
    setMemberActionId(membershipId);
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ membershipId, role }),
      });
      const data = await res.json().catch(() => null);
      if (activeOrgIdRef.current !== orgId) return;
      if (!res.ok || !data?.success) {
        toast.error(data?.error || "Failed to update role.");
        return;
      }
      toast.success("Member role updated.");
      await loadMembers(orgId);
    } catch {
      if (activeOrgIdRef.current !== orgId) return;
      toast.error("Network error while updating role.");
    } finally {
      if (activeOrgIdRef.current === orgId) {
        setMemberActionId(null);
      }
    }
  };

  const handleDeleteMemberOrInvite = async (opts: {
    membershipId?: string;
    inviteId?: string;
  }) => {
    if (!activeOrg) return;
    const orgId = activeOrg.id;
    const query = opts.inviteId
      ? `inviteId=${encodeURIComponent(opts.inviteId)}`
      : `membershipId=${encodeURIComponent(opts.membershipId || "")}`;
    setMemberActionId(opts.inviteId || opts.membershipId || null);
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/members?${query}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (activeOrgIdRef.current !== orgId) return;
      if (!res.ok || !data?.success) {
        toast.error(data?.error || "Failed to update membership.");
        return;
      }
      toast.success(opts.inviteId ? "Invite revoked." : "Member removed.");
      setConfirmTarget(null);
      await loadMembers(orgId);
    } catch {
      if (activeOrgIdRef.current !== orgId) return;
      toast.error("Network error while updating membership.");
    } finally {
      if (activeOrgIdRef.current === orgId) {
        setMemberActionId(null);
      }
    }
  };

  const isConfirmingDelete =
    confirmTarget !== null && memberActionId === confirmTarget.id;

  return (
    <>
      <SettingsPageHeader
        title="Members & Roles"
        description={`Invite teammates and control role permissions in ${activeOrg?.name || "your organization"}.`}
      />

      {membersError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle className="font-sans">Failed to load members</AlertTitle>
          <AlertDescription className="flex w-full flex-col gap-3 font-sans sm:flex-row sm:items-center sm:justify-between">
            <span>{membersError}</span>
            {activeOrg && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={membersLoading}
                onClick={() => loadMembers(activeOrg.id)}
                className="font-sans text-xs shrink-0"
              >
                Retry
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {canAdminOrg && (
        <Card>
          <CardHeader>
            <CardTitle className="font-sans text-base">
              Invite Teammate
            </CardTitle>
            <CardDescription className="font-sans text-xs">
              Send an organization invitation with role-based access control.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleInviteMember}
              className="flex flex-col gap-2.5 sm:flex-row"
            >
              <Input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                aria-label="Teammate email"
                className="h-9 flex-1 rounded-md font-sans text-xs"
              />
              <Select
                value={inviteRole}
                onValueChange={(val) =>
                  setInviteRole(val as Exclude<OrganizationRole, "owner">)
                }
              >
                <SelectTrigger className="h-9 w-full sm:w-32 rounded-md font-sans text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="font-sans text-xs">
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="submit"
                size="sm"
                disabled={memberActionId === "invite" || !inviteEmail.trim()}
                className="h-9 rounded-md px-3.5 font-sans text-xs gap-1.5 shrink-0"
              >
                {memberActionId === "invite" ? (
                  <Loader2
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <UserPlus className="size-3.5" aria-hidden="true" />
                )}
                <span>Send invite</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Team Members Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="font-sans text-base">
                Organization Members ({members.length})
              </CardTitle>
              <CardDescription className="font-sans text-xs">
                People who have access to workspaces and registries in{" "}
                {activeOrg?.name || "this organization"}.
              </CardDescription>
            </div>
            {membersLoading && (
              <Loader2
                className="size-4 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            )}
          </div>
        </CardHeader>

        <CardContent>
          {members.length === 0 && !membersLoading && !membersError ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center font-sans text-xs text-muted-foreground">
              No members found for this organization.
            </div>
          ) : members.length === 0 ? null : (
            <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
              {members.map((member) => {
                const isSelf = member.userId === snapshot.user?.id;
                const initials = (
                  member.fullName ||
                  member.email ||
                  "U"
                )
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <div
                    key={member.id}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="size-8 rounded-md border border-border/70 shrink-0">
                        {member.avatarUrl && (
                          <AvatarImage
                            src={member.avatarUrl}
                            alt={member.fullName || "Member"}
                          />
                        )}
                        <AvatarFallback className="rounded-md bg-muted font-sans text-xs font-medium">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-sans text-sm font-medium text-foreground">
                            {member.fullName || member.email || "Member"}
                          </span>
                          {isSelf && (
                            <Badge
                              variant="outline"
                              className="rounded-sm px-1.5 py-0 text-[10px] font-sans"
                            >
                              You
                            </Badge>
                          )}
                        </div>
                        {member.email && (
                          <p className="truncate font-sans text-xs text-muted-foreground">
                            {member.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      {canAdminOrg &&
                      !(
                        member.role === "owner" && activeOrg?.role !== "owner"
                      ) ? (
                        <Select
                          value={member.role}
                          disabled={memberActionId === member.id}
                          onValueChange={(val) =>
                            handleChangeMemberRole(
                              member.id,
                              val as OrganizationRole
                            )
                          }
                        >
                          <SelectTrigger className="h-8 w-28 rounded-md font-sans text-xs capitalize">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="font-sans text-xs">
                            {activeOrg?.role === "owner" && (
                              <SelectItem value="owner">Owner</SelectItem>
                            )}
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="editor">Editor</SelectItem>
                            <SelectItem value="viewer">Viewer</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="rounded-sm px-2 py-0.5 text-xs font-sans capitalize"
                        >
                          {member.role}
                        </Badge>
                      )}

                      {canAdminOrg && !isSelf && member.role !== "owner" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={memberActionId === member.id}
                          onClick={() =>
                            setConfirmTarget({
                              kind: "member",
                              id: member.id,
                              label:
                                member.fullName || member.email || "this member",
                            })
                          }
                          aria-label={`Remove ${member.fullName || member.email || "member"}`}
                          className="rounded-md text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending Invites Card */}
      {invites.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="font-sans text-base">
              Pending Invites ({invites.length})
            </CardTitle>
            <CardDescription className="font-sans text-xs">
              Outstanding invitations awaiting acceptance.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border rounded-lg border border-border bg-background overflow-hidden">
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-sans text-xs font-medium text-foreground">
                      {inv.email}
                    </p>
                    <p className="font-sans text-xs text-muted-foreground capitalize">
                      Role: {inv.role}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={memberActionId === inv.id}
                    onClick={() =>
                      setConfirmTarget({
                        kind: "invite",
                        id: inv.id,
                        label: inv.email,
                      })
                    }
                    className="h-8 rounded-md px-2.5 font-sans text-xs text-muted-foreground hover:text-destructive"
                  >
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <AlertDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isConfirmingDelete) {
            setConfirmTarget(null);
          }
        }}
      >
        <AlertDialogContent className="font-sans">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-sans">
              {confirmTarget?.kind === "invite"
                ? "Revoke invitation?"
                : "Remove member?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="font-sans">
              {confirmTarget?.kind === "invite"
                ? `Revoke the pending invitation for ${confirmTarget.label}? They will no longer be able to join ${activeOrg?.name || "this organization"} with this invite.`
                : `Remove ${confirmTarget?.label || "this member"} from ${activeOrg?.name || "this organization"}? They will lose access to all workspaces and registries immediately.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isConfirmingDelete}
              className="font-sans text-xs"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isConfirmingDelete}
              onClick={(e) => {
                e.preventDefault();
                if (!confirmTarget) return;
                if (confirmTarget.kind === "invite") {
                  void handleDeleteMemberOrInvite({
                    inviteId: confirmTarget.id,
                  });
                } else {
                  void handleDeleteMemberOrInvite({
                    membershipId: confirmTarget.id,
                  });
                }
              }}
              className="font-sans text-xs gap-1.5"
            >
              {isConfirmingDelete && (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>
                {confirmTarget?.kind === "invite"
                  ? "Revoke invite"
                  : "Remove member"}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
