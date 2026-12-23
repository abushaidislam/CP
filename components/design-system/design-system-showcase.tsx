"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarRail,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from "@/components/ui/command";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  AppTooltip,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AppLogo } from "@/components/ui/app-logo";
import { useAppTheme } from "@/lib/hooks/use-app-theme";
import { useAppVersionLabel } from "@/components/app-version-provider";
import {
  ArrowLeft,
  Palette,
  Type,
  Square,
  Ruler,
  MousePointerClick,
  LayoutGrid,
  FormInput,
  TerminalSquare,
  Compass,
  Layers,
  Table as TableIcon,
  SunMoon,
  Sparkles,
  Search,
  ChevronDown,
  Check,
  Info,
} from "lucide-react";

const NAV_GROUPS = [
  {
    label: "Foundations",
    items: [
      { id: "overview", label: "Overview", icon: Sparkles },
      { id: "colors", label: "Colors", icon: Palette },
      { id: "typography", label: "Typography", icon: Type },
      { id: "radius", label: "Radius", icon: Square },
      { id: "spacing", label: "Spacing", icon: Ruler },
    ],
  },
  {
    label: "Components",
    items: [
      { id: "buttons", label: "Buttons", icon: MousePointerClick },
      { id: "cards", label: "Cards", icon: LayoutGrid },
      { id: "forms", label: "Forms", icon: FormInput },
      { id: "command", label: "Command", icon: TerminalSquare },
      { id: "navigation", label: "Navigation", icon: Compass },
      { id: "overlays", label: "Overlays", icon: Layers },
      { id: "tables", label: "Tables", icon: TableIcon },
    ],
  },
] as const;

const CORE_COLOR_TOKENS = [
  { name: "background", cssVar: "--background", bg: "bg-background", fg: "text-foreground" },
  { name: "foreground", cssVar: "--foreground", bg: "bg-foreground", fg: "text-background" },
  { name: "card", cssVar: "--card", bg: "bg-card", fg: "text-card-foreground" },
  { name: "popover", cssVar: "--popover", bg: "bg-popover", fg: "text-popover-foreground" },
  { name: "primary", cssVar: "--primary", bg: "bg-primary", fg: "text-primary-foreground" },
  { name: "secondary", cssVar: "--secondary", bg: "bg-secondary", fg: "text-secondary-foreground" },
  { name: "muted", cssVar: "--muted", bg: "bg-muted", fg: "text-muted-foreground" },
  { name: "accent", cssVar: "--accent", bg: "bg-accent", fg: "text-accent-foreground" },
  { name: "destructive", cssVar: "--destructive", bg: "bg-destructive", fg: "text-destructive-foreground" },
  { name: "border", cssVar: "--border", bg: "bg-border", fg: "text-foreground" },
  { name: "input", cssVar: "--input", bg: "bg-input", fg: "text-foreground" },
  { name: "ring", cssVar: "--ring", bg: "bg-ring", fg: "text-background" },
] as const;

const CHART_TOKENS = [
  { name: "chart-1", cssVar: "--chart-1", bg: "bg-chart-1" },
  { name: "chart-2", cssVar: "--chart-2", bg: "bg-chart-2" },
  { name: "chart-3", cssVar: "--chart-3", bg: "bg-chart-3" },
  { name: "chart-4", cssVar: "--chart-4", bg: "bg-chart-4" },
  { name: "chart-5", cssVar: "--chart-5", bg: "bg-chart-5" },
] as const;

const SIDEBAR_TOKENS = [
  { name: "sidebar", cssVar: "--sidebar", bg: "bg-sidebar", fg: "text-sidebar-foreground" },
  { name: "sidebar-primary", cssVar: "--sidebar-primary", bg: "bg-sidebar-primary", fg: "text-sidebar-primary-foreground" },
  { name: "sidebar-accent", cssVar: "--sidebar-accent", bg: "bg-sidebar-accent", fg: "text-sidebar-accent-foreground" },
  { name: "sidebar-border", cssVar: "--sidebar-border", bg: "bg-sidebar-border", fg: "text-sidebar-foreground" },
  { name: "sidebar-ring", cssVar: "--sidebar-ring", bg: "bg-sidebar-ring", fg: "text-background" },
] as const;

