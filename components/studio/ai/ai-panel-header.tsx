"use client";

import React, { useState } from "react";
import type { AiChatRole, StudioState } from "@/lib/store/studio-store";
import type { AiDepthMode, RegistryReferenceMode } from "@/lib/ai/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AppTooltip,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { cn } from "@/lib/utils";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Layers,
  Lock,
  PanelRightClose,
  Play,
  ShieldCheck,
  Trash2,
  Unlock,
} from "lucide-react";
import {
  DEPTH_OPTIONS,
  MODEL_OPTIONS,
  REGISTRY_REF_MODE_OPTIONS,
  ROLE_OPTIONS,
  type AiModelOption,
  type AiRoleOption,
} from "./ai-copilot-constants";

export interface AiPanelHeaderProps {
  aiModel: string;
  aiRole: AiChatRole;
  aiDepthMode: AiDepthMode;
  registryRefMode: RegistryReferenceMode;
  pinnedRefsCount: number;
  currentModelObj: AiModelOption;
  currentRoleObj: AiRoleOption;
  autoApplyAiChanges: boolean;
  preserveDesignSkill: boolean;
  passedCount: number;
  totalChecksCount: number;
  allPassed: boolean;
  showGuidelinesDrawer: boolean;
  isOwnerAuthenticated: boolean;
  securityTelemetry: StudioState["securityTelemetry"];
  onSelectModel: (model: string) => void;
  onSelectRole: (role: AiChatRole) => void;
  onSelectDepthMode: (mode: AiDepthMode) => void;
  onSelectRegistryRefMode: (mode: RegistryReferenceMode) => void;
  onOpenRegistryPicker: () => void;
  onToggleAutoApply: () => void;
  onTogglePreserveDesign: () => void;
  onToggleGuidelinesDrawer: () => void;
  onClearChat: () => void;
  onClosePanel: () => void;
  onOpenSecurityModal: () => void;
}

