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
  CommandShortcut,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { AppTooltip } from "@/components/ui/tooltip";
import { useStudioStore } from "@/lib/store/studio-store";
import { toast } from "sonner";
import {
  generateComponentTags,
  inferComponentType,
  MAX_TAGS_PER_COMPONENT,
  normalizeComponentType,
  normalizeTags,
} from "@/lib/registry/taxonomy";
import { getTagIcon } from "@/lib/registry/tag-icons";
import {
  Check,
  Cpu,
  Cube,
  CursorClick,
  Folders,
  GearSix,
  Key,
  MagicWand,
  Plus,
  Pulse,
  SquaresFour,
  Stack,
  TerminalWindow,
  User,
  Users,
} from "@phosphor-icons/react";

const RECENT_LIMIT = 6;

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

function renderTypeIcon(type: string) {
  switch (type) {
    case "Block":
      return <SquaresFour className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />;
    case "Button":
      return <CursorClick className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />;
    case "Effect":
      return <MagicWand className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />;
    default:
      return <Cube className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />;
  }
}

export interface CommandPaletteTagItem {
  tag: string;
  count: number;
}

export interface CommandPaletteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenMcpConnect?: () => void;
  onOpenCreateComponent?: () => void;
  tags?: CommandPaletteTagItem[];
  onSelectTag?: (tag: string) => void;
}

