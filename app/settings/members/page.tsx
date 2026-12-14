"use client";

import React, { useCallback, useEffect, useState } from "react";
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
import { Loader2, Trash2, UserPlus } from "lucide-react";

export default function SettingsMembersPage() {
  const { snapshot } = useSettingsTenant();
  const activeOrg = snapshot.activeOrganization;
  const canAdminOrg = hasRequiredRole(activeOrg?.role, "admin");

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [invites, setInvites] = useState<OrganizationInvite[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<Exclude<OrganizationRole, "owner">>("editor");
  const [memberActionId, setMemberActionId] = useState<string | null>(null);

  const loadMembers = useCallback(async (orgId: string) => {
    setMembersLoading(true);
    try {
      const res = await fetch(`/api/v1/orgs/${orgId}/members`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setMembers(Array.isArray(data.members) ? data.members : []);
        setInvites(Array.isArray(data.invites) ? data.invites : []);
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setMembersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeOrg?.id) {
      loadMembers(activeOrg.id);
    }
  }, [activeOrg?.id, loadMembers]);

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg) return;
    const cleanEmail = inviteEmail.trim().toLowerCase();
    if (!cleanEmail) return;

    setMemberActionId("invite");
    try {
      const res = await fetch(`/api/v1/orgs/${activeOrg.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: cleanEmail, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to send invite.");
        return;
      }
      toast.success(`Invited ${cleanEmail} as ${inviteRole}.`);
      setInviteEmail("");
      await loadMembers(activeOrg.id);
    } catch {
      toast.error("Network error while sending invite.");
    } finally {
      setMemberActionId(null);
    }
  };

  const handleChangeMemberRole = async (
    membershipId: string,
    role: OrganizationRole
  ) => {
    if (!activeOrg) return;
    setMemberActionId(membershipId);
    try {
      const res = await fetch(`/api/v1/orgs/${activeOrg.id}/members`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ membershipId, role }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to update role.");
        return;
      }
      toast.success("Member role updated.");
      await loadMembers(activeOrg.id);
    } catch {
      toast.error("Network error while updating role.");
    } finally {
      setMemberActionId(null);
    }
  };

  const handleDeleteMemberOrInvite = async (opts: {
    membershipId?: string;
    inviteId?: string;
  }) => {
    if (!activeOrg) return;
    const query = opts.inviteId
      ? `inviteId=${encodeURIComponent(opts.inviteId)}`
      : `membershipId=${encodeURIComponent(opts.membershipId || "")}`;
    setMemberActionId(opts.inviteId || opts.membershipId || null);
    try {
      const res = await fetch(`/api/v1/orgs/${activeOrg.id}/members?${query}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to update membership.");
        return;
      }
      toast.success(opts.inviteId ? "Invite revoked." : "Member removed.");
      await loadMembers(activeOrg.id);
    } catch {
      toast.error("Network error while updating membership.");
    } finally {
      setMemberActionId(null);
    }
  };

  return (
    <>
      <SettingsPageHeader
        title="Members & Roles"
        description={`Invite teammates and control role permissions in ${activeOrg?.name || "your organization"}.`}
      />

      {canAdminOrg && (
        <Card className="shadow-none">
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
                className="h-9 rounded-md px-3.5 font-sans text-xs gap-1.5 shadow-none shrink-0"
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
      <Card className="shadow-none">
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
          {members.length === 0 && !membersLoading ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center font-sans text-xs text-muted-foreground">
              No members found for this organization.
            </div>
          ) : (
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
                          size="icon-sm"
                          disabled={memberActionId === member.id}
                          onClick={() =>
                            handleDeleteMemberOrInvite({
                              membershipId: member.id,
                            })
                          }
                          aria-label={`Remove ${member.fullName || member.email || "member"}`}
                          className="size-8 rounded-md text-muted-foreground hover:text-destructive"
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
        <Card className="shadow-none">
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
                      handleDeleteMemberOrInvite({ inviteId: inv.id })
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
    </>
  );
}
