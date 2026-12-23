"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { AppTooltip } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { useStudioStore } from "@/lib/store/studio-store";
import { toast } from "sonner";
import {
  generateComponentTags,
  inferComponentType,
  MAX_TAGS_PER_COMPONENT,
  normalizeComponentType,
  normalizeTags,
} from "@/lib/registry/taxonomy";
import {
  Activity,
  ArrowRight,
  Check,
  Cpu,
  FolderKanban,
  KeyRound,
  Plus,
  Settings,
  Terminal,
  Layers,
  User,
  Users,
} from "lucide-react";

function toClientSlug(nameOrId: string, fallbackId?: string): string {
  const raw = (nameOrId || fallbackId || "component")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return raw || "custom-component";
}

export interface CommandPaletteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenMcpConnect?: () => void;
  onOpenCreateComponent?: () => void;
}

export function CommandPaletteDialog({
  open,
  onOpenChange,
  onOpenMcpConnect,
  onOpenCreateComponent,
}: CommandPaletteDialogProps) {
  const router = useRouter();
  const userComponents = useStudioStore((s) => s.userComponents);
  const loadComponent = useStudioStore((s) => s.loadComponent);

  const [query, setQuery] = useState("");
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
    }
  }, [open]);

  const allComponents = useMemo(() => {
    const list = Object.values(userComponents || {});
    return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [userComponents]);

  const handleOpenInStudio = (compId: string, slug: string) => {
    loadComponent(compId);
    onOpenChange(false);
    router.push(`/studio/${slug || compId}`);
  };

  const handleCopyShadcnCli = async (e: React.MouseEvent, slug: string) => {
    e.stopPropagation();
    const base =
      origin || (typeof window !== "undefined" ? window.location.origin : "");
    const registryUrl = base ? `${base}/api/registry/${slug}` : `/api/registry/${slug}`;
    const cmd = `npx shadcn@latest add ${registryUrl}`;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(cmd);
      setCopiedSlug(slug);
      toast.success("Copied shadcn CLI command.");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      toast.error("Failed to copy CLI command to clipboard.");
    }
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Quick Command & Registry Search"
      description="Use ↑↓ and Enter to jump to any component in Studio, or copy its one-click shadcn CLI install command."
      className="w-[calc(100vw-2rem)] max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col font-sans p-0 gap-0"
    >
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search components by name, slug, type, or tags..."
        className="text-[13px] font-sans"
      />

      <CommandList className="max-h-[60vh]">
        <CommandEmpty className="py-10 px-4 text-center font-sans text-[13px] text-muted-foreground">
          No components matched &ldquo;{query}&rdquo;.
        </CommandEmpty>

        <CommandGroup heading="Quick Actions">
          {onOpenMcpConnect && (
            <CommandItem
              value="mcp connector"
              onSelect={() => {
                onOpenChange(false);
                onOpenMcpConnect();
              }}
              className="gap-2 text-[13px] font-sans cursor-pointer"
            >
              <Cpu className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              <span>MCP Connector</span>
            </CommandItem>
          )}
          {onOpenCreateComponent && (
            <CommandItem
              value="new component create"
              onSelect={() => {
                onOpenChange(false);
                onOpenCreateComponent();
              }}
              className="gap-2 text-[13px] font-sans cursor-pointer"
            >
              <Plus className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              <span>New Component</span>
            </CommandItem>
          )}
          <CommandItem
            value="component hub home"
            onSelect={() => {
              onOpenChange(false);
              router.push("/");
            }}
            className="gap-2 text-[13px] font-sans cursor-pointer"
          >
            <Layers className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>Component Hub</span>
          </CommandItem>
          <CommandItem
            value="workspace organization settings portal"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings");
            }}
            className="gap-2 text-[13px] font-sans cursor-pointer"
          >
            <Settings className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>Workspace &amp; Organization Settings</span>
          </CommandItem>
          <CommandItem
            value="account profile settings"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/profile");
            }}
            className="gap-2 text-[13px] font-sans cursor-pointer"
          >
            <User className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>Account Profile</span>
          </CommandItem>
          <CommandItem
            value="workspaces client portals switch"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/workspaces");
            }}
            className="gap-2 text-[13px] font-sans cursor-pointer"
          >
            <FolderKanban className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>Workspaces &amp; Client Portals</span>
          </CommandItem>
          <CommandItem
            value="team members roles invite"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/members");
            }}
            className="gap-2 text-[13px] font-sans cursor-pointer"
          >
            <Users className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>Team Members &amp; Roles</span>
          </CommandItem>
          <CommandItem
            value="ai usage credits billing ledger"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/usage");
            }}
            className="gap-2 text-[13px] font-sans cursor-pointer"
          >
            <Activity className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>AI Usage &amp; Credits</span>
          </CommandItem>
          <CommandItem
            value="api keys tokens cli mcp"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/api-keys");
            }}
            className="gap-2 text-[13px] font-sans cursor-pointer"
          >
            <KeyRound className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
            <span>Scoped API Keys</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading={`Components (${allComponents.length})`}>
          {allComponents.map((comp) => {
            const slug = comp.repoSlug || toClientSlug(comp.name, comp.id);
            const isCopied = copiedSlug === slug;
            const resolvedType = comp.componentType
              ? normalizeComponentType(comp.componentType)
              : inferComponentType({
                  name: comp.name,
                  description: comp.description,
                  category: comp.category,
                  code: comp.files?.["component.tsx"],
                  tags: comp.tags,
                });
            const resolvedTags =
              comp.tags && comp.tags.length > 0
                ? normalizeTags(comp.tags, MAX_TAGS_PER_COMPONENT)
                : generateComponentTags({
                    name: comp.name,
                    description: comp.description,
                    category: comp.category,
                    componentType: resolvedType,
                    dependencies: comp.dependencies,
                    code: comp.files?.["component.tsx"],
                  });

            return (
              <CommandItem
                key={comp.id}
                value={`${comp.name} ${slug} ${resolvedType} ${resolvedTags.join(" ")} ${comp.category || ""}`}
                keywords={[
                  comp.name,
                  slug,
                  resolvedType,
                  ...resolvedTags,
                  comp.category || "",
                  comp.description || "",
                ]}
                onSelect={() => handleOpenInStudio(comp.id, slug)}
                className="flex items-center justify-between gap-3 py-2.5 cursor-pointer"
              >
                <div className="flex flex-col min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-xs font-medium text-foreground truncate">
                      {comp.name}
                    </span>
                    <Badge
                      variant="secondary"
                      className="font-sans text-[10px] rounded-md px-1.5 py-0 h-4 shrink-0"
                    >
                      {resolvedType}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="font-mono text-[11px] text-muted-foreground truncate">
                      {slug}
                    </span>
                    {resolvedTags.slice(0, MAX_TAGS_PER_COMPONENT).map((tag) => (
                      <Badge
                        key={tag}
                        variant="outline"
                        className="font-sans text-[10px] rounded-md px-1.5 py-0 h-4 text-muted-foreground"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div
                  className="flex items-center gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <AppTooltip
                    label={
                      <span className="font-mono text-[10px]">
                        Copy npx shadcn@latest add {origin ? `${origin}/api/registry/${slug}` : `/api/registry/${slug}`}
                      </span>
                    }
                    side="left"
                    align="end"
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => handleCopyShadcnCli(e, slug)}
                      className="h-7 px-2 text-[11px] font-sans rounded-md gap-1.5"
                    >
                      {isCopied ? (
                        <>
                          <Check className="size-3 text-emerald-500" />
                          <span>Copied CLI</span>
                        </>
                      ) : (
                        <>
                          <Terminal className="size-3 text-muted-foreground" />
                          <span>shadcn CLI</span>
                        </>
                      )}
                    </Button>
                  </AppTooltip>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={() => handleOpenInStudio(comp.id, slug)}
                    className="h-7 px-2.5 text-[11px] font-sans rounded-md gap-1"
                  >
                    <span>Open</span>
                    <ArrowRight className="size-3" />
                  </Button>
                </div>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