export function AiPanelHeader({
  aiModel,
  aiRole,
  aiDepthMode,
  registryRefMode,
  pinnedRefsCount,
  currentModelObj,
  currentRoleObj,
  autoApplyAiChanges,
  preserveDesignSkill,
  passedCount,
  totalChecksCount,
  allPassed,
  showGuidelinesDrawer,
  isOwnerAuthenticated,
  securityTelemetry,
  onSelectModel,
  onSelectRole,
  onSelectDepthMode,
  onSelectRegistryRefMode,
  onOpenRegistryPicker,
  onToggleAutoApply,
  onTogglePreserveDesign,
  onToggleGuidelinesDrawer,
  onClearChat,
  onClosePanel,
  onOpenSecurityModal,
}: AiPanelHeaderProps) {
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);

  return (
    <>
      {/* Top Header - Editorial, Clean & Polished */}
      <div className="studio-toolbar-surface flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-2.5 @[420px]:px-3 select-none overflow-hidden">
        <div className="flex items-center gap-1.5 @[420px]:gap-2 min-w-0 flex-1 overflow-hidden">
          {/* Subtle Copilot Mark */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex size-6 items-center justify-center rounded-md bg-foreground text-background">
              <Code2 className="size-3.5 stroke-[2]" />
            </div>
            <span className="text-[13px] font-semibold tracking-tight text-foreground font-sans">
              Copilot
            </span>
          </div>

          <div className="h-3.5 w-px bg-border mx-0.5 shrink-0" />

          {/* Model & Specialist Persona Dropdown */}
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 px-2 text-xs font-normal text-muted-foreground hover:text-foreground bg-muted hover:bg-accent font-sans rounded-md min-w-0"
                  >
                    <span className="truncate max-w-[90px] @[440px]:max-w-[130px]">
                      {currentModelObj.name.replace("Gemini ", "")}
                    </span>
                    <span className="hidden @[460px]:inline text-border">•</span>
                    <span className="hidden @[460px]:inline truncate text-foreground font-medium">
                      {currentRoleObj.name}
                    </span>
                    <ChevronDown className="size-3 text-muted-foreground shrink-0" />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Configure Gemini model, specialist persona & execution preferences
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent
              align="start"
              className="w-72 rounded-lg font-sans max-h-[80vh] overflow-y-auto"
            >
              <DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Gemini Engine
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {MODEL_OPTIONS.map((m) => {
                const IconComponent = m.icon;
                return (
                  <DropdownMenuItem
                    key={m.id}
                    onClick={() => onSelectModel(m.id)}
                    className="flex flex-col items-start gap-1 py-1.5 cursor-pointer font-sans"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1.5">
                        <IconComponent className="size-3.5 text-muted-foreground" />
                        <span className="font-medium text-[13px] text-foreground">
                          {m.name}
                        </span>
                        <Badge
                          variant="secondary"
                          className="rounded-md text-[10px] py-0.5 px-1.5 leading-none font-normal font-sans"
                        >
                          {m.tag}
                        </Badge>
                      </div>
                      {aiModel === m.id && (
                        <Check className="size-3.5 text-foreground" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground leading-snug">
                      {m.description}
                    </span>
                  </DropdownMenuItem>
                );
              })}

              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Specialist Persona
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {ROLE_OPTIONS.map((r) => {
                const RoleIcon = r.icon;
                return (
                  <DropdownMenuItem
                    key={r.id}
                    onClick={() => onSelectRole(r.id)}
                    className="flex flex-col items-start gap-1 py-1.5 cursor-pointer font-sans"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1.5">
                        <RoleIcon className="size-3.5 text-muted-foreground" />
                        <span className="font-medium text-[13px] text-foreground">
                          {r.name}
                        </span>
                        <Badge
                          variant="secondary"
                          className="rounded-md text-[10px] py-0.5 px-1.5 leading-none font-normal font-sans"
                        >
                          {r.tag}
                        </Badge>
                      </div>
                      {aiRole === r.id && (
                        <Check className="size-3.5 text-foreground" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground leading-snug">
                      {r.description}
                    </span>
                  </DropdownMenuItem>
                );
              })}

              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Reasoning & Detail Depth
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {DEPTH_OPTIONS.map((d) => {
                const DepthIcon = d.icon;
                return (
                  <DropdownMenuItem
                    key={d.id}
                    onClick={() => onSelectDepthMode(d.id)}
                    className="flex flex-col items-start gap-1 py-1.5 cursor-pointer font-sans"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1.5">
                        <DepthIcon className="size-3.5 text-muted-foreground" />
                        <span className="font-medium text-[13px] text-foreground">
                          {d.name}
                        </span>
                        <Badge
                          variant="secondary"
                          className="rounded-md text-[10px] py-0.5 px-1.5 leading-none font-normal font-sans"
                        >
                          {d.tag}
                        </Badge>
                      </div>
                      {aiDepthMode === d.id && (
                        <Check className="size-3.5 text-foreground" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground leading-snug">
                      {d.description}
                    </span>
                  </DropdownMenuItem>
                );
              })}

              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Registry Visual Grounding
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {REGISTRY_REF_MODE_OPTIONS.map((opt) => {
                const RefIcon = opt.icon;
                return (
                  <DropdownMenuItem
                    key={opt.id}
                    onClick={() => onSelectRegistryRefMode(opt.id)}
                    className="flex flex-col items-start gap-1 py-1.5 cursor-pointer font-sans"
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-1.5">
                        <RefIcon className="size-3.5 text-muted-foreground" />
                        <span className="font-medium text-[13px] text-foreground">
                          {opt.name}
                        </span>
                      </div>
                      {registryRefMode === opt.id && (
                        <Check className="size-3.5 text-foreground" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground leading-snug">
                      {opt.description}
                    </span>
                  </DropdownMenuItem>
                );
              })}

              <DropdownMenuItem
                onClick={onOpenRegistryPicker}
                className="flex items-center justify-between py-1.5 cursor-pointer font-sans text-[13px] text-foreground"
              >
                <div className="flex items-center gap-1.5">
                  <Layers className="size-3.5 text-muted-foreground" />
                  <span>Browse & Pin Registry Designs...</span>
                </div>
                {pinnedRefsCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="rounded-md text-[10px] py-0.5 px-1.5 leading-none font-sans tabular-nums"
                  >
                    {pinnedRefsCount} pinned
                  </Badge>
                )}
              </DropdownMenuItem>

              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                Execution Skills
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={onToggleAutoApply}
                className="flex flex-col items-start gap-1 py-1.5 cursor-pointer font-sans"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-1.5">
                    <Play
                      aria-hidden="true"
                      className={cn(
                        "size-3.5",
                        autoApplyAiChanges
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    />
                    <span className="font-medium text-[13px] text-foreground">
                      Auto-Apply Code to Live Canvas
                    </span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "rounded-md text-[10px] py-0.5 px-1.5 leading-none font-normal font-sans",
                        autoApplyAiChanges && "bg-accent text-foreground"
                      )}
                    >
                      {autoApplyAiChanges ? "On" : "Manual"}
                    </Badge>
                  </div>
                  {autoApplyAiChanges && (
                    <Check className="size-3.5 text-foreground" aria-hidden="true" />
                  )}
                </div>
                <span className="text-xs text-muted-foreground leading-snug">
                  Immediately updates live preview when Copilot edits files (with 1-click Revert).
                </span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={onTogglePreserveDesign}
                className="flex flex-col items-start gap-1 py-1.5 cursor-pointer font-sans"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-1.5">
                    {preserveDesignSkill ? (
                      <Lock className="size-3.5 text-foreground" aria-hidden="true" />
                    ) : (
                      <Unlock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    )}
                    <span className="font-medium text-[13px] text-foreground">
                      Preserve UI & Design Lock
                    </span>
                    <Badge
                      variant="secondary"
                      className={cn(
                        "rounded-md text-[10px] py-0.5 px-1.5 leading-none font-normal font-sans",
                        preserveDesignSkill && "bg-accent text-foreground"
                      )}
                    >
                      {preserveDesignSkill ? "Active" : "Off"}
                    </Badge>
                  </div>
                  {preserveDesignSkill && (
                    <Check className="size-3.5 text-foreground" aria-hidden="true" />
                  )}
                </div>
                <span className="text-xs text-muted-foreground leading-snug">
                  Edits code, logic, and types without altering existing UI design or layout.
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Live Guidelines Status Button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={showGuidelinesDrawer}
                aria-label={`Toggle 21st.dev component standards (${passedCount} of ${totalChecksCount} passed)`}
                onClick={onToggleGuidelinesDrawer}
                className={cn(
                  "h-7 gap-1.5 px-2 text-xs font-sans rounded-md transition-colors",
                  allPassed
                    ? "text-muted-foreground hover:text-foreground"
                    : "text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/15 font-medium"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 rounded-full shrink-0",
                    allPassed ? "bg-muted-foreground" : "bg-amber-500"
                  )}
                />
                <span className="tabular-nums">
                  {passedCount}/{totalChecksCount}
                </span>
                {showGuidelinesDrawer ? (
                  <ChevronUp className="size-3 text-muted-foreground shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-3 text-muted-foreground shrink-0" aria-hidden="true" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              Toggle 21st.dev component standards inspector
            </TooltipContent>
          </Tooltip>

          {/* Quiet Security Shield icon when owner is authenticated */}
          {isOwnerAuthenticated && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Security Shield"
                  onClick={onOpenSecurityModal}
                  className="studio-icon-btn relative size-7 text-muted-foreground hover:text-foreground rounded-md"
                >
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute right-1 top-1 size-1.5 rounded-full bg-emerald-500"
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {securityTelemetry?.dailyQuota
                  ? `Owner Session Active · ${securityTelemetry.dailyQuota.remaining}/${securityTelemetry.dailyQuota.limit} left`
                  : "Owner Session Active · Open Security Shield"}
              </TooltipContent>
            </Tooltip>
          )}

          {/* Clear Chat */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Clear chat history"
                onClick={() => setIsClearDialogOpen(true)}
                className="studio-icon-btn size-7 text-muted-foreground hover:text-foreground rounded-md"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Clear conversation</TooltipContent>
          </Tooltip>

          {/* Close Panel */}
          <AppTooltip label="Close panel" shortcut="Ctrl+I" side="bottom" align="end">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Close Copilot panel"
              onClick={onClosePanel}
              className="studio-icon-btn size-7 text-muted-foreground hover:text-foreground rounded-md"
            >
              <PanelRightClose className="size-3.5" aria-hidden="true" />
            </Button>
          </AppTooltip>
        </div>
      </div>

      {/* Slim Read-Only Notice (only shown when Owner session is locked) */}
      {!isOwnerAuthenticated && (
        <div className="flex items-center justify-between gap-2 border-b border-border bg-amber-500/10 px-2.5 @[420px]:px-3 py-1 text-xs font-sans text-amber-700 dark:text-amber-400 select-none">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <Lock className="size-3 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span className="truncate font-medium">Read-only mode</span>
            {securityTelemetry?.dailyQuota && (
              <span className="font-sans text-[11px] tabular-nums opacity-80 shrink-0">
                {securityTelemetry.dailyQuota.remaining}/{securityTelemetry.dailyQuota.limit}
              </span>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenSecurityModal}
            className="h-6 rounded-md px-2 text-xs font-sans shrink-0"
          >
            Unlock
          </Button>
        </div>
      )}

      {/* Clear Chat Confirmation Dialog */}
      <AlertDialog open={isClearDialogOpen} onOpenChange={setIsClearDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear conversation history?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes all Copilot messages for this session.
              Your component code will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                onClearChat();
                setIsClearDialogOpen(false);
              }}
            >
              Clear Chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
