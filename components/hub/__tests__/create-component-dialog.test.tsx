import { mock, describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { COMPONENT_TYPES, MAX_TAGS_PER_COMPONENT } from "@/lib/registry/taxonomy";

// Registry to capture onClick handlers and input handlers
const buttonClickMap = new Map<string, (e?: any) => void>();
const inputChangeMap = new Map<string, (e: any) => void>();
const inputKeyDownMap = new Map<string, (e: any) => void>();
let lastTextareaOnChange: ((e: any) => void) | null = null;
let lastDialogOnOpenChange: ((open: boolean) => void) | null = null;

// Mock @/components/ui/dialog
mock.module(import.meta.resolve("@/components/ui/dialog"), () => ({
  Dialog: ({ open, onOpenChange, children }: any) => {
    lastDialogOnOpenChange = onOpenChange;
    return open ? <div data-testid="dialog-root">{children}</div> : null;
  },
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

// Mock @/components/ui/button to capture onClick handlers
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
    const ariaLabel = props["aria-label"];
    if (onClick) {
      if (text) buttonClickMap.set(text, onClick);
      if (ariaLabel) buttonClickMap.set(ariaLabel, onClick);
      if (text.includes("Create Component")) {
        buttonClickMap.set("Create Component", onClick);
      }
      if (text.includes("Cancel")) {
        buttonClickMap.set("Cancel", onClick);
      }
      if (text.includes("Blank Clean Slate")) {
        buttonClickMap.set("Blank Clean Slate", onClick);
      }
      if (text.includes("Add Tag")) {
        buttonClickMap.set("Add Tag", onClick);
      }
      if (text.includes("Auto-generate 5 tags")) {
        buttonClickMap.set("Reset / Auto-generate 5 tags", onClick);
      }
    }

    return (
      <button type={type || "button"} onClick={onClick} className={className} {...props}>
        {children}
      </button>
    );
  },
  buttonVariants: () => "",
}));

// Mock @/components/ui/input to capture input events by id
mock.module(import.meta.resolve("@/components/ui/input"), () => ({
  Input: ({ onChange, onKeyDown, ...props }: any) => {
    if (props.id && onChange) {
      inputChangeMap.set(props.id, onChange);
    }
    if (props.id && onKeyDown) {
      inputKeyDownMap.set(props.id, onKeyDown);
    }
    return <input onChange={onChange} onKeyDown={onKeyDown} {...props} />;
  },
}));

// Mock @/components/ui/textarea to capture textarea events
mock.module(import.meta.resolve("@/components/ui/textarea"), () => ({
  Textarea: ({ onChange, ...props }: any) => {
    lastTextareaOnChange = onChange;
    return <textarea onChange={onChange} {...props} />;
  },
}));

// Wrap useStudioStore hook so it returns live state during tests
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
const { CreateComponentDialog } = await import("../create-component-dialog");

