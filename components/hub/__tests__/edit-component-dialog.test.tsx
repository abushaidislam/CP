import { mock, describe, it, expect, beforeEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { COMPONENT_TYPES, MAX_TAGS_PER_COMPONENT } from "@/lib/registry/taxonomy";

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
    const ariaLabel = props["aria-label"];
    if (onClick) {
      if (text) buttonClickMap.set(text, onClick);
      if (ariaLabel) buttonClickMap.set(ariaLabel, onClick);
      if (text.includes("Save Changes")) {
        buttonClickMap.set("Save Changes", onClick);
      }
      if (text.includes("Cancel")) {
        buttonClickMap.set("Cancel", onClick);
      }
      if (text.includes("Add Tag")) {
        buttonClickMap.set("Add Tag", onClick);
      }
      if (text.includes("Auto-suggest 5 tags")) {
        buttonClickMap.set("Auto-suggest 5 tags", onClick);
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

// Mock @/components/ui/input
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

// Mock @/components/ui/textarea
mock.module(import.meta.resolve("@/components/ui/textarea"), () => ({
  Textarea: ({ onChange, ...props }: any) => {
    lastTextareaOnChange = onChange;
    return <textarea onChange={onChange} {...props} />;
  },
}));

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
const { EditComponentDialog } = await import("../edit-component-dialog");

describe("EditComponentDialog", () => {
  beforeEach(() => {
    buttonClickMap.clear();
    inputChangeMap.clear();
    inputKeyDownMap.clear();
    lastTextareaOnChange = null;
    lastDialogOnOpenChange = null;

    useStudioStore.setState({
      currentTemplateId: "spotlight-card",
      isEditComponentDialogOpen: false,
      editingComponentId: null,
      userComponents: {
        "spotlight-card": {
          id: "spotlight-card",
          name: "Interactive Spotlight Card",
          description: "A high-performance modern card",
          category: "Cards",
          componentType: "UI",
          tags: ["spotlight", "card", "interactive"],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          files: {
            "component.tsx": "// code",
            "demo.tsx": "// demo",
            "index.css": "",
          },
          dependencies: [],
        },
      },
    });
  });

  it("should not render dialog elements when isEditComponentDialogOpen is false", () => {
    useStudioStore.setState({ isEditComponentDialogOpen: false });
    const html = renderToString(<EditComponentDialog />);
    expect(html).not.toContain("Edit Component Details");
    expect(html).not.toContain("dialog-content");
  });

  it("should render dialog with component title, Component Type options, pre-filled tags, and Auto-suggest button", () => {
    useStudioStore.setState({
      isEditComponentDialogOpen: true,
      editingComponentId: "spotlight-card",
    });
    const html = renderToString(<EditComponentDialog />);
    expect(html).toContain("COMPONENT DETAILS");
    expect(html).toContain("Edit Component Details");
    expect(html).toContain("Interactive Spotlight Card");
    expect(html).toContain("Component Type");
    for (const type of COMPONENT_TYPES) {
      expect(html).toContain(type);
    }
    expect(html).toContain(`Tags (max ${MAX_TAGS_PER_COMPONENT})`);
    expect(html).toContain("Auto-suggest 5 tags");
    expect(html).toContain("#spotlight");
    expect(html).toContain("#card");
    expect(html).toContain("#interactive");
    expect(html).toContain("fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2");
    expect(html).toContain("overflow-y-auto overflow-x-hidden flex flex-col");
    expect(html).toContain("Save Changes");
    expect(html).toContain("Cancel");
  });

  it("should update componentType, tags, name, and description on Save Changes", () => {
    let updatedId: string | null = null;
    let updatedName: string | null = null;

    useStudioStore.setState({
      isEditComponentDialogOpen: true,
      editingComponentId: "spotlight-card",
    });

    renderToString(
      <EditComponentDialog
        onUpdated={(id, name) => {
          updatedId = id;
          updatedName = name;
        }}
      />
    );

    const nameChange = inputChangeMap.get("edit-component-name-input");
    const tagChange = inputChangeMap.get("edit-component-tag-input");
    const addTagBtn = buttonClickMap.get("Add Tag");
    const removeSpotlightBtn = buttonClickMap.get("Remove tag spotlight");
    const effectTypeBtn = buttonClickMap.get("Effect");
    const saveBtn = buttonClickMap.get("Save Changes");

    expect(nameChange).toBeDefined();
    expect(tagChange).toBeDefined();
    expect(addTagBtn).toBeDefined();
    expect(removeSpotlightBtn).toBeDefined();
    expect(effectTypeBtn).toBeDefined();
    expect(saveBtn).toBeDefined();

    nameChange!({ target: { value: "Aurora Beam Effect" } });
    lastTextareaOnChange!({ target: { value: "Ambient radial shader effect" } });
    effectTypeBtn!();
    removeSpotlightBtn!();
    tagChange!({ target: { value: "Aurora Shader" } });
    addTagBtn!();

    saveBtn!({ preventDefault: () => {} });

    const state = useStudioStore.getState();
    const updated = state.userComponents["spotlight-card"];
    expect(updatedId).toBe("spotlight-card");
    expect(updatedName).toBe("Aurora Beam Effect");
    expect(updated.name).toBe("Aurora Beam Effect");
    expect(updated.description).toBe("Ambient radial shader effect");
    expect(updated.componentType).toBe("Effect");
    expect(updated.category).toBe("Effect");
    expect(updated.tags).toEqual(["card", "interactive", "aurora-shader"]);
    expect(state.isEditComponentDialogOpen).toBe(false);
  });

  it("should support Auto-suggest 5 tags button and cap at 5 tags", () => {
    useStudioStore.setState({
      isEditComponentDialogOpen: true,
      editingComponentId: "spotlight-card",
    });

    renderToString(<EditComponentDialog />);

    const autoSuggestBtn = buttonClickMap.get("Auto-suggest 5 tags");
    const saveBtn = buttonClickMap.get("Save Changes");
    expect(autoSuggestBtn).toBeDefined();
    expect(saveBtn).toBeDefined();

    autoSuggestBtn!();
    saveBtn!({ preventDefault: () => {} });

    const updated = useStudioStore.getState().userComponents["spotlight-card"];
    expect(Array.isArray(updated.tags)).toBe(true);
    expect(updated.tags!.length).toBe(MAX_TAGS_PER_COMPONENT);
  });

  it("should close dialog when onOpenChange(false) is triggered", () => {
    useStudioStore.setState({
      isEditComponentDialogOpen: true,
      editingComponentId: "spotlight-card",
    });
    renderToString(<EditComponentDialog />);

    expect(lastDialogOnOpenChange).toBeDefined();
    if (lastDialogOnOpenChange) {
      lastDialogOnOpenChange(false);
      expect(useStudioStore.getState().isEditComponentDialogOpen).toBe(false);
    }
  });

  it("should support updating component metadata directly", () => {
    useStudioStore.getState().updateComponentMetadata("spotlight-card", {
      name: "Renamed Modern Card",
      description: "Updated description for test",
      category: "Block",
      componentType: "Block",
      tags: ["hero", "layout", "responsive"],
    });

    const updated = useStudioStore.getState().userComponents["spotlight-card"];
    expect(updated.name).toBe("Renamed Modern Card");
    expect(updated.description).toBe("Updated description for test");
    expect(updated.category).toBe("Block");
    expect(updated.componentType).toBe("Block");
    expect(updated.tags).toEqual(["hero", "layout", "responsive"]);
  });
});