export function CommandPaletteDialog({
  open,
  onOpenChange,
  onOpenMcpConnect,
  onOpenCreateComponent,
  tags = [],
  onSelectTag,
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
    return list.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
  }, [userComponents]);

  const isSearching = query.trim().length > 0;
  const visibleComponents = useMemo(
    () => (isSearching ? allComponents : allComponents.slice(0, RECENT_LIMIT)),
    [allComponents, isSearching]
  );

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
      toast.success("Copied install command.");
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
      title="Command Palette"
      description="Search components, run quick actions, or jump to settings."
      className="w-[calc(100vw-2rem)] max-w-lg max-h-[85vh] overflow-hidden flex flex-col font-sans"
    >
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Type a command or search components..."
        className="font-sans"
      />

      <CommandList className="max-h-[380px] py-1">
        <CommandEmpty className="py-10 px-4 text-center font-sans text-sm text-muted-foreground">
          No results for &ldquo;{query}&rdquo;.
        </CommandEmpty>

        {(onOpenCreateComponent || onOpenMcpConnect) && (
          <>
            <CommandGroup heading="Actions">
              {onOpenCreateComponent && (
                <CommandItem
                  value="new component create"
                  onSelect={() => {
                    onOpenChange(false);
                    onOpenCreateComponent();
                  }}
                  className="cursor-pointer font-sans"
                >
                  <Plus className="size-4 text-muted-foreground" weight="bold" aria-hidden="true" />
                  <span>New component</span>
                  <CommandShortcut>Create</CommandShortcut>
                </CommandItem>
              )}
              {onOpenMcpConnect && (
                <CommandItem
                  value="mcp connector connect ai"
                  onSelect={() => {
                    onOpenChange(false);
                    onOpenMcpConnect();
                  }}
                  className="cursor-pointer font-sans"
                >
                  <Cpu className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
                  <span>Connect MCP</span>
                  <CommandShortcut>AI</CommandShortcut>
                </CommandItem>
              )}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {visibleComponents.length > 0 && (
          <>
            <CommandGroup
              heading={
                isSearching
                  ? `Components (${allComponents.length})`
                  : "Recent components"
              }
            >
              {visibleComponents.map((comp) => {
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
                    className="group/item flex items-center gap-2.5 cursor-pointer font-sans"
                  >
                    {renderTypeIcon(resolvedType)}
                    <span className="min-w-0 flex-1 truncate font-sans text-[13px] font-medium text-foreground">
                      {comp.name}
                    </span>
                    <span className="shrink-0 font-sans text-xs text-muted-foreground">
                      {resolvedType}
                    </span>
                    <AppTooltip
                      label={isCopied ? "Copied CLI command" : "Copy shadcn CLI command"}
                      side="left"
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Copy shadcn CLI command for ${comp.name}`}
                        onClick={(e) => handleCopyShadcnCli(e, slug)}
                        className="size-6 shrink-0 rounded-md text-muted-foreground opacity-70 hover:bg-background hover:text-foreground hover:opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100 sm:group-data-[selected=true]/item:opacity-100 focus-visible:opacity-100"
                      >
                        <span
                          className="t-icon-swap size-3.5"
                          data-state={isCopied ? "b" : "a"}
                          aria-hidden="true"
                        >
                          <span className="t-icon" data-icon="a">
                            <TerminalWindow className="size-3.5" weight="regular" aria-hidden="true" />
                          </span>
                          <span className="t-icon" data-icon="b">
                            <Check className="size-3.5 text-emerald-500" weight="bold" aria-hidden="true" />
                          </span>
                        </span>
                      </Button>
                    </AppTooltip>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {isSearching && onSelectTag && tags.length > 0 && (
          <>
            <CommandGroup heading="Tags">
              {tags.map((item) => {
                const TagIcon = getTagIcon(item.tag);
                return (
                  <CommandItem
                    key={`tag:${item.tag}`}
                    value={`tag ${item.tag}`}
                    keywords={[item.tag, "tag", "filter"]}
                    onSelect={() => {
                      onOpenChange(false);
                      onSelectTag(item.tag);
                    }}
                    className="flex items-center gap-2.5 cursor-pointer font-sans"
                  >
                    <TagIcon className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-sans text-[13px] font-medium text-foreground">
                      #{item.tag}
                    </span>
                    <span className="shrink-0 font-sans text-xs text-muted-foreground tabular-nums">
                      {item.count}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Navigation">
          <CommandItem
            value="component hub library home"
            onSelect={() => {
              onOpenChange(false);
              router.push("/");
            }}
            className="cursor-pointer font-sans"
          >
            <Stack className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
            <span>Component library</span>
          </CommandItem>
          <CommandItem
            value="workspace organization settings"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings");
            }}
            className="cursor-pointer font-sans"
          >
            <GearSix className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
            <span>Settings</span>
          </CommandItem>
          <CommandItem
            value="account profile"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/profile");
            }}
            className="cursor-pointer font-sans"
          >
            <User className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
            <span>Profile</span>
          </CommandItem>
          <CommandItem
            value="workspaces portals"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/workspaces");
            }}
            className="cursor-pointer font-sans"
          >
            <Folders className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
            <span>Workspaces</span>
          </CommandItem>
          <CommandItem
            value="team members roles"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/members");
            }}
            className="cursor-pointer font-sans"
          >
            <Users className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
            <span>Members</span>
          </CommandItem>
          <CommandItem
            value="api keys tokens"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/api-keys");
            }}
            className="cursor-pointer font-sans"
          >
            <Key className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
            <span>API keys</span>
          </CommandItem>
          <CommandItem
            value="ai usage credits"
            onSelect={() => {
              onOpenChange(false);
              router.push("/settings/usage");
            }}
            className="cursor-pointer font-sans"
          >
            <Pulse className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />
            <span>Usage</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>

      {/* Minimal Keyboard Footer */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-border bg-muted/30 px-3.5 py-2 text-xs text-muted-foreground font-sans">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-border bg-card px-1.5 font-sans text-[11px] font-medium leading-none text-muted-foreground shadow-[0_1px_0_0_var(--border)]">
              ↑↓
            </kbd>
            <span>Navigate</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-border bg-card px-1.5 font-sans text-[11px] font-medium leading-none text-muted-foreground shadow-[0_1px_0_0_var(--border)]">
              ↵
            </kbd>
            <span>Open</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border border-border bg-card px-1.5 font-sans text-[11px] font-medium leading-none text-muted-foreground shadow-[0_1px_0_0_var(--border)]">
              Esc
            </kbd>
            <span>Close</span>
          </span>
        </div>
        {!isSearching && allComponents.length > RECENT_LIMIT && (
          <span className="tabular-nums text-[11px]">
            {RECENT_LIMIT} of {allComponents.length} · Type to search all
          </span>
        )}
      </div>
    </CommandDialog>
  );
}
