import { describe, expect, it, mock } from "bun:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

mock.module("@/components/ui/sidebar", () => ({
  Sidebar: ({ children, className }: any) => (
    <aside className={className} data-slot="sidebar">
      {children}
    </aside>
  ),
  SidebarHeader: ({ children, className }: any) => (
    <div className={className}>{children}</div>
  ),
  SidebarContent: ({ children }: any) => <div>{children}</div>,
  SidebarFooter: ({ children, className }: any) => (
    <div className={className} data-slot="sidebar-footer">
      {children}
    </div>
  ),
  SidebarGroup: ({ children }: any) => <section>{children}</section>,
  SidebarGroupLabel: ({ children, className }: any) => (
    <div className={className}>{children}</div>
  ),
  SidebarGroupContent: ({ children }: any) => <div>{children}</div>,
  SidebarMenu: ({ children }: any) => <ul>{children}</ul>,
  SidebarMenuItem: ({ children }: any) => <li>{children}</li>,
  SidebarMenuButton: ({ children, isActive, tooltip, asChild }: any) => (
    <div data-active={isActive} title={tooltip}>
      {children}
    </div>
  ),
  SidebarRail: () => <div data-slot="sidebar-rail" />,
}));

mock.module("@/components/ui/tooltip", () => ({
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

const { AppVersionProvider } = await import("@/components/app-version-provider");
const { HubSidebar } = await import("../hub-sidebar");

describe("HubSidebar", () => {
  it("renders pure filter sidebar with quick search trigger, collapsible Tags, brand reset link, and footer slot (no duplicate nav links)", () => {
    const manyTags = Array.from({ length: 14 }, (_, idx) => ({
      tag: `tag-${String(idx + 1).padStart(2, "0")}`,
      count: 20 - idx,
    }));

    const html = renderToStaticMarkup(
      <HubSidebar
        quickViews={["All", "Newest", "Recent Work"]}
        selectedQuickView="All"
        quickViewCounts={{ All: 42, Newest: 12, "Recent Work": 5 }}
        onSelectQuickView={() => {}}
        tags={manyTags}
        selectedTag={null}
        onSelectTag={() => {}}
        onOpenCommandPalette={() => {}}
        workspaceSwitcher={<div>Workspace Footer Card</div>}
      />
    );

    // Search trigger
    expect(html).toContain("Search...");
    expect(html).toContain("⌘K");
    expect(html).not.toContain(">Navigation<");

    // Brand logo links home to reset filters
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-label="Reset filters and go to Component Library"');

    // Primary nav links moved to WorkspaceSwitcher & CommandPaletteDialog (no duplicate total count)
    expect(html).not.toContain(">Component Library<");
    expect(html).not.toContain(">42<");
    expect(html).not.toContain('href="/design-system"');
    expect(html).not.toContain('href="/studio"');
    expect(html).not.toContain(">Studio Editor<");

    // Views section removed in favor of toolbar Sort & Date Range dropdowns
    expect(html).not.toContain(">Views<");
    expect(html).not.toContain("Recent Work");

    // Tags shows collapsible header + count and renders all tags without a 10-tag cap
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain("tag-01");
    expect(html).toContain("tag-10");
    expect(html).toContain("tag-11");
    expect(html).toContain("tag-14");
    expect(html).not.toContain("Show all (14)");

    // Bottom footer slot rendered
    expect(html).toContain('data-slot="sidebar-footer"');
    expect(html).toContain("Workspace Footer Card");
  });

  it("displays live version injected by AppVersionProvider", () => {
    const html = renderToStaticMarkup(
      <AppVersionProvider version="9.8.7">
        <HubSidebar
          quickViews={["All", "Newest", "Recent Work"]}
          selectedQuickView="All"
          quickViewCounts={{ All: 1, Newest: 1, "Recent Work": 0 }}
          onSelectQuickView={() => {}}
          tags={[]}
          selectedTag={null}
          onSelectTag={() => {}}
        />
      </AppVersionProvider>
    );

    expect(html).toContain("v9.8.7");
  });
});
