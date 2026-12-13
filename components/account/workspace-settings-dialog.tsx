"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  WorkspaceSettingsPanel,
  type WorkspaceSettingsPanelProps,
  type WorkspaceSettingsTab,
} from "./workspace-settings-panel";

export interface WorkspaceSettingsDialogProps
  extends Omit<WorkspaceSettingsPanelProps, "defaultTab"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: WorkspaceSettingsTab;
}

export function WorkspaceSettingsDialog({
  open,
  onOpenChange,
  defaultTab = "general",
  ...panelProps
}: WorkspaceSettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-6">
        <DialogHeader>
          <DialogTitle>Workspace &amp; Account Settings</DialogTitle>
          <DialogDescription className="font-sans text-xs text-muted-foreground">
            Manage your profile, organizations, client portals, and team roles.
          </DialogDescription>
        </DialogHeader>
        <WorkspaceSettingsPanel defaultTab={defaultTab} {...panelProps} />
      </DialogContent>
    </Dialog>
  );
}
