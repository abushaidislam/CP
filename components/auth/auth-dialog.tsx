"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AuthCard } from "./auth-card";

export interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAuthenticated?: () => void;
}

export function AuthDialog({
  open,
  onOpenChange,
  onAuthenticated,
}: AuthDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] p-6">
        <DialogHeader className="sr-only">
          <DialogTitle>Sign in to Component Studio</DialogTitle>
          <DialogDescription>
            Authenticate to access multi-tenant organizations, workspaces, and
            synced component registries.
          </DialogDescription>
        </DialogHeader>
        <AuthCard
          compact
          onSuccess={() => {
            onAuthenticated?.();
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
