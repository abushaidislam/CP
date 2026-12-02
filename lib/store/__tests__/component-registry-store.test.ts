import { describe, it, expect, beforeEach } from "bun:test";
import { useStudioStore, createInitialUserComponents, studioPersistMerge } from "../studio-store";

describe("Component Registry & Work History Store Slice", () => {
  beforeEach(() => {
    useStudioStore.setState((state) => ({
      ...state,
      userComponents: {},
      recentComponentIds: [],
      quickPreviewComponentId: null,
      isCreateComponentDialogOpen: false,
    }));
  });

  it("should create a new component from blank slate and select it", () => {
    const store = useStudioStore.getState();
    const newId = store.createComponent({
      name: "Hero Section",
      description: "My custom animated hero",
      category: "Heroes",
    });

    const state = useStudioStore.getState();
    expect(newId).toBeDefined();
    expect(state.userComponents[newId]).toBeDefined();
    expect(state.userComponents[newId].name).toBe("Hero Section");
    expect(state.userComponents[newId].category).toBe("Heroes");
    expect(state.currentTemplateId).toBe(newId);
    expect(state.recentComponentIds[0]).toBe(newId);
  });

  it("should create a new component by cloning an existing starter template", () => {
    const store = useStudioStore.getState();
    const newId = store.createComponent({
      name: "Custom Spotlight",
      starterTemplateId: "spotlight-card",
      category: "Cards",
    });

    const state = useStudioStore.getState();
    expect(state.userComponents[newId].files["component.tsx"]).toContain("Spotlight");
    expect(state.userComponents[newId].category).toBe("Cards");
  });

  it("should record component visit and maintain recent history order without duplicates", () => {
    const store = useStudioStore.getState();
    const idA = store.createComponent({ name: "Component A" });
    const idB = store.createComponent({ name: "Component B" });
    const idC = store.createComponent({ name: "Component C" });

    store.recordComponentVisit(idA);
    const state = useStudioStore.getState();
    expect(state.recentComponentIds[0]).toBe(idA);
    expect(state.recentComponentIds.filter((id) => id === idA).length).toBe(1);
  });

  it("should duplicate an existing component with clean copies of files", () => {
    const store = useStudioStore.getState();
    const originalId = store.createComponent({ name: "Original Card", category: "Cards" });
    const dupId = store.duplicateUserComponent(originalId, "Original Card Copy");

    const state = useStudioStore.getState();
    expect(dupId).not.toBe(originalId);
    expect(state.userComponents[dupId].name).toBe("Original Card Copy");
    expect(state.userComponents[dupId].category).toBe("Cards");
  });

  it("should delete custom user component and update recent list", () => {
    const store = useStudioStore.getState();
    const customId = store.createComponent({ name: "Temporary Button" });
    expect(useStudioStore.getState().userComponents[customId]).toBeDefined();

    store.deleteUserComponent(customId);
    const state = useStudioStore.getState();
    expect(state.userComponents[customId]).toBeUndefined();
    expect(state.recentComponentIds.includes(customId)).toBe(false);
  });

  it("should toggle create dialog and quick preview state", () => {
    const store = useStudioStore.getState();
    store.setCreateComponentDialogOpen(true);
    expect(useStudioStore.getState().isCreateComponentDialogOpen).toBe(true);

    store.setQuickPreviewComponentId("spotlight-card");
    expect(useStudioStore.getState().quickPreviewComponentId).toBe("spotlight-card");
    store.setQuickPreviewComponentId(null);
    expect(useStudioStore.getState().quickPreviewComponentId).toBeNull();
  });

  it("should load an existing component and synchronize files and history visit", () => {
    const store = useStudioStore.getState();
    const compId = store.createComponent({ name: "Loaded Comp", category: "Test" });
    store.updateFile("component.tsx", "// custom loaded component code");

    // create another component
    const otherId = store.createComponent({ name: "Other Comp" });
    expect(useStudioStore.getState().currentTemplateId).toBe(otherId);

    // load previous component
    store.loadComponent(compId);
    const state = useStudioStore.getState();
    expect(state.currentTemplateId).toBe(compId);
    expect(state.files["component.tsx"]).toBe("// custom loaded component code");
    expect(state.recentComponentIds[0]).toBe(compId);
  });

  it("should sync userComponents[currentTemplateId].files on updateFile", () => {
    const store = useStudioStore.getState();
    const id = store.createComponent({ name: "Sync Component" });
    store.updateFile("component.tsx", "// modified in editor");

    const state = useStudioStore.getState();
    expect(state.files["component.tsx"]).toBe("// modified in editor");
    expect(state.userComponents[id].files["component.tsx"]).toBe("// modified in editor");
  });

  it("should reset current template to component files on resetCurrentTemplate", () => {
    const store = useStudioStore.getState();
    const id = store.createComponent({ name: "Reset Target" });
    const originalCode = useStudioStore.getState().files["component.tsx"];

    useStudioStore.setState((s) => ({
      files: { ...s.files, "component.tsx": "// transient broken edit" },
    }));
    expect(useStudioStore.getState().files["component.tsx"]).toBe("// transient broken edit");

    store.resetCurrentTemplate();
    const state = useStudioStore.getState();
    expect(state.files["component.tsx"]).toBe(originalCode);
  });

  it("should allow deleting built-in components and track them in deletedBuiltInIds", () => {
    useStudioStore.setState((state) => ({
      userComponents: {
        ...state.userComponents,
        "test-builtin": {
          id: "test-builtin",
          name: "BuiltIn Comp",
          description: "Built-in",
          category: "Custom",
          isBuiltIn: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          files: {
            "component.tsx": "// builtin",
            "demo.tsx": "// demo",
            "index.css": "",
          },
          dependencies: [],
        },
      },
      currentTemplateId: "test-builtin",
    }));

    const store = useStudioStore.getState();
    expect(useStudioStore.getState().userComponents["test-builtin"]).toBeDefined();

    store.deleteUserComponent("test-builtin");
    const state = useStudioStore.getState();
    expect(state.userComponents["test-builtin"]).toBeUndefined();
    expect(state.deletedBuiltInIds).toContain("test-builtin");
    expect(state.currentTemplateId).not.toBe("test-builtin");
  });

  it("should reset selectedCheckpointId and compilerError when deleting active custom component", () => {
    const store = useStudioStore.getState();
    const customId = store.createComponent({ name: "Custom To Delete" });
    useStudioStore.setState({
      selectedCheckpointId: "cp-123",
      compilerError: "SyntaxError: unexpected token",
    });

    store.deleteUserComponent(customId);
    const state = useStudioStore.getState();
    expect(state.currentTemplateId).not.toBe(customId);
    expect(state.selectedCheckpointId).toBeNull();
    expect(state.compilerError).toBeNull();
  });

  it("should sync dependencies changes to userComponents[currentTemplateId].dependencies", () => {
    const store = useStudioStore.getState();
    const id = store.createComponent({ name: "Deps Component" });

    store.addDependency("framer-motion");
    expect(useStudioStore.getState().userComponents[id].dependencies).toContain("framer-motion");

    store.toggleDependency("canvas-confetti");
    expect(useStudioStore.getState().userComponents[id].dependencies).toContain("canvas-confetti");

    store.removeDependency("framer-motion");
    expect(useStudioStore.getState().userComponents[id].dependencies).not.toContain("framer-motion");

    store.clearAllDependencies();
    expect(useStudioStore.getState().userComponents[id].dependencies).toEqual([]);
  });

  it("should cap recentComponentIds at 50", () => {
    const store = useStudioStore.getState();
    for (let i = 0; i < 55; i++) {
      store.recordComponentVisit(`comp-${i}`);
    }
    const state = useStudioStore.getState();
    expect(state.recentComponentIds.length).toBeLessThanOrEqual(50);
  });

  it("should copy from user component files when creating variant with copyFromActive = false", () => {
    const store = useStudioStore.getState();
    const customId = store.createComponent({ name: "Custom Variant Base" });
    store.updateFile("component.tsx", "// custom unique code for variant");

    store.createVariant("Clean Variant", false);
    const state = useStudioStore.getState();
    expect(state.files["component.tsx"]).toBe("// custom unique code for variant");
  });

  it("should update component preview image and persist timestamp", () => {
    const store = useStudioStore.getState();
    const id = store.createComponent({ name: "Preview Target Comp" });
    const initialUpdatedAt = useStudioStore.getState().userComponents[id].updatedAt;

    const sampleSvg = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'><rect width='100' height='100' fill='red'/></svg>";
    store.updateComponentPreview(id, sampleSvg);

    const state = useStudioStore.getState();
    expect(state.userComponents[id].previewImage).toBe(sampleSvg);
    expect(state.userComponents[id].updatedAt).toBeGreaterThanOrEqual(initialUpdatedAt);

    // No-op for non-existent component
    store.updateComponentPreview("non-existent-id", sampleSvg);
    expect(useStudioStore.getState().userComponents["non-existent-id"]).toBeUndefined();
  });

  it("should seed default templates with vibrant preview images and balanced categories", () => {
    const initialComponents = createInitialUserComponents();
    const componentList = Object.values(initialComponents);

    expect(componentList.length).toBeGreaterThanOrEqual(7);

    const expectedIds = [
      "ink-orbit-hero",
      "spotlight-card",
      "neon-glow-button",
      "live-ping-status-pill",
    ];

    for (const id of expectedIds) {
      const comp = initialComponents[id];
      expect(comp).toBeDefined();
      expect(comp.id).toBe(id);
      expect(comp.previewImage).toBeDefined();
      expect(comp.files["component.tsx"]).toBeDefined();
    }

    const store = useStudioStore.getState();
    const blankId = store.createComponent({ name: "Blank Slate" });
    const blankComp = useStudioStore.getState().userComponents[blankId];
    expect(blankComp.previewImage).toBeDefined();
    expect(blankComp.previewImage?.startsWith("data:image/svg+xml")).toBe(true);

    const dupId = store.duplicateUserComponent(blankId);
    expect(useStudioStore.getState().userComponents[dupId].previewImage).toBe(blankComp.previewImage);
  });

  it("should merge initial starter templates with older persisted state", () => {
    const olderPersistedState = {
      userComponents: {
        "custom-old": {
          id: "custom-old",
          name: "Old Custom Card",
          description: "From older app version",
          category: "Cards",
          createdAt: 1690000000000,
          updatedAt: 1690000000000,
          files: {
            "component.tsx": "// old custom",
            "demo.tsx": "// old demo",
            "index.css": "",
          },
          dependencies: [],
        },
      },
    };

    const merged = studioPersistMerge(olderPersistedState, useStudioStore.getState());
    expect(merged.userComponents["custom-old"]).toBeDefined();
    expect(merged.userComponents["spotlight-card"]).toBeDefined();
    expect(merged.userComponents["neon-glow-button"]).toBeDefined();
    expect(merged.userComponents["live-ping-status-pill"]).toBeDefined();
    expect(merged.userComponents["ink-orbit-hero"]).toBeDefined();
  });

  it("should update component name, description, and category via updateComponentMetadata", () => {
    const store = useStudioStore.getState();
    const id = store.createComponent({
      name: "Original Name",
      description: "Original Description",
      category: "Custom",
    });

    store.updateComponentMetadata(id, {
      name: "Updated Name",
      description: "Updated Description",
      category: "Heroes",
    });

    const updated = useStudioStore.getState().userComponents[id];
    expect(updated).toBeDefined();
    expect(updated.name).toBe("Updated Name");
    expect(updated.description).toBe("Updated Description");
    expect(updated.category).toBe("Heroes");
    expect(useStudioStore.getState().repoSyncStatus).toBe("dirty");
  });

  it("should update built-in template metadata and create an editable userComponent entry", () => {
    const store = useStudioStore.getState();
    store.updateComponentMetadata("ink-orbit-hero", {
      name: "Customized Ink Orbit Hero",
      description: "A customized 3D sculpture description",
      category: "Custom",
    });

    const customized = useStudioStore.getState().userComponents["ink-orbit-hero"];
    expect(customized).toBeDefined();
    expect(customized.name).toBe("Customized Ink Orbit Hero");
    expect(customized.description).toBe("A customized 3D sculpture description");
    expect(customized.category).toBe("Custom");
  });

  it("should toggle edit component dialog state and track editingComponentId", () => {
    const store = useStudioStore.getState();
    store.setEditComponentDialogOpen(true, "comp-123");
    expect(useStudioStore.getState().isEditComponentDialogOpen).toBe(true);
    expect(useStudioStore.getState().editingComponentId).toBe("comp-123");

    store.setEditComponentDialogOpen(false);
    expect(useStudioStore.getState().isEditComponentDialogOpen).toBe(false);
    expect(useStudioStore.getState().editingComponentId).toBeNull();
  });

  it("should delete local-only built-in templates without requiring server repo-sync and keep them deleted across studioPersistMerge", async () => {
    const initial = createInitialUserComponents();
    useStudioStore.setState({
      userComponents: {
        "bento-metric-grid": initial["bento-metric-grid"],
      },
      deletedBuiltInIds: [],
    });

    const originalFetch = globalThis.fetch;
    let fetchCalled = false;
    globalThis.fetch = (async () => {
      fetchCalled = true;
      return new Response(JSON.stringify({ success: false, requiresOwnerAuth: true }), {
        status: 401,
      });
    }) as unknown as typeof fetch;

    try {
      const result = await useStudioStore
        .getState()
        .deleteUserComponent("bento-metric-grid", { awaitServer: true });
      expect(result.success).toBe(true);
      expect(fetchCalled).toBe(false);

      const stateAfter = useStudioStore.getState();
      expect(stateAfter.userComponents["bento-metric-grid"]).toBeUndefined();
      expect(stateAfter.deletedBuiltInIds).toContain("bento-metric-grid");

      const rehydrated = studioPersistMerge(
        {
          userComponents: stateAfter.userComponents,
          deletedBuiltInIds: stateAfter.deletedBuiltInIds,
        },
        stateAfter
      );
      expect(rehydrated.userComponents["bento-metric-grid"]).toBeUndefined();
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("should sync server delete for savedInRepo components and preserve component on 401 auth failure", async () => {
    useStudioStore.setState({
      userComponents: {
        "repo-card": {
          id: "repo-card",
          name: "Repo Card",
          description: "Synced",
          category: "Cards",
          isBuiltIn: false,
          savedInRepo: true,
          repoSlug: "repo-card",
          createdAt: 1000,
          updatedAt: 1000,
          files: { "component.tsx": "", "demo.tsx": "", "index.css": "" },
          dependencies: [],
        },
      },
    });

    const originalFetch = globalThis.fetch;
    const originalWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = globalThis;

    try {
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            success: false,
            requiresOwnerAuth: true,
            error: "Owner authentication required to delete components from the repository.",
          }),
          { status: 401 }
        )) as unknown as typeof fetch;

      const failRes = await useStudioStore
        .getState()
        .deleteUserComponent("repo-card", { awaitServer: true });
      expect(failRes.success).toBe(false);
      expect(failRes.requiresOwnerAuth).toBe(true);
      expect(useStudioStore.getState().userComponents["repo-card"]).toBeDefined();

      let deletedUrl = "";
      globalThis.fetch = (async (input: RequestInfo | URL) => {
        deletedUrl = String(input);
        return new Response(
          JSON.stringify({ success: true, removed: true, totalRepoComponents: 0 }),
          { status: 200 }
        );
      }) as unknown as typeof fetch;

      const okRes = await useStudioStore
        .getState()
        .deleteUserComponent("repo-card", { awaitServer: true });
      expect(okRes.success).toBe(true);
      expect(deletedUrl).toContain("/api/repo-sync?id=repo-card&slug=repo-card");
      expect(useStudioStore.getState().userComponents["repo-card"]).toBeUndefined();
    } finally {
      globalThis.fetch = originalFetch;
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = originalWindow;
      }
    }
  });

  it("should reconcile empty server summaries in seedRepoSummaries without leaving stale repo/built-in components", () => {
    useStudioStore.setState({
      userComponents: {
        "ink-orbit-hero": {
          id: "ink-orbit-hero",
          name: "Ink Orbit",
          description: "Built-in",
          category: "Heroes",
          isBuiltIn: true,
          savedInRepo: true,
          createdAt: 1000,
          updatedAt: 1000,
          files: { "component.tsx": "", "demo.tsx": "", "index.css": "" },
          dependencies: [],
        },
        "local-draft": {
          id: "local-draft",
          name: "Local Draft",
          description: "Unsaved",
          category: "Custom",
          isBuiltIn: false,
          savedInRepo: false,
          createdAt: 1000,
          updatedAt: 1000,
          files: { "component.tsx": "", "demo.tsx": "", "index.css": "" },
          dependencies: [],
        },
      },
    });

    useStudioStore.getState().seedRepoSummaries([]);
    const state = useStudioStore.getState();
    expect(state.userComponents["ink-orbit-hero"]).toBeUndefined();
    expect(state.userComponents["local-draft"]).toBeDefined();
  });
});