const RADIUS_TOKENS = [
  { name: "rounded-md", desc: "Controls, inputs, badges" },
  { name: "rounded-lg", desc: "Menus, tabs, popovers" },
  { name: "rounded-xl", desc: "Cards, dialogs, panels" },
  { name: "rounded-full", desc: "Avatars, dots, pills" },
] as const;

const SPACING_SCALE = [
  { token: "1", px: "4px", widthClass: "w-1" },
  { token: "2", px: "8px", widthClass: "w-2" },
  { token: "3", px: "12px", widthClass: "w-3" },
  { token: "4", px: "16px", widthClass: "w-4" },
  { token: "6", px: "24px", widthClass: "w-6" },
  { token: "8", px: "32px", widthClass: "w-8" },
  { token: "12", px: "48px", widthClass: "w-12" },
  { token: "16", px: "64px", widthClass: "w-16" },
] as const;

const PRIMITIVES_TABLE = [
  { name: "Button", category: "Actions", status: "Canonical", source: "components/ui/button.tsx" },
  { name: "Sidebar", category: "Navigation", status: "New York", source: "components/ui/sidebar.tsx" },
  { name: "Sheet", category: "Overlay", status: "New York", source: "components/ui/sheet.tsx" },
  { name: "Command", category: "Search", status: "New York", source: "components/ui/command.tsx" },
  { name: "Table", category: "Data", status: "New York", source: "components/ui/table.tsx" },
] as const;