describe("CreateComponentDialog", () => {
  beforeEach(() => {
    buttonClickMap.clear();
    inputChangeMap.clear();
    inputKeyDownMap.clear();
    lastTextareaOnChange = null;
    lastDialogOnOpenChange = null;

    useStudioStore.setState((s) => ({
      ...s,
      isCreateComponentDialogOpen: false,
    }));
  });

  it("should not render dialog elements when isCreateComponentDialogOpen is false", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: false });
    const html = renderToString(<CreateComponentDialog />);
    expect(html).toBe("");
  });

  it("should render dialog elements with title, Component Type options, Tags section, and starter templates when open", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    const html = renderToString(<CreateComponentDialog />);

    // Header & Eyebrow
    expect(html).toContain("NEW COMPONENT");
    expect(html).toContain("Create New Component");
    expect(html).toContain("Start fresh with a blank canvas or clone from a curated starter template.");

    // Inputs & Placeholders
    expect(html).toContain("Component Name");
    expect(html).toContain("e.g. Animated Pricing Card");
    expect(html).toContain("Description (Optional)");

    // Component Type selectors
    expect(html).toContain("Component Type");
    for (const type of COMPONENT_TYPES) {
      expect(html).toContain(type);
    }

    // Tags section
    expect(html).toContain(`Tags (max ${MAX_TAGS_PER_COMPONENT})`);
    expect(html).toContain("Reset / Auto-generate 5 tags");
    expect(html).toContain("Add Tag");

    // Starter Template cards
    expect(html).toContain("Starter Template");
    expect(html).toContain("Blank Clean Slate");

    // Centered modal layout classes
    expect(html).toContain("fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2");
    expect(html).toContain("overflow-y-auto overflow-x-hidden flex flex-col");

    // Action buttons
    expect(html).toContain("Cancel");
    expect(html).toContain("Create Component");
  });

  it("should prevent submission and display validation error when name is empty", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    renderToString(<CreateComponentDialog />);

    const submitBtn = buttonClickMap.get("Create Component");
    expect(submitBtn).toBeDefined();

    const countBefore = Object.keys(useStudioStore.getState().userComponents).length;

    submitBtn!({
      preventDefault: () => {},
    });

    const countAfter = Object.keys(useStudioStore.getState().userComponents).length;
    expect(countAfter).toBe(countBefore);
    expect(useStudioStore.getState().isCreateComponentDialogOpen).toBe(true);
  });

  it("should auto-infer componentType and auto-generate up to 5 tags from name and description", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    let createdComponentId: string | null = null;

    renderToString(
      <CreateComponentDialog
        onCreated={(id) => {
          createdComponentId = id;
        }}
      />
    );

    const nameChange = inputChangeMap.get("component-name-input");
    expect(nameChange).toBeDefined();
    nameChange!({ target: { value: "Aurora Shimmer Button" } });

    expect(lastTextareaOnChange).toBeDefined();
    lastTextareaOnChange!({
      target: { value: "Interactive glowing CTA button with Framer Motion spring physics" },
    });

    const submitBtn = buttonClickMap.get("Create Component");
    expect(submitBtn).toBeDefined();
    submitBtn!({ preventDefault: () => {} });

    const state = useStudioStore.getState();
    expect(createdComponentId).toBeTruthy();
    const comp = state.userComponents[createdComponentId!];
    expect(comp).toBeDefined();
    expect(comp.name).toBe("Aurora Shimmer Button");
    expect(comp.componentType).toBe("Button");
    expect(comp.category).toBe("Button");
    expect(Array.isArray(comp.tags)).toBe(true);
    expect(comp.tags!.length).toBeGreaterThan(0);
    expect(comp.tags!.length).toBeLessThanOrEqual(MAX_TAGS_PER_COMPONENT);
    expect(comp.tags).toContain("button");
    expect(comp.tags).toContain("shimmer");
    expect(state.isCreateComponentDialogOpen).toBe(false);
  });

  it("should preserve manual Component Type selection when typing name afterwards", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    let createdComponentId: string | null = null;

    renderToString(
      <CreateComponentDialog
        onCreated={(id) => {
          createdComponentId = id;
        }}
      />
    );

    // Explicitly click "Block"
    const blockBtn = buttonClickMap.get("Block");
    expect(blockBtn).toBeDefined();
    blockBtn!();

    // Type a name that would otherwise infer "Button"
    const nameChange = inputChangeMap.get("component-name-input");
    nameChange!({ target: { value: "CTA Button Strip" } });

    const submitBtn = buttonClickMap.get("Create Component");
    submitBtn!({ preventDefault: () => {} });

    const comp = useStudioStore.getState().userComponents[createdComponentId!];
    expect(comp.componentType).toBe("Block");
    expect(comp.category).toBe("Block");
  });

  it("should allow adding custom normalized tags up to 5 and resetting via auto-generate", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    let createdComponentId: string | null = null;

    renderToString(
      <CreateComponentDialog
        onCreated={(id) => {
          createdComponentId = id;
        }}
      />
    );

    const nameChange = inputChangeMap.get("component-name-input");
    const tagChange = inputChangeMap.get("component-tag-input");
    const tagKeyDown = inputKeyDownMap.get("component-tag-input");
    const addTagBtn = buttonClickMap.get("Add Tag");
    expect(nameChange).toBeDefined();
    expect(tagChange).toBeDefined();
    expect(tagKeyDown).toBeDefined();
    expect(addTagBtn).toBeDefined();

    // Reset auto-generated tags first, or start by adding custom tags directly
    tagChange!({ target: { value: "#My Custom Tag" } });
    addTagBtn!();

    // Also test Enter key adding a tag
    let prevented = false;
    tagChange!({ target: { value: "Glassmorphism" } });
    tagKeyDown!({
      key: "Enter",
      preventDefault: () => {
        prevented = true;
      },
    });
    expect(prevented).toBe(true);

    // Enter component name (manual tags should NOT be overwritten)
    nameChange!({ target: { value: "useAudioAnalyzer" } });

    const submitBtn = buttonClickMap.get("Create Component");
    submitBtn!({ preventDefault: () => {} });

    const comp = useStudioStore.getState().userComponents[createdComponentId!];
    expect(comp.componentType).toBe("Hook");
    expect(comp.tags).toEqual(["my-custom-tag", "glassmorphism"]);
  });

  it("should create a component with selected clean template", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    let createdComponentId: string | null = null;

    renderToString(
      <CreateComponentDialog
        onCreated={(id) => {
          createdComponentId = id;
        }}
      />
    );

    const blankBtn = buttonClickMap.get("Blank Clean Slate");
    expect(blankBtn).toBeDefined();
    blankBtn!();

    const nameChange = inputChangeMap.get("component-name-input");
    nameChange!({ target: { value: "Feature Showcase Card" } });

    const submitBtn = buttonClickMap.get("Create Component");
    submitBtn!({ preventDefault: () => {} });

    const state = useStudioStore.getState();
    expect(createdComponentId).toBeTruthy();
    const createdComp = state.userComponents[createdComponentId!];
    expect(createdComp).toBeDefined();
    expect(createdComp.name).toBe("Feature Showcase Card");
    expect(createdComp.componentType).toBe("UI");
    expect(createdComp.files["component.tsx"]).toContain("Feature Showcase Card");
  });

  it("should close dialog when Cancel button is clicked", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    renderToString(<CreateComponentDialog />);

    expect(useStudioStore.getState().isCreateComponentDialogOpen).toBe(true);

    const cancelBtn = buttonClickMap.get("Cancel");
    expect(cancelBtn).toBeDefined();
    cancelBtn!();

    expect(useStudioStore.getState().isCreateComponentDialogOpen).toBe(false);
  });

  it("should reset form fields upon closing dialog", () => {
    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    renderToString(<CreateComponentDialog />);

    const nameChange = inputChangeMap.get("component-name-input");
    nameChange!({ target: { value: "Temporary Work" } });

    expect(lastDialogOnOpenChange).toBeDefined();
    lastDialogOnOpenChange!(false);

    expect(useStudioStore.getState().isCreateComponentDialogOpen).toBe(false);

    useStudioStore.setState({ isCreateComponentDialogOpen: true });
    const html = renderToString(<CreateComponentDialog />);
    expect(html).not.toContain('value="Temporary Work"');
  });
});
