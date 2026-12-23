import { mock, describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import type { UserComponent } from "@/lib/store/studio-store";
import { APP_VERSION_LABEL } from "@/lib/app-version";

// Mock missing node_modules packages in Bun test environment
mock.module("sonner", () => ({
  toast: {
    success: () => {},
    error: () => {},
    info: () => {},
  },
}));

const actualRadix = await import("radix-ui");
mock.module("radix-ui", () => ({
  ...actualRadix,
  Slot: {
    Root: ({ children, ...props }: any) =>
      React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<any>, props)
        : <span {...props}>{children}</span>,
  },
  Dialog: {
    Root: ({ open, children }: any) => (open ? <div>{children}</div> : null),
    Trigger: ({ children }: any) => <>{children}</>,
    Close: ({ children }: any) => <>{children}</>,
    Portal: ({ children }: any) => <>{children}</>,
    Overlay: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    Content: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    Title: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    Description: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}));

const CommandPrimitiveMock: any = ({ children, className }: any) => (
  <div className={className} data-testid="command-root">
    {children}
  </div>
);
CommandPrimitiveMock.Input = ({ value, onValueChange, placeholder, className }: any) => (
  <input
    value={value}
    onChange={(e) => onValueChange?.(e.target.value)}
    placeholder={placeholder}
    className={className}
  />
);
CommandPrimitiveMock.List = ({ children, className }: any) => (
  <div className={className}>{children}</div>
);
CommandPrimitiveMock.Empty = ({ children, className }: any) => (
  <div className={className}>{children}</div>
);
CommandPrimitiveMock.Group = ({ children, heading, className }: any) => (
  <div className={className} data-heading={heading}>
    {heading && <div>{heading}</div>}
    {children}
  </div>
);
CommandPrimitiveMock.Separator = () => <hr />;
CommandPrimitiveMock.Item = ({ children, value, keywords, className }: any) => (
  <div
    className={className}
    data-command-value={value}
    data-command-keywords={Array.isArray(keywords) ? keywords.join(",") : ""}
  >
    {children}
  </div>
);

mock.module("cmdk", () => ({
  Command: CommandPrimitiveMock,
}));

// Track button clicks and input changes
const buttonClickMap = new Map<string, (e?: any) => void>();
let lastInputOnChange: ((e: any) => void) | null = null;
let lastInputValue: string | undefined = undefined;

// Mock @/components/ui/dialog
mock.module(import.meta.resolve("@/components/ui/dialog"), () => ({
  Dialog: ({ open, children }: any) =>
    open ? <div data-testid="dialog-root">{children}</div> : null,
  DialogContent: ({ children, className }: any) => (
    <div className={className} data-testid="dialog-content">
      {children}
    </div>
  ),
  DialogHeader: ({ children, className }: any) => <div className={className}>{children}</div>,
  DialogTitle: ({ children, className }: any) => <h2 className={className}>{children}</h2>,
  DialogDescription: ({ children, className }: any) => <p className={className}>{children}</p>,
  DialogFooter: ({ children, className }: any) => <div className={className}>{children}</div>,
  DialogClose: ({ children }: any) => <button type="button">{children}</button>,
}));

// Mock @/components/ui/dropdown-menu
mock.module(import.meta.resolve("@/components/ui/dropdown-menu"), () => ({
  DropdownMenu: ({ children }: any) => <div data-testid="dropdown-root">{children}</div>,
  DropdownMenuTrigger: ({ children, asChild }: any) => <div data-testid="dropdown-trigger">{children}</div>,
  DropdownMenuContent: ({ children, className }: any) => (
    <div className={className} data-testid="dropdown-content">
      {children}
    </div>
  ),
    DropdownMenuItem: ({ children, onClick, onSelect, className, disabled, variant }: any) => {
      const extractText = (node: any): string => {
        if (!node) return "";
        if (typeof node === "string") return node;
        if (typeof node === "number") return String(node);
        if (Array.isArray(node)) return node.map(extractText).join(" ");
        if (node.props && node.props.children) return extractText(node.props.children);
        return "";
      };
      const text = extractText(children).trim();
      const handler = onClick || onSelect;
      if (handler) {
        buttonClickMap.set(`menu:${text}`, handler);
      }
      return (
        <div
          role="menuitem"
          data-disabled={disabled}
          data-variant={variant}
          onClick={handler}
          className={className}
        >
          {children}
        </div>
      );
    },
  DropdownMenuGroup: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSub: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSubTrigger: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSubContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuLabel: ({ children }: any) => <div>{children}</div>,
}));

// Mock @/components/ui/button
mock.module(import.meta.resolve("@/components/ui/button"), () => ({
  Button: ({ children, onClick, type, className, variant, size, asChild, ...props }: any) => {
    const extractText = (node: any): string => {
      if (!node) return "";
      if (typeof node === "string") return node;
      if (typeof node === "number") return String(node);
      if (Array.isArray(node)) return node.map(extractText).join(" ");
      if (node.props && node.props.children) return extractText(node.props.children);
      return "";
    };

    const text = extractText(children).trim();
    const ariaLabel = props["aria-label"] || "";
    const testId = props["data-testid"] || "";

    if (onClick) {
      if (text) buttonClickMap.set(text, onClick);
      if (ariaLabel) buttonClickMap.set(ariaLabel, onClick);
      if (testId) buttonClickMap.set(testId, onClick);

      if (text.includes("New Component")) buttonClickMap.set("New Component", onClick);
      if (text.includes("Preview")) buttonClickMap.set("Preview", onClick);
      if (text.includes("Studio")) buttonClickMap.set("Studio", onClick);
      if (text.includes("Reset")) buttonClickMap.set("Reset", onClick);
      if (text.includes("All")) buttonClickMap.set("cat:All", onClick);
      if (text.includes("Recent Work")) buttonClickMap.set("cat:Recent Work", onClick);
      if (text.includes("Heroes")) buttonClickMap.set("cat:Heroes", onClick);
      if (text.includes("Cards")) buttonClickMap.set("cat:Cards", onClick);
      if (text.includes("Buttons")) buttonClickMap.set("cat:Buttons", onClick);
      if (text.includes("Badges")) buttonClickMap.set("cat:Badges", onClick);
      if (text.includes("Custom")) buttonClickMap.set("cat:Custom", onClick);
    }

    return (
      <button type={type || "button"} onClick={onClick} className={className} {...props}>
        {children}
      </button>
    );
  },
}));

// Mock @/components/ui/input
mock.module(import.meta.resolve("@/components/ui/input"), () => ({
  Input: ({ onChange, value, placeholder, className, ...props }: any) => {
    lastInputOnChange = onChange;
    lastInputValue = value;
    return (
      <input
        onChange={onChange}
        value={value}
        placeholder={placeholder}
        className={className}
        {...props}
      />
    );
  },
}));

// Mock next/navigation for CommandPaletteDialog & ComponentHub
mock.module("next/navigation", () => ({
  useRouter: () => ({
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    back: () => {},
  }),
  useParams: () => ({}),
  usePathname: () => "/",
}));

// Mock next/image for Bun SSR test environment
mock.module("next/image", () => ({
  default: ({ priority: _priority, ...props }: any) => <img {...props} />,
}));

// Mock @/components/ui/tooltip
mock.module(import.meta.resolve("@/components/ui/tooltip"), () => ({
  TooltipProvider: ({ children }: any) => <>{children}</>,
  Tooltip: ({ children }: any) => <>{children}</>,
  TooltipTrigger: ({ children }: any) => <>{children}</>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipShortcut: ({ children }: any) => <kbd>{children}</kbd>,
  AppTooltip: ({ children, label, shortcut }: any) => (
    <>
      {children}
      {label ? <div>{label}{shortcut ? <kbd>{shortcut}</kbd> : null}</div> : null}
    </>
  ),
}));

mock.module(import.meta.resolve("@/components/ui/alert-dialog"), () => ({
  AlertDialog: ({ open, children }: any) =>
    open ? <div data-testid="alert-dialog-root">{children}</div> : null,
  AlertDialogTrigger: ({ children }: any) => <>{children}</>,
  AlertDialogPortal: ({ children }: any) => <>{children}</>,
  AlertDialogOverlay: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  AlertDialogContent: ({ children, className }: any) => (
    <div className={className} data-testid="alert-dialog-content">
      {children}
    </div>
  ),
  AlertDialogHeader: ({ children, className }: any) => <div className={className}>{children}</div>,
  AlertDialogTitle: ({ children, className }: any) => <h2 className={className}>{children}</h2>,
  AlertDialogDescription: ({ children, className }: any) => <p className={className}>{children}</p>,
  AlertDialogFooter: ({ children, className }: any) => <div className={className}>{children}</div>,
  AlertDialogAction: ({ children, onClick, disabled, className }: any) => {
    const label = typeof children === "string" ? children : "";
    if (onClick && label) {
      buttonClickMap.set(`alert:${label}`, onClick);
    }
    return (
      <button type="button" onClick={onClick} disabled={disabled} className={className}>
        {children}
      </button>
    );
  },
  AlertDialogCancel: ({ children, disabled, className }: any) => (
    <button type="button" disabled={disabled} className={className}>
      {children}
    </button>
  ),
}));

let mockTenantSnapshot: any = {
  authenticated: false,
  configured: false,
  user: null,
  activeOrganization: null,
  activeWorkspace: null,
  organizations: [],
  workspaces: [],
  pendingInvitesForUser: [],
};

mock.module(import.meta.resolve("@/lib/hooks/use-tenant-session"), () => ({
  useTenantSession: () => ({
    snapshot: mockTenantSnapshot,
    isLoading: false,
    isMutating: false,
    refresh: async () => {},
    switchOrganization: async () => {},
    switchWorkspace: async () => {},
    acceptInvite: async () => {},
    signOut: async () => {},
  }),
}));

// Wrap useStudioStore hook
const actualStore = await import("@/lib/store/studio-store");
const storeWrapper = Object.assign(
  (selector?: (state: any) => any) =>
    selector ? selector(actualStore.useStudioStore.getState()) : actualStore.useStudioStore.getState(),
  actualStore.useStudioStore
);

mock.module(import.meta.resolve("@/lib/store/studio-store"), () => ({
  ...actualStore,
  useStudioStore: storeWrapper,
}));

const { useStudioStore } = await import("@/lib/store/studio-store");
const { SidebarProvider } = await import("@/components/ui/sidebar");
const { ComponentCard } = await import("../component-card");
const { ComponentHub } = await import("../component-hub");
const { HubSidebar } = await import("../hub-sidebar");
const { CommandPaletteDialog } = await import("../command-palette-dialog");

describe("ComponentCard & ComponentHub", () => {
  beforeEach(() => {
    buttonClickMap.clear();
    lastInputOnChange = null;
    lastInputValue = undefined;
    mockTenantSnapshot = {
      authenticated: false,
      configured: false,
      user: null,
      activeOrganization: null,
      activeWorkspace: null,
      organizations: [],
      workspaces: [],
      pendingInvitesForUser: [],
    };

    // Reset store state with mock components
    const sampleFiles = {
      "component.tsx": `export default function Comp() { return <div>Test</div>; }`,
      "demo.tsx": `export default function Demo() { return <div>Demo</div>; }`,
      "index.css": `@tailwind base;`,
    };
    const initialComponents: Record<string, UserComponent> = {
      "sample-hero": {
        id: "sample-hero",
        name: "Sample Hero",
        description: "Sample hero component",
        category: "Heroes",
        componentType: "Block",
        tags: ["hero", "layout", "spotlight", "tailwind"],
        isBuiltIn: false,
        createdAt: 1700000000000,
        updatedAt: 1700000000000,
        files: sampleFiles,
        dependencies: [],
        previewImage: "data:image/svg+xml;utf8,<svg></svg>",
      },
      "sample-card": {
        id: "sample-card",
        name: "Sample Card",
        description: "Sample card component",
        category: "Cards",
        componentType: "UI",
        tags: ["card", "spotlight", "tailwind"],
        isBuiltIn: false,
        createdAt: 1700000001000,
        updatedAt: 1700000001000,
        files: sampleFiles,
        dependencies: [],
        previewImage: "data:image/svg+xml;utf8,<svg></svg>",
      },
      "sample-button": {
        id: "sample-button",
        name: "Sample Button",
        description: "Sample button component",
        category: "Buttons",
        componentType: "Button",
        tags: ["button", "cta", "framer-motion"],
        isBuiltIn: false,
        createdAt: 1700000002000,
        updatedAt: 1700000002000,
        files: sampleFiles,
        dependencies: [],
        previewImage: "data:image/svg+xml;utf8,<svg></svg>",
      },
      "sample-badge": {
        id: "sample-badge",
        name: "Sample Badge",
        description: "Sample badge component",
        category: "Badges",
        componentType: "UI",
        tags: ["badge", "status"],
        isBuiltIn: false,
        createdAt: 1700000003000,
        updatedAt: 1700000003000,
        files: sampleFiles,
        dependencies: [],
        previewImage: "data:image/svg+xml;utf8,<svg></svg>",
      },
      "sample-hook": {
        id: "sample-hook",
        name: "useScrollProgress",
        description: "Custom scroll tracking hook",
        category: "Custom",
        componentType: "Hook",
        tags: ["hook", "scroll", "react"],
        isBuiltIn: false,
        createdAt: 1700000004000,
        updatedAt: 1700000004000,
        files: sampleFiles,
        dependencies: [],
        previewImage: "data:image/svg+xml;utf8,<svg></svg>",
      },
    };

    useStudioStore.setState({
      userComponents: initialComponents,
      recentComponentIds: ["sample-hero", "sample-card"],
      quickPreviewComponentId: null,
      isCreateComponentDialogOpen: false,
      variantsByTemplate: {
        "sample-hero": [
          {
            id: "var-default-sample-hero",
            name: "Default",
            createdAt: 1700000000000,
            updatedAt: 1700000000000,
            files: initialComponents["sample-hero"].files,
            dependencies: [],
            checkpoints: [
              {
                id: "cp-1",
                name: "Init checkpoint",
                createdAt: 1700000000000,
                timestamp: "2024-01-01",
                files: initialComponents["sample-hero"].files,
                dependencies: [],
              },
            ],
          },
        ],
        "sample-card": [
          {
            id: "var-default-sample-card",
            name: "Default",
            createdAt: 1700000000000,
            updatedAt: 1700000000000,
            files: initialComponents["sample-card"].files,
            dependencies: [],
            checkpoints: [],
          },
          {
            id: "var-v2-sample-card",
            name: "Variant 2",
            createdAt: 1700000001000,
            updatedAt: 1700000001000,
            files: initialComponents["sample-card"].files,
            dependencies: [],
            checkpoints: [
              {
                id: "cp-spotlight-1",
                name: "V2 Snapshot",
                createdAt: 1700000001000,
                timestamp: "2024-01-02",
                files: initialComponents["sample-card"].files,
                dependencies: [],
              },
            ],
          },
        ],
      },
    });
  });

  describe("ComponentCard", () => {
    const mockComponent: UserComponent = {
      id: "test-card-component",
      name: "Interactive Hologram Card",
      description: "A 3D holographic card with multi-layer depth.",
      category: "Cards",
      isBuiltIn: false,
      createdAt: Date.now() - 60000,
      updatedAt: Date.now() - 60000,
      files: {
        "component.tsx": "export default function Comp() {}",
        "demo.tsx": "export default function Demo() {}",
        "index.css": "",
      },
      dependencies: ["framer-motion"],
    };

    it("should render clean preview stage with only component name and version, hiding all badges and buttons", () => {
      const html = renderToString(
        <ComponentCard
          component={{ ...mockComponent, version: "v3", savedInRepo: true }}
          variantsCount={2}
          checkpointsCount={3}
          isRecent={true}
        />
      );

      expect(html).toContain("Interactive Hologram Card");
      expect(html).toContain("v3");
      expect(html).not.toContain("2 Variants");
      expect(html).not.toContain("3 Checkpoints");
      expect(html).not.toContain("In Repo");
      expect(html).not.toContain("<button");
      expect(html).not.toContain("Duplicate Component");
      expect(html).not.toContain("Delete Component");
      expect(html).not.toContain("A 3D holographic card with multi-layer depth.");
    });

    it("should derive component version from checkpointsCount and fallback to v1 when version is omitted", () => {
      const htmlFromCheckpoints = renderToString(
        <ComponentCard component={mockComponent} checkpointsCount={4} />
      );
      expect(htmlFromCheckpoints).toContain(">v4<");

      const htmlDefault = renderToString(<ComponentCard component={mockComponent} />);
      expect(htmlDefault).toContain(">v1<");
    });

    it("should render preview img element when previewImage is provided with smooth hover zoom and visible opacity", () => {
      const compWithImage: UserComponent = {
        ...mockComponent,
        previewImage: "data:image/svg+xml;utf8,<svg></svg>",
      };
      const html = renderToString(<ComponentCard component={compWithImage} />);
      expect(html).toContain("<img");
      expect(html).toContain("data:image/svg+xml;utf8");
      expect(html).toContain('alt="Interactive Hologram Card"');
      expect(html).toContain("group-hover:scale-[1.015]");
      expect(html).toContain("t-skel size-full is-revealed");
      expect(html).not.toContain("outline-1");
    });

    it("should render fallback placeholder when previewImage is missing or relative ./preview.png", () => {
      const html = renderToString(<ComponentCard component={mockComponent} />);
      expect(html).not.toContain("<img");
      expect(html).toContain("Preview canvas");

      const relativeHtml = renderToString(
        <ComponentCard
          component={{ ...mockComponent, previewImage: "./preview.png" }}
        />
      );
      expect(relativeHtml).not.toContain("<img");
      expect(relativeHtml).toContain("Preview canvas");
    });

    it("should render accessible clickable card with role button and aria-label", () => {
      const html = renderToString(<ComponentCard component={mockComponent} />);
      expect(html).toContain('role="button"');
      expect(html).toContain('aria-label="Preview Interactive Hologram Card"');
      expect(html).toContain("aspect-[16/10]");
    });

    it("should render edge-to-edge canvas above title-first footer with quiet version metadata and omit type and tag badges", () => {
      const compWithExtraTags: UserComponent = {
        ...mockComponent,
        componentType: "UI",
        tags: ["card", "3d", "hologram", "interactive", "framer-motion"],
      };

      const html = renderToString(
        <ComponentCard component={compWithExtraTags} activeTag="hologram" />
      );

      const stageIdx = html.indexOf("aspect-[16/10]");
      const nameIdx = html.indexOf(">Interactive Hologram Card<");
      const versionIdx = html.indexOf(">v1<");
      expect(stageIdx).toBeGreaterThan(-1);
      expect(nameIdx).toBeGreaterThan(stageIdx);
      expect(versionIdx).toBeGreaterThan(nameIdx);
      expect(html).not.toContain(">UI<");
      expect(html).not.toContain("hologram");
      expect(html).not.toContain("framer-motion");
      expect(html).not.toContain("<button");
    });

    it("should render subtle actions menu with Open in Studio, Duplicate, Filter by tag, and Delete AlertDialog when callbacks are provided", () => {
      let openedId = "";
      let duplicatedId = "";
      let clickedTag = "";
      let deletedId = "";
      const compWithTags: UserComponent = {
        ...mockComponent,
        tags: ["card", "interactive"],
      };

      const html = renderToString(
        <ComponentCard
          component={compWithTags}
          activeTag="card"
          isDeleteDialogOpen={true}
          onOpenStudio={(id) => {
            openedId = id;
          }}
          onDuplicate={(id) => {
            duplicatedId = id;
          }}
          onTagClick={(tag) => {
            clickedTag = tag;
          }}
          onDelete={(id) => {
            deletedId = id;
          }}
        />
      );

      expect(html).toContain('aria-label="Actions for Interactive Hologram Card"');
      expect(html).toContain("Open in Studio");
      expect(html).toContain("Duplicate");
      expect(html).toContain("Filter by tag");
      expect(html).toContain("Delete");
      expect(html).toContain("Delete component?");
      expect(html).toContain('data-testid="alert-dialog-content"');

      buttonClickMap.get("menu:Open in Studio")?.({ stopPropagation: () => {} });
      buttonClickMap.get("menu:Duplicate")?.({ stopPropagation: () => {} });
      buttonClickMap.get("menu:interactive")?.({ stopPropagation: () => {} });
      buttonClickMap.get("alert:Delete")?.({ stopPropagation: () => {} });

      expect(openedId).toBe(compWithTags.id);
      expect(duplicatedId).toBe(compWithTags.id);
      expect(clickedTag).toBe("interactive");
      expect(deletedId).toBe(compWithTags.id);
    });
  });

  describe("ComponentHub", () => {
    it("should render Sidebar shell with brand, version badge, Studio/Design System links in switcher menu, and New Component button", () => {
      const html = renderToString(<ComponentHub />);

      expect(html).toContain("Comp");
      expect(html).toContain(APP_VERSION_LABEL);
      expect(html).not.toContain(">Component Library<");
      expect(html).toContain('href="/design-system"');
      expect(html).toContain('href="/studio"');
      expect(html).toContain("Design System");
      expect(html).toContain("Studio Editor");
      expect(html).toContain("New Component");
      expect(html).toContain('data-slot="sidebar-wrapper"');
      expect(html).toContain('data-slot="sidebar-inset"');
      expect(html).toContain('data-slot="sidebar-trigger"');
    });

    it("should open create component dialog when + New Component is clicked", () => {
      renderToString(<ComponentHub />);
      expect(useStudioStore.getState().isCreateComponentDialogOpen).toBe(false);

      const newBtn = buttonClickMap.get("+ New Component") || buttonClickMap.get("New Component");
      expect(newBtn).toBeDefined();
      newBtn?.();

      expect(useStudioStore.getState().isCreateComponentDialogOpen).toBe(true);
    });

    it("should render unified sticky top bar with a single clean search bar and no KPI clutter", () => {
      const html = renderToString(<ComponentHub />);

      expect(html).toContain("All Components");
      expect(html).toContain("⌘K");
      expect(html).not.toContain("Quick Jump");
      expect(html).not.toContain("Total Components");
      expect(html).not.toContain("Saved Checkpoints");
    });

    it("should render Search, Dynamic Tag-wise Sidebar, and Type Filter Bar with counts", () => {
      const html = renderToString(<ComponentHub />);

      expect(html).toContain("Search...");
      expect(html).toContain("⌘K");
      // Redundant sidebar Views section removed (handled by Sort & Date Range dropdowns)
      expect(html).not.toContain(">Views<");

      // Dynamic Tags section in sidebar (single sidebar search bar; inline tag filter opens on demand)
      expect(html).toContain("Tags");
      expect(html).not.toContain('placeholder="Filter tags..."');
      expect(html).toContain('aria-label="Filter tags"');
      expect(html).toContain("tailwind");
      expect(html).toContain("spotlight");
      expect(html).toContain("framer-motion");

      // Type filter underline tabs above grid with aria-pressed and inline counts
      expect(html).toContain('aria-label="All Types"');
      expect(html).toMatch(/aria-label="All Types"[^>]*aria-pressed="true"[^>]*>[\s\S]*?>All<[\s\S]*?>5</);
      expect(html).toMatch(/aria-pressed="false"[^>]*>[\s\S]*?UI[\s\S]*?>2</);
      expect(html).toMatch(/aria-pressed="false"[^>]*>[\s\S]*?Block[\s\S]*?>1</);
      expect(html).toMatch(/aria-pressed="false"[^>]*>[\s\S]*?Button[\s\S]*?>1</);
      expect(html).toMatch(/aria-pressed="false"[^>]*>[\s\S]*?Hook[\s\S]*?>1</);
      expect(html).toMatch(/aria-pressed="false"[^>]*>[\s\S]*?Icon[\s\S]*?>0</);
      expect(html).toMatch(/aria-pressed="false"[^>]*>[\s\S]*?Effect[\s\S]*?>0</);
      expect(html).toContain("border-b-2");
      expect(html).not.toMatch(/aria-pressed="true"[^>]*>[\s\S]*?data-slot="badge"/);
    });

    it("should sort sidebar tags by count descending then alphabetically and render all tags without a 10-tag cap", () => {
      const manyTags = Array.from({ length: 15 }, (_, idx) => ({
        tag: `tag-${String(idx + 1).padStart(2, "0")}`,
        count: idx === 0 ? 10 : idx === 1 ? 10 : 1,
      }));
      const html = renderToString(
        <SidebarProvider>
          <HubSidebar
            quickViews={["All", "Newest", "Recent Work"]}
            selectedQuickView="All"
            quickViewCounts={{ All: 10, Newest: 10, "Recent Work": 2 }}
            onSelectQuickView={() => {}}
            tags={manyTags}
            selectedTag={null}
            onSelectTag={() => {}}
            isOwnerAuthenticated={false}
            onOpenRepoSync={() => {}}
            onOpenMcpConnect={() => {}}
            onOpenSecurity={() => {}}
            onOpenShortcuts={() => {}}
          />
        </SidebarProvider>
      );

      expect(html).toContain("tag-01");
      expect(html).toContain("tag-10");
      expect(html).toContain("tag-11");
      expect(html).toContain("tag-15");
      expect(html).not.toContain("Show all (15)");

      // Also verify ComponentHub aggregates and sorts tags by count descending, then alphabetically
      const hubHtml = renderToString(<ComponentHub />);
      const tailwindIdx = hubHtml.indexOf(">tailwind<");
      const spotlightIdx = hubHtml.indexOf(">spotlight<");
      const badgeIdx = hubHtml.indexOf(">badge<");
      const buttonIdx = hubHtml.indexOf(">button<");
      expect(tailwindIdx).toBeGreaterThan(-1);
      expect(spotlightIdx).toBeGreaterThan(-1);
      expect(badgeIdx).toBeGreaterThan(-1);
      expect(buttonIdx).toBeGreaterThan(-1);
      // tailwind (2) and spotlight (2) come in alphabetical order before count=1 tags (badge before button)
      expect(spotlightIdx).toBeLessThan(tailwindIdx);
      expect(tailwindIdx).toBeLessThan(badgeIdx);
      expect(badgeIdx).toBeLessThan(buttonIdx);
    });

    it("should render 4-column grid with seeded components", () => {
      const html = renderToString(<ComponentHub />);

      expect(html).toContain("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5");

      // Verify seeded components are rendered in the hub
      expect(html).toContain("Sample Hero");
      expect(html).toContain("Sample Card");
      expect(html).toContain("Sample Button");
      expect(html).toContain("Sample Badge");
      expect(html).toContain("useScrollProgress");
    });

    it("should render CreateComponentDialog and QuickPreviewModal modals", () => {
      useStudioStore.setState({ isCreateComponentDialogOpen: true });
      const htmlWithDialog = renderToString(<ComponentHub />);
      expect(htmlWithDialog).toContain("Create New Component");

      useStudioStore.setState({
        isCreateComponentDialogOpen: false,
        quickPreviewComponentId: "sample-hero",
      });
      const htmlWithPreview = renderToString(<ComponentHub />);
      expect(htmlWithPreview).toContain("21ST QUICK PREVIEW");
      expect(htmlWithPreview).toContain("Open in Studio");
    });

    it("should handle navigation to studio from QuickPreviewModal when onNavigateStudio is provided", () => {
      let navigatedId = "";
      useStudioStore.setState({ quickPreviewComponentId: "sample-hero" });
      renderToString(
        <ComponentHub
          onNavigateStudio={(id) => {
            navigatedId = id;
          }}
        />
      );

      const studioBtn =
        buttonClickMap.get("Open in Studio") ||
        buttonClickMap.get("menu:Open in Studio") ||
        buttonClickMap.get("Studio");
      expect(studioBtn).toBeDefined();
      studioBtn?.();
      expect(navigatedId).toBe("sample-hero");
      expect(useStudioStore.getState().currentTemplateId).toBe("sample-hero");
    });

    it("should filter components by search query including componentType and tags", () => {
      const htmlFiltered = renderToString(<ComponentHub initialSearchQuery="card" />);
      expect(htmlFiltered).toContain("Sample Card");
      expect(htmlFiltered).not.toContain("Sample Hero");

      // Search by tag
      const htmlTagSearch = renderToString(<ComponentHub initialSearchQuery="framer-motion" />);
      expect(htmlTagSearch).toContain("Sample Button");
      expect(htmlTagSearch).not.toContain("Sample Card");

      // Search by componentType
      const htmlTypeSearch = renderToString(<ComponentHub initialSearchQuery="Hook" />);
      expect(htmlTypeSearch).toContain("useScrollProgress");
      expect(htmlTypeSearch).not.toContain("Sample Hero");
    });

    it("should filter components by initialTag and combine with initialType", () => {
      const htmlSpotlight = renderToString(<ComponentHub initialTag="spotlight" />);
      expect(htmlSpotlight).toContain("#spotlight");
      expect(htmlSpotlight).toContain("Sample Hero");
      expect(htmlSpotlight).toContain("Sample Card");
      expect(htmlSpotlight).not.toContain("Sample Button");

      const htmlSpotlightBlock = renderToString(
        <ComponentHub initialTag="spotlight" initialType="Block" />
      );
      expect(htmlSpotlightBlock).toContain("Sample Hero");
      expect(htmlSpotlightBlock).not.toContain("Sample Card");
    });

    it("should filter components by initialType", () => {
      const htmlButton = renderToString(<ComponentHub initialType="Button" />);
      expect(htmlButton).toContain("Sample Button");
      expect(htmlButton).not.toContain("Sample Hero");
      expect(htmlButton).not.toContain("Sample Card");

      const htmlHook = renderToString(<ComponentHub initialType="Hook" />);
      expect(htmlHook).toContain("useScrollProgress");
      expect(htmlHook).not.toContain("Sample Button");
    });

    it("should keep backward compatibility with initialCategory", () => {
      const htmlHeroes = renderToString(<ComponentHub initialCategory="Heroes" />);
      expect(htmlHeroes).toContain("Sample Hero");
      expect(htmlHeroes).not.toContain("Sample Card");

      const htmlCards = renderToString(<ComponentHub initialCategory="Cards" />);
      expect(htmlCards).toContain("Sample Card");
      expect(htmlCards).not.toContain("Sample Hero");
    });

    it("should render empty state and allow resetting filters when no items match search", () => {
      const htmlEmpty = renderToString(
        <ComponentHub initialSearchQuery="non-existent-xyz-search-query-12345" />
      );
      expect(htmlEmpty).toContain("No components found");
      expect(htmlEmpty).toContain("Reset filters");

      const resetBtn = buttonClickMap.get("Reset filters") || buttonClickMap.get("Reset");
      expect(resetBtn).toBeDefined();
    });

    it("should render ComponentCard with clean accessible preview trigger when callbacks are omitted", () => {
      const cardComp = useStudioStore.getState().userComponents["sample-hero"];
      const html = renderToString(<ComponentCard component={cardComp} />);

      expect(html).toContain('aria-label="Preview Sample Hero"');
      expect(html).toContain("Sample Hero");
      expect(html).toContain(">v1<");
      expect(html).not.toContain("<button");
    });

    it("should render empty state when initialSummaries is an empty array instead of resurrecting hardcoded templates", () => {
      const html = renderToString(<ComponentHub initialSummaries={[]} />);
      expect(html).toContain("No components found");
      expect(html).not.toContain("Ink Orbit 3D Hero");
      expect(html).not.toContain("Spotlight Card");
    });

    it("should keep SoundToggle visible on mobile and render clearable Search chip when initialSearchQuery is set", () => {
      const html = renderToString(<ComponentHub initialSearchQuery="card" />);
      expect(html).toContain("Search:");
      expect(html).toContain('aria-label="Clear search filter card"');
      expect(html).toMatch(/<button[^>]*inline-flex[^>]*aria-label="[^"]*sound[^"]*"/i);
      expect(html).not.toContain('hidden sm:inline-flex');
    });

    it("should render Cloud Workspace button and compute typeCounts from cloud components when toggled", () => {
      mockTenantSnapshot = {
        authenticated: true,
        configured: true,
        user: { id: "u1", email: "dev@acme.test", fullName: "Dev" },
        activeOrganization: { id: "o1", name: "Acme", slug: "acme", planTier: "pro", role: "owner", customDomain: null },
        activeWorkspace: { id: "ws1", organizationId: "o1", name: "Cloud WS", slug: "cloud-ws", isClientPortal: false, portalPublicRead: false, customDomain: null, defaultBranch: "main" },
        organizations: [],
        workspaces: [],
        pendingInvitesForUser: [],
      };

      const initialHtml = renderToString(<ComponentHub />);
      expect(initialHtml).toContain("Cloud Workspace");
      // Local All count is 5
      expect(initialHtml).toMatch(/aria-label="All Types"[^>]*aria-pressed="true"[^>]*>[\s\S]*?>All<[\s\S]*?>5</);
    });

    it("should render pure filter rail without redundant primary nav links in HubSidebar", () => {
      const html = renderToString(
        <SidebarProvider>
          <HubSidebar
            quickViews={["All", "Newest", "Recent Work"]}
            selectedQuickView="All"
            quickViewCounts={{ All: 5, Newest: 5, "Recent Work": 2 }}
            onSelectQuickView={() => {}}
            tags={[]}
            selectedTag={null}
            onSelectTag={() => {}}
          />
        </SidebarProvider>
      );
      expect(html).toContain('href="/"');
      expect(html).not.toContain(">Component Library<");
      expect(html).not.toContain('href="/studio"');
      expect(html).not.toContain('href="/design-system"');
    });

    it("should render Date range filter and Sort dropdowns with presets, custom range, and date grouping", () => {
      const html = renderToString(<ComponentHub />);

      expect(html).toContain('aria-label="Filter by date range: All time"');
      expect(html).toContain("Last 7 days");
      expect(html).toContain("Last 30 days");
      expect(html).toContain("Last 90 days");
      expect(html).toContain("Custom range");
      expect(html).toContain('aria-label="Sort components: Recently updated"');
      expect(html).toContain("Newest created");
      expect(html).toContain("Oldest first");
      expect(html).toContain("Name (A to Z)");
      expect(html).toContain("Name (Z to A)");
      expect(html).toContain("Group by date");
    });

    it("should show only the version in ComponentCard footer without timestamps", () => {
      const html = renderToString(
        <ComponentCard
          component={{
            id: "dated-comp",
            name: "Dated Card",
            description: "Test card",
            category: "Cards",
            version: "v2",
            createdAt: Date.now() - 2 * 60 * 60 * 1000,
            updatedAt: Date.now() - 2 * 60 * 60 * 1000,
            files: {
              "component.tsx": "",
              "default.tsx": "",
              "demo.tsx": "",
              "index.css": "",
            },
            dependencies: [],
          }}
        />
      );

      expect(html).toContain(">v2<");
      expect(html).not.toContain("v2 ·");
    });
  });

  describe("CommandPaletteDialog", () => {
    it("should display componentType badge, up to 5 tags, include type and tags in search keywords, and avoid hardcoded flinkeo domain", () => {
      const html = renderToString(
        <CommandPaletteDialog open={true} onOpenChange={() => {}} />
      );

      expect(html).toContain("Type a command or search components...");
      expect(html).toContain("Recent components");
      expect(html).toContain("Sample Hero");
      expect(html).toContain("Block");
      expect(html).toContain("spotlight");
      expect(html).toContain("useScrollProgress");
      expect(html).toContain("Hook");
      expect(html).toContain("framer-motion");
      expect(html).toContain("Navigate");
      expect(html).toContain("Studio editor");
      expect(html).toContain("Design system");
      expect(html).not.toContain("cp.flinkeo.online");
    });

    it("should strictly filter and hide non-matching items when searching", () => {
      const html = renderToString(
        <CommandPaletteDialog
          open={true}
          onOpenChange={() => {}}
          initialQuery="hero"
          tags={[
            { tag: "hero", count: 1 },
            { tag: "tailwind", count: 2 },
          ]}
          onSelectTag={() => {}}
        />
      );

      expect(html).toContain("Sample Hero");
      expect(html).toContain("#hero");
      expect(html).toContain("Components (1)");
      expect(html).toContain("1 component");
      expect(html).not.toContain("Sample Card");
      expect(html).not.toContain("Sample Button");
      expect(html).not.toContain("useScrollProgress");
      expect(html).not.toContain("#tailwind");
      expect(html).not.toContain("Studio editor");
    });
  });
});