export function DesignSystemShowcase() {
  const appVersionLabel = useAppVersionLabel();
  const { isDark, toggleTheme } = useAppTheme();
  const [activeSection, setActiveSection] = useState<string>("overview");
  const [commandDialogOpen, setCommandDialogOpen] = useState(false);
  const [demoDialogOpen, setDemoDialogOpen] = useState(false);
  const [inspectedCard, setInspectedCard] = useState(false);
  const [verifiedRunCount, setVerifiedRunCount] = useState(0);
  const [switchChecked, setSwitchChecked] = useState(true);
  const [checkboxChecked, setCheckboxChecked] = useState(true);
  const [selectedFramework, setSelectedFramework] = useState("nextjs");

  useEffect(() => {
    const sectionIds = [...NAV_GROUPS[0].items, ...NAV_GROUPS[1].items].map(
      (item) => item.id
    );
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-80px 0px -65% 0px", threshold: 0.05 }
    );

    for (const el of elements) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        setCommandDialogOpen((prev) => !prev);
      } else if (key === "o") {
        e.preventDefault();
        setDemoDialogOpen((prev) => !prev);
      } else if (key === "f") {
        const input = document.getElementById("ds-input") as HTMLInputElement | null;
        if (input) {
          e.preventDefault();
          input.scrollIntoView({ behavior: "smooth", block: "center" });
          input.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleExportPayload = async () => {
    const payload = JSON.stringify(
      {
        version: appVersionLabel,
        theme: isDark ? "dark" : "light",
        radii: RADIUS_TOKENS.map((r) => r.name),
        colors: CORE_COLOR_TOKENS.map((c) => c.cssVar),
      },
      null,
      2
    );
    try {
      if (!navigator?.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(payload);
      toast.success("Exported token payload to clipboard.");
    } catch {
      toast.error("Failed to copy token payload to clipboard.");
    }
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-2">
          <div className="flex items-center gap-1.5 overflow-hidden group-data-[collapsible=icon]:justify-center">
            <AppLogo size="md" className="size-8 shrink-0" />
            <div className="flex flex-col min-w-0 group-data-[collapsible=icon]:hidden">
              <span className="font-sans text-[13px] font-semibold text-sidebar-foreground truncate">
                Design System
              </span>
              <span className="font-sans text-[11px] tabular-nums text-muted-foreground truncate">
                {appVersionLabel} · Neutral
              </span>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent>
          {NAV_GROUPS.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {group.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          isActive={activeSection === item.id}
                          tooltip={item.label}
                          onClick={() => scrollToSection(item.id)}
                          className="font-sans text-[13px]"
                        >
                          <Icon className="size-4" aria-hidden="true" />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Back to Hub" className="font-sans text-[13px]">
                <Link href="/">
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  <span>Back to Component Hub</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0 bg-background text-foreground font-sans">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 studio-glass-header px-4 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <SidebarTrigger className="size-8" />
            <Separator orientation="vertical" className="h-4" />
            <Breadcrumb>
              <BreadcrumbList className="text-[13px]">
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/">Component Studio</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-medium">Design System</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="outline" className="hidden sm:inline-flex font-sans text-xs">
              {isDark ? "Dark Mode" : "Light Mode"}
            </Badge>
            <ThemeToggle />
          </div>
        </header>

        {/* Main Showcase Content */}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 py-8 sm:px-8 focus:outline-none"
        >
          {/* 1. Overview */}
          <section id="overview" className="scroll-mt-20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  CANONICAL THEME SYSTEM
                </span>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  Component Studio Design System
                </h1>
                <p className="max-w-2xl text-sm text-muted-foreground leading-relaxed">
                  Built on Tailwind CSS v4, canonical Neutral OKLCH semantic tokens, and official shadcn/ui New York primitives with Geist Sans UI typography and strictly scoped Geist Mono code surfaces.
                </p>
              </div>
              <Card className="w-full sm:w-auto">
                <CardContent className="flex items-center justify-between gap-4 p-4">
                  <div className="flex items-center gap-2.5">
                    <SunMoon className="size-4 text-muted-foreground" aria-hidden="true" />
                    <div>
                      <p className="text-[13px] font-medium text-foreground">Theme Mode</p>
                      <p className="text-xs text-muted-foreground">
                        {isDark ? "Neutral Dark (.dark)" : "Neutral Light (:root)"}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => toggleTheme(e)}
                    className="font-sans"
                  >
                    Toggle {isDark ? "Light" : "Dark"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </section>

          <Separator />

          {/* 2. Colors */}
          <section id="colors" className="scroll-mt-20 space-y-6">
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                01 · SEMANTIC TOKENS
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Colors</h2>
              <p className="text-sm text-muted-foreground">
                All UI surfaces use semantic OKLCH CSS variables from <code className="font-mono text-foreground">app/globals.css</code>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {CORE_COLOR_TOKENS.map((tok) => (
                <div
                  key={tok.name}
                  className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
                >
                  <div className={`flex h-14 items-end p-2.5 ${tok.bg} ${tok.fg}`}>
                    <span className="font-mono text-[11px] font-medium">{tok.cssVar}</span>
                  </div>
                  <div className="px-3 py-2">
                    <p className="text-[13px] font-medium text-foreground">{tok.name}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-foreground">Chart Palette (chart-1 .. chart-5)</h3>
              <div className="grid grid-cols-5 gap-2.5">
                {CHART_TOKENS.map((tok) => (
                  <div key={tok.name} className="overflow-hidden rounded-lg border border-border shadow-xs">
                    <div className={`h-10 ${tok.bg}`} />
                    <div className="bg-card px-2.5 py-1.5">
                      <span className="font-mono text-[11px] text-muted-foreground">{tok.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-foreground">Sidebar Tokens (sidebar-*)</h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {SIDEBAR_TOKENS.map((tok) => (
                  <div key={tok.name} className="overflow-hidden rounded-lg border border-border shadow-xs">
                    <div className={`flex h-10 items-end p-2 ${tok.bg} ${tok.fg}`}>
                      <span className="font-mono text-[11px]">{tok.cssVar}</span>
                    </div>
                    <div className="bg-card px-2.5 py-1.5">
                      <span className="text-xs font-medium text-foreground">{tok.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <Separator />

          {/* 3. Typography */}
          <section id="typography" className="scroll-mt-20 space-y-5">
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                02 · TYPE HIERARCHY
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Typography</h2>
              <p className="text-sm text-muted-foreground">
                Geist Sans (<code className="font-mono text-foreground">font-sans</code>) is mandatory for all UI chrome; Geist Mono (<code className="font-mono text-foreground">font-mono</code>) is restricted to eyebrows, code, CLI strings, and paths/shortcuts.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Geist Sans (UI Chrome)</CardTitle>
                  <CardDescription className="text-sm">
                    Headings, body copy, buttons, tabs, badges, and numeric counters.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 font-sans">
                  <p className="text-xl font-semibold tracking-tight">Page Title (xl · 20px)</p>
                  <p className="text-lg font-semibold tracking-tight">Section Title (lg · 18px)</p>
                  <p className="text-sm text-foreground">Body copy regular (sm · 14px)</p>
                  <p className="text-[13px] font-medium text-foreground">Default control label (13px)</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Secondary metadata &amp; counts (xs · 12px): 1,240 lines · 98.4%
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Geist Mono (Strictly Scoped)</CardTitle>
                  <CardDescription className="text-sm">
                    Mono eyebrows, raw code, CLI commands, slugs, paths, and kbd.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    MONO EYEBROW LABEL
                  </div>
                  <pre className="rounded-md border border-border bg-muted p-2.5 font-mono text-xs text-foreground overflow-x-auto">
                    bun x shadcn@latest add sidebar
                  </pre>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>Slug:</span>
                    <code className="font-mono text-foreground">interactive-button</code>
                    <span>Shortcut:</span>
                    <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                      ⌘K
                    </kbd>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          <Separator />

          {/* 4. Radius & 5. Spacing */}
          <div className="grid gap-8 md:grid-cols-2">
            <section id="radius" className="scroll-mt-20 space-y-4">
              <div className="space-y-1">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  03 · SHAPE
                </span>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Radius</h2>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {RADIUS_TOKENS.map((r) => (
                  <div key={r.name} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-xs">
                    <div className={`size-9 shrink-0 border border-border bg-muted ${r.name}`} />
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-medium text-foreground truncate">{r.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{r.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="spacing" className="scroll-mt-20 space-y-4">
              <div className="space-y-1">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  04 · RHYTHM
                </span>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Spacing</h2>
              </div>
              <Card>
                <CardContent className="space-y-2.5 p-4">
                  {SPACING_SCALE.map((s) => (
                    <div key={s.token} className="flex items-center gap-3 text-xs">
                      <span className="w-8 font-mono text-xs text-muted-foreground">{s.token}</span>
                      <div className={`h-3 rounded-xs bg-foreground/80 ${s.widthClass}`} />
                      <span className="text-xs text-muted-foreground tabular-nums">{s.px}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </section>
          </div>

          <Separator />

          {/* 6. Buttons */}
          <section id="buttons" className="scroll-mt-20 space-y-4">
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                05 · ACTIONS
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Buttons</h2>
              <p className="text-sm text-muted-foreground">
                Standard controls are <code className="font-mono text-foreground">h-9</code>, compact toolbar controls are <code className="font-mono text-foreground">h-8</code>, and header icon actions use borderless <code className="font-mono text-foreground">ghost</code> buttons.
              </p>
            </div>

            <Card>
              <CardContent className="space-y-5 p-5">
                <div className="space-y-2.5">
                  <p className="text-[13px] font-medium text-muted-foreground">Variants</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="default">Default</Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="outline">Outline</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="destructive">Destructive</Button>
                    <Button variant="link">Link</Button>
                    <Button variant="pill">Pill</Button>
                    <Button variant="pill-secondary">Pill Secondary</Button>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2.5">
                  <p className="text-[13px] font-medium text-muted-foreground">Sizes</p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Button size="sm">Small (h-8)</Button>
                    <Button size="default">Default (h-9)</Button>
                    <Button size="lg">Large (h-10)</Button>
                    <Button size="icon" variant="ghost" aria-label="Icon button">
                      <Check aria-hidden="true" />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label="Small icon button">
                      <Info aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          <Separator />

          {/* 7. Cards */}
          <section id="cards" className="scroll-mt-20 space-y-4">
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                06 · SURFACES
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Cards</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Registry Component</CardTitle>
                  <CardDescription className="text-sm">
                    Standard card container using semantic card tokens.
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {inspectedCard
                    ? "Token inspection active: rounded-xl, border-border, bg-card, shadow-xs."
                    : "Supports structured header, body, and footer slots with unified rounded-xl framing and subtle shadow depth."}
                </CardContent>
                <CardFooter className="justify-between">
                  <Badge variant="secondary">v1.0</Badge>
                  <Button
                    size="sm"
                    variant={inspectedCard ? "secondary" : "outline"}
                    aria-pressed={inspectedCard}
                    onClick={() => {
                      const next = !inspectedCard;
                      setInspectedCard(next);
                      toast.success(
                        next
                          ? "Showing card token breakdown."
                          : "Closed card token breakdown."
                      );
                    }}
                  >
                    {inspectedCard ? "Hide tokens" : "Inspect"}
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Status Summary</CardTitle>
                  <CardDescription className="text-sm">
                    Live workspace telemetry card.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    TypeScript Check{verifiedRunCount > 0 ? ` (run #${verifiedRunCount})` : ""}
                  </span>
                  <Badge variant="success">0 Errors</Badge>
                </CardContent>
                <CardFooter>
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      const next = verifiedRunCount + 1;
                      setVerifiedRunCount(next);
                      toast.success(
                        `Verification run #${next} passed with 0 errors.`
                      );
                    }}
                  >
                    Run Verification
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </section>

          <Separator />

          {/* 8. Forms */}
          <section id="forms" className="scroll-mt-20 space-y-4">
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                07 · INPUTS &amp; CONTROLS
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Forms</h2>
            </div>
            <Card>
              <CardContent className="grid gap-5 p-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="ds-input" className="text-[13px]">Component Name</Label>
                  <Input id="ds-input" placeholder="e.g. Interactive Card" />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ds-select" className="text-[13px]">Target Runtime</Label>
                  <Select value={selectedFramework} onValueChange={setSelectedFramework}>
                    <SelectTrigger id="ds-select" className="w-full">
                      <SelectValue placeholder="Select framework" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nextjs">Next.js 16 (App Router)</SelectItem>
                      <SelectItem value="react">React 19</SelectItem>
                      <SelectItem value="vite">Vite + Tailwind v4</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="ds-textarea" className="text-[13px]">Description</Label>
                  <Textarea
                    id="ds-textarea"
                    placeholder="Describe component props, variants, and accessibility behavior..."
                    rows={3}
                  />
                </div>

                <div className="flex items-center gap-2.5">
                  <Checkbox
                    id="ds-checkbox"
                    checked={checkboxChecked}
                    onCheckedChange={(v) => setCheckboxChecked(Boolean(v))}
                  />
                  <Label htmlFor="ds-checkbox" className="text-[13px] font-normal">
                    Enable strict TypeScript props validation
                  </Label>
                </div>

                <div className="flex items-center justify-between gap-2.5">
                  <Label htmlFor="ds-switch" className="text-[13px] font-normal">
                    Live Sandbox Auto-Reload
                  </Label>
                  <Switch
                    id="ds-switch"
                    checked={switchChecked}
                    onCheckedChange={setSwitchChecked}
                  />
                </div>
              </CardContent>
            </Card>
          </section>

          <Separator />

          {/* 9. Command */}
          <section id="command" className="scroll-mt-20 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  08 · PALETTE
                </span>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">Command</h2>
              </div>
              <Button variant="outline" size="sm" onClick={() => setCommandDialogOpen(true)}>
                <Search className="size-3.5" aria-hidden="true" />
                <span>Open CommandDialog</span>
              </Button>
            </div>

            <Command className="rounded-xl border border-border shadow-xs">
              <CommandInput placeholder="Search design system primitives..." />
              <CommandList>
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup heading="Primitives">
                  <CommandItem onSelect={() => scrollToSection("buttons")}>
                    <span>Button</span>
                    <CommandShortcut>⌘B</CommandShortcut>
                  </CommandItem>
                  <CommandItem onSelect={() => scrollToSection("forms")}>
                    <span>Select &amp; Input</span>
                    <CommandShortcut>⌘F</CommandShortcut>
                  </CommandItem>
                  <CommandItem onSelect={() => scrollToSection("overlays")}>
                    <span>Dialog &amp; Sheet</span>
                    <CommandShortcut>⌘O</CommandShortcut>
                  </CommandItem>
                </CommandGroup>
              </CommandList>
            </Command>

            <CommandDialog open={commandDialogOpen} onOpenChange={setCommandDialogOpen}>
              <CommandInput placeholder="Jump to section..." />
              <CommandList>
                <CommandEmpty>No section found.</CommandEmpty>
                <CommandGroup heading="Sections">
                  {[...NAV_GROUPS[0].items, ...NAV_GROUPS[1].items].map((item) => (
                    <CommandItem
                      key={item.id}
                      onSelect={() => {
                        setCommandDialogOpen(false);
                        scrollToSection(item.id);
                      }}
                    >
                      <span>{item.label}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </CommandDialog>
          </section>

          <Separator />

          {/* 10. Navigation */}
          <section id="navigation" className="scroll-mt-20 space-y-4">
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                09 · WAYFINDING
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Navigation</h2>
            </div>

            <Card>
              <CardContent className="space-y-5 p-5">
                <div className="space-y-2">
                  <p className="text-[13px] font-medium text-muted-foreground">Breadcrumb</p>
                  <Breadcrumb>
                    <BreadcrumbList className="text-[13px]">
                      <BreadcrumbItem>
                        <BreadcrumbLink href="/">Hub</BreadcrumbLink>
                      </BreadcrumbItem>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem>
                        <BreadcrumbLink href="/studio">Studio</BreadcrumbLink>
                      </BreadcrumbItem>
                      <BreadcrumbSeparator />
                      <BreadcrumbItem>
                        <BreadcrumbPage>Design System</BreadcrumbPage>
                      </BreadcrumbItem>
                    </BreadcrumbList>
                  </Breadcrumb>
                </div>

                <Separator />

                <div className="space-y-2">
                  <p className="text-[13px] font-medium text-muted-foreground">Tabs</p>
                  <Tabs defaultValue="tokens">
                    <TabsList>
                      <TabsTrigger value="tokens">Tokens</TabsTrigger>
                      <TabsTrigger value="primitives">Primitives</TabsTrigger>
                      <TabsTrigger value="sidebar">Sidebar</TabsTrigger>
                    </TabsList>
                    <TabsContent value="tokens" className="pt-2 text-sm text-muted-foreground">
                      Semantic OKLCH color, radius, and typography tokens.
                    </TabsContent>
                    <TabsContent value="primitives" className="pt-2 text-sm text-muted-foreground">
                      Accessible Radix UI + shadcn New York primitives.
                    </TabsContent>
                    <TabsContent value="sidebar" className="pt-2 text-sm text-muted-foreground">
                      Collapsible left navigation powered by <code className="font-mono text-foreground">SidebarProvider</code>.
                    </TabsContent>
                  </Tabs>
                </div>
              </CardContent>
            </Card>
          </section>

          <Separator />

          {/* 11. Overlays */}
          <section id="overlays" className="scroll-mt-20 space-y-4">
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                10 · LAYERS
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Overlays</h2>
            </div>

            <Card>
              <CardContent className="flex flex-wrap items-center gap-3 p-5">
                <Dialog open={demoDialogOpen} onOpenChange={setDemoDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">Open Dialog</Button>
                  </DialogTrigger>
                  <DialogContent className="w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col">
                    <DialogHeader>
                      <DialogTitle>Canonical Dialog</DialogTitle>
                      <DialogDescription>
                        Centered overlay with responsive max-width and vertical scrolling.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button
                        size="sm"
                        onClick={() => {
                          setDemoDialogOpen(false);
                          toast.success("Dialog action confirmed.");
                        }}
                      >
                        Confirm
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm">Open AlertDialog</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirm Action</AlertDialogTitle>
                      <AlertDialogDescription>
                        AlertDialog interrupts the user for destructive or irreversible operations.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction>Continue</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm">Open Sheet</Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                    <SheetHeader>
                      <SheetTitle>Slide-Over Sheet</SheetTitle>
                      <SheetDescription>
                        Used for Version History and secondary inspection drawers.
                      </SheetDescription>
                    </SheetHeader>
                  </SheetContent>
                </Sheet>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">Open Popover</Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 text-[13px]">
                    Lightweight contextual popover anchored to its trigger.
                  </PopoverContent>
                </Popover>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      <span>DropdownMenu</span>
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() => {
                        toast.success("Duplicated specimen item.");
                      }}
                    >
                      Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        void handleExportPayload();
                      }}
                    >
                      Export Payload
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <AppTooltip label="Inverted monochrome tooltip with shortcut" shortcut="⌘K">
                  <Button variant="secondary" size="sm">Hover Tooltip</Button>
                </AppTooltip>
              </CardContent>
            </Card>
          </section>

          <Separator />

          {/* 12. Tables */}
          <section id="tables" className="scroll-mt-20 space-y-4 pb-12">
            <div className="space-y-1">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                11 · STRUCTURED DATA
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">Tables</h2>
            </div>

            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Primitive</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Style</TableHead>
                    <TableHead>Source Path</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {PRIMITIVES_TABLE.map((row) => (
                    <TableRow key={row.name}>
                      <TableCell className="text-[13px] font-medium text-foreground">{row.name}</TableCell>
                      <TableCell className="text-[13px] text-muted-foreground">{row.category}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{row.status}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {row.source}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
