"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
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
  Code,
  Cpu,
  Cube,
  CursorClick,
  Folders,
  GearSix,
  Key,
  MagicWand,
  Palette,
  Plus,
  Pulse,
  SquaresFour,
  Stack,
  TerminalWindow,
  User,
  Users,
} from "@phosphor-icons/react";

const RECENT_LIMIT = 6;
const SEARCH_COMPONENT_LIMIT = 12;
const SEARCH_TAG_LIMIT = 6;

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

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const lower = haystack.toLowerCase();
  return tokens.every((token) => lower.includes(token));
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
  initialQuery?: string;
}

interface ActionEntry {
  id: string;
  label: string;
  shortcut: string;
  keywords: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

interface NavEntry {
  id: string;
  label: string;
  href: string;
  keywords: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavEntry[] = [
  {
    id: "home",
    label: "Component library",
    href: "/",
    keywords: "component hub library home gallery",
    icon: <Stack className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
  {
    id: "studio",
    label: "Studio editor",
    href: "/studio",
    keywords: "studio editor ide code sandbox",
    icon: <Code className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
  {
    id: "design-system",
    label: "Design system",
    href: "/design-system",
    keywords: "design system tokens theme showcase",
    icon: <Palette className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings",
    keywords: "workspace organization settings preferences",
    icon: <GearSix className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
  {
    id: "profile",
    label: "Profile",
    href: "/settings/profile",
    keywords: "account profile user",
    icon: <User className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
  {
    id: "workspaces",
    label: "Workspaces",
    href: "/settings/workspaces",
    keywords: "workspaces portals projects",
    icon: <Folders className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
  {
    id: "members",
    label: "Members",
    href: "/settings/members",
    keywords: "team members roles invites",
    icon: <Users className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
  {
    id: "api-keys",
    label: "API keys",
    href: "/settings/api-keys",
    keywords: "api keys tokens auth",
    icon: <Key className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
  {
    id: "usage",
    label: "Usage",
    href: "/settings/usage",
    keywords: "ai usage credits quota billing",
    icon: <Pulse className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
  },
];

export function CommandPaletteDialog({
  open,
  onOpenChange,
  onOpenMcpConnect,
  onOpenCreateComponent,
  tags = [],
  onSelectTag,
  initialQuery = "",
}: CommandPaletteDialogProps) {
  const router = useRouter();
  const userComponents = useStudioStore((s) => s.userComponents);
  const loadComponent = useStudioStore((s) => s.loadComponent);

  const [query, setQuery] = useState(initialQuery);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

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
      setQuery(initialQuery);
    }
  }, [open, initialQuery]);

  // Always keep scroll anchored at the top when the query changes (never jump down)
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [query, open]);

  const queryTokens = useMemo(
    () =>
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [query]
  );
  const isSearching = queryTokens.length > 0;
  const trimmedQuery = query.trim().toLowerCase();

  // Precompute normalized metadata once per component list update
  const indexedComponents = useMemo(() => {
    const list = Object.values(userComponents || {}).sort(
      (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
    );
    return list.map((comp) => {
      const slug = comp.repoSlug || toClientSlug(comp.name, comp.id);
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
      const haystack = `${comp.name} ${slug} ${resolvedType} ${resolvedTags.join(" ")} ${comp.category || ""}`;
      return {
        comp,
        slug,
        resolvedType,
        resolvedTags,
        nameLower: comp.name.toLowerCase(),
        slugLower: slug.toLowerCase(),
        haystack,
      };
    });
  }, [userComponents]);

  // Strict deterministic component filtering + smart relevance ordering
  const { visibleComponents, totalMatchedComponents } = useMemo(() => {
    if (!isSearching) {
      return {
        visibleComponents: indexedComponents.slice(0, RECENT_LIMIT),
        totalMatchedComponents: indexedComponents.length,
      };
    }

    const matched = indexedComponents.filter((entry) =>
      matchesAllTokens(entry.haystack, queryTokens)
    );

    // Rank exact/prefix name matches first, then name/slug contains, then tag/type matches
    matched.sort((a, b) => {
      const score = (e: typeof a) => {
        if (e.nameLower === trimmedQuery || e.slugLower === trimmedQuery) return 0;
        if (e.nameLower.startsWith(trimmedQuery) || e.slugLower.startsWith(trimmedQuery)) return 1;
        if (e.nameLower.includes(trimmedQuery) || e.slugLower.includes(trimmedQuery)) return 2;
        return 3;
      };
      return score(a) - score(b);
    });

    return {
      visibleComponents: matched.slice(0, SEARCH_COMPONENT_LIMIT),
      totalMatchedComponents: matched.length,
    };
  }, [indexedComponents, isSearching, queryTokens, trimmedQuery]);

  // Actions filtered strictly
  const visibleActions = useMemo<ActionEntry[]>(() => {
    const items: ActionEntry[] = [];
    if (onOpenCreateComponent) {
      items.push({
        id: "new-component",
        label: "New component",
        shortcut: "Create",
        keywords: "new component create add",
        icon: <Plus className="size-4 text-muted-foreground" weight="regular" aria-hidden="true" />,
        onSelect: () => {
          onOpenChange(false);
          onOpenCreateComponent();
        },
      });
    }
    if (onOpenMcpConnect) {
      items.push({
        id: "connect-mcp",
        label: "Connect MCP",
        shortcut: "AI",
        keywords: "mcp connector connect ai server",
        icon: <Cpu className="size-4 text-muted-foreground" weight="duotone" aria-hidden="true" />,
        onSelect: () => {
          onOpenChange(false);
          onOpenMcpConnect();
        },
      });
    }
    if (!isSearching) return items;
    return items.filter((item) =>
      matchesAllTokens(`${item.label} ${item.keywords}`, queryTokens)
    );
  }, [onOpenCreateComponent, onOpenMcpConnect, onOpenChange, isSearching, queryTokens]);

  // Tags shown only when searching and strictly matching
  const visibleTags = useMemo(() => {
    if (!isSearching || !onSelectTag || tags.length === 0) return [];
    return tags
      .filter((item) => matchesAllTokens(item.tag, queryTokens))
      .slice(0, SEARCH_TAG_LIMIT);
  }, [isSearching, onSelectTag, tags, queryTokens]);

  // Navigation filtered strictly (compact top destinations in idle, full match when searching)
  const visibleNavItems = useMemo(() => {
    if (!isSearching) {
      return NAV_ITEMS.filter((item) =>
        item.id === "studio" || item.id === "design-system" || item.id === "settings"
      );
    }
    return NAV_ITEMS.filter((item) =>
      matchesAllTokens(`${item.label} ${item.keywords}`, queryTokens)
    );
  }, [isSearching, queryTokens]);

  const totalVisibleMatches =
    visibleActions.length +
    visibleComponents.length +
    visibleTags.length +
    visibleNavItems.length;

  const sections: React.ReactNode[] = [];

  if (visibleActions.length > 0) {
    sections.push(
      <CommandGroup key="actions" heading="Actions">
        {visibleActions.map((action) => (
          <CommandItem
            key={action.id}
            value={action.label}
            onSelect={action.onSelect}
            className="cursor-pointer font-sans"
          >
            {action.icon}
            <span>{action.label}</span>
            <CommandShortcut>{action.shortcut}</CommandShortcut>
          </CommandItem>
        ))}
      </CommandGroup>
    );
  }

  if (visibleComponents.length > 0) {
    sections.push(
      <CommandGroup
        key="components"
        heading={
          isSearching
            ? `Components (${totalMatchedComponents})`
            : "Recent components"
        }
      >
        {visibleComponents.map(({ comp, slug, resolvedType, resolvedTags }) => {
          const isCopied = copiedSlug === slug;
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
    );
  }

  if (visibleTags.length > 0 && onSelectTag) {
    sections.push(
      <CommandGroup key="tags" heading="Tags">
        {visibleTags.map((item) => {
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
                {`#${item.tag}`}
              </span>
              <span className="shrink-0 font-sans text-xs text-muted-foreground tabular-nums">
                {item.count}
              </span>
            </CommandItem>
          );
        })}
      </CommandGroup>
    );
  }

  if (visibleNavItems.length > 0) {
    sections.push(
      <CommandGroup key="navigation" heading="Navigation">
        {visibleNavItems.map((nav) => (
          <CommandItem
            key={nav.id}
            value={`${nav.label} ${nav.keywords}`}
            onSelect={() => {
              onOpenChange(false);
              router.push(nav.href);
            }}
            className="cursor-pointer font-sans"
          >
            {nav.icon}
            <span>{nav.label}</span>
          </CommandItem>
        ))}
      </CommandGroup>
    );
  }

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
      shouldFilter={false}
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

      <CommandList
        ref={listRef}
        className="sidebar-scroll max-h-[380px] py-1"
      >
        {totalVisibleMatches === 0 ? (
          <div className="py-12 px-4 text-center font-sans text-sm text-muted-foreground">
            No results for &ldquo;{query.trim()}&rdquo;.
          </div>
        ) : (
          sections.map((section, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <CommandSeparator />}
              {section}
            </React.Fragment>
          ))
        )}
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
        <span className="tabular-nums text-[11px]">
          {isSearching
            ? `${totalMatchedComponents > visibleComponents.length ? `Top ${visibleComponents.length} of ${totalMatchedComponents}` : totalMatchedComponents} ${totalMatchedComponents === 1 ? "component" : "components"}`
            : `${Math.min(RECENT_LIMIT, indexedComponents.length)} of ${indexedComponents.length} · Type to search all`}
        </span>
      </div>
    </CommandDialog>
  );
}
