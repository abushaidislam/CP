import { describe, it, expect, beforeEach } from "bun:test";
import { useStudioStore } from "../studio-store";

describe("Studio Version Control Slice", () => {
  beforeEach(() => {
    useStudioStore.setState((state) => ({
      ...state,
      variantsByTemplate: {},
      activeVariantByTemplate: {},
      currentTemplateId: "ink-orbit-hero",
      files: {
        "component.tsx": "// initial component",
        "demo.tsx": "// initial demo",
        "index.css": "/* initial css */",
      },
      dependencies: ["lucide-react"],
      isHistorySheetOpen: false,
      selectedCheckpointId: null,
      isCreateVariantDialogOpen: false,
      isSaveCheckpointDialogOpen: false,
    }));
  });

  it("should initialize default variant when accessed or template loaded", () => {
    const store = useStudioStore.getState();
    expect(store.createVariant).toBeDefined();
    store.createVariant("Minimal");
    const state = useStudioStore.getState();
    const variants = state.variantsByTemplate[state.currentTemplateId] || [];
    expect(variants.some((v) => v.name === "Minimal")).toBe(true);
  });

  it("should create manual checkpoints with custom notes and clone files", () => {
    const store = useStudioStore.getState();
    store.saveCheckpoint("v1: initial release", "first checkpoint");
    const state = useStudioStore.getState();
    const currentVariantId = state.activeVariantByTemplate[state.currentTemplateId];
    const variants = state.variantsByTemplate[state.currentTemplateId] || [];
    const activeVar = variants.find((v) => v.id === currentVariantId);
    expect(activeVar?.checkpoints.length).toBeGreaterThan(0);
    expect(activeVar?.checkpoints[0].name).toBe("v1: initial release");
    expect(activeVar?.checkpoints[0].description).toBe("first checkpoint");
    expect(activeVar?.checkpoints[0].files["component.tsx"]).toBe("// initial component");
  });

  it("should restore a checkpoint to working files", () => {
    const store = useStudioStore.getState();
    store.updateFile("component.tsx", "// modified code");
    store.saveCheckpoint("Check 2");

    // change code again
    store.updateFile("component.tsx", "// new temporary code");
    expect(useStudioStore.getState().files["component.tsx"]).toBe("// new temporary code");

    // restore
    const state = useStudioStore.getState();
    const activeVar = state.variantsByTemplate[state.currentTemplateId]?.find(
      (v) => v.id === state.activeVariantByTemplate[state.currentTemplateId]
    );
    const targetCheckpoint = activeVar?.checkpoints[0];
    expect(targetCheckpoint).toBeDefined();
    if (targetCheckpoint) {
      store.restoreCheckpoint(targetCheckpoint.id);
      expect(useStudioStore.getState().files["component.tsx"]).toBe("// modified code");
    }
  });

  it("should fork checkpoint to a new variant and switch to it", () => {
    const store = useStudioStore.getState();
    store.updateFile("component.tsx", "// checkpoint code to fork");
    store.saveCheckpoint("Pre-fork snapshot");

    const stateBefore = useStudioStore.getState();
    const activeVar = stateBefore.variantsByTemplate[stateBefore.currentTemplateId]?.find(
      (v) => v.id === stateBefore.activeVariantByTemplate[stateBefore.currentTemplateId]
    );
    const cp = activeVar?.checkpoints[0];
    expect(cp).toBeDefined();

    store.updateFile("component.tsx", "// post-checkpoint different code");
    store.forkCheckpointToNewVariant(cp!.id, "Forked Variant");

    const stateAfter = useStudioStore.getState();
    const activeVarId = stateAfter.activeVariantByTemplate[stateAfter.currentTemplateId];
    const currentVariants = stateAfter.variantsByTemplate[stateAfter.currentTemplateId] || [];
    const newActiveVar = currentVariants.find((v) => v.id === activeVarId);

    expect(newActiveVar?.name).toBe("Forked Variant");
    expect(stateAfter.files["component.tsx"]).toBe("// checkpoint code to fork");
  });

  it("should switch variants and keep files isolated", () => {
    const store = useStudioStore.getState();
    store.createVariant("Variant A");
    store.updateFile("component.tsx", "// code for variant A");

    store.createVariant("Variant B");
    store.updateFile("component.tsx", "// code for variant B");
    expect(useStudioStore.getState().files["component.tsx"]).toBe("// code for variant B");

    // Switch back to Variant A
    const state = useStudioStore.getState();
    const varA = state.variantsByTemplate[state.currentTemplateId]?.find((v) => v.name === "Variant A");
    expect(varA).toBeDefined();
    store.switchVariant(varA!.id);

    expect(useStudioStore.getState().files["component.tsx"]).toBe("// code for variant A");
  });

  it("should cap checkpoints at 50 per variant", () => {
    const store = useStudioStore.getState();
    for (let i = 1; i <= 55; i++) {
      store.saveCheckpoint(`Checkpoint ${i}`);
    }

    const state = useStudioStore.getState();
    const activeVarId = state.activeVariantByTemplate[state.currentTemplateId];
    const activeVar = state.variantsByTemplate[state.currentTemplateId]?.find((v) => v.id === activeVarId);
    expect(activeVar?.checkpoints.length).toBe(50);
    // Newest first:
    expect(activeVar?.checkpoints[0].name).toBe("Checkpoint 55");
  });

  it("should delete and rename variants", () => {
    const store = useStudioStore.getState();
    store.createVariant("Temp Variant");
    let state = useStudioStore.getState();
    const tempVar = state.variantsByTemplate[state.currentTemplateId]?.find((v) => v.name === "Temp Variant");
    expect(tempVar).toBeDefined();

    store.renameVariant(tempVar!.id, "Renamed Variant");
    state = useStudioStore.getState();
    expect(state.variantsByTemplate[state.currentTemplateId]?.some((v) => v.name === "Renamed Variant")).toBe(true);

    store.deleteVariant(tempVar!.id);
    state = useStudioStore.getState();
    expect(state.variantsByTemplate[state.currentTemplateId]?.some((v) => v.id === tempVar!.id)).toBe(false);
  });

  it("should manage dialog and sheet visibility states", () => {
    const store = useStudioStore.getState();
    store.setHistorySheetOpen(true);
    expect(useStudioStore.getState().isHistorySheetOpen).toBe(true);

    store.setSelectedCheckpointId("cp-123");
    expect(useStudioStore.getState().selectedCheckpointId).toBe("cp-123");

    store.setCreateVariantDialogOpen(true);
    expect(useStudioStore.getState().isCreateVariantDialogOpen).toBe(true);

    store.setSaveCheckpointDialogOpen(true);
    expect(useStudioStore.getState().isSaveCheckpointDialogOpen).toBe(true);
  });

  it("should delete checkpoint and reset selectedCheckpointId if matching", () => {
    const store = useStudioStore.getState();
    store.saveCheckpoint("Checkpoint to Delete");
    let state = useStudioStore.getState();
    const activeVar = state.variantsByTemplate[state.currentTemplateId]?.find(
      (v) => v.id === state.activeVariantByTemplate[state.currentTemplateId]
    );
    const cp = activeVar?.checkpoints[0];
    expect(cp).toBeDefined();

    store.setSelectedCheckpointId(cp!.id);
    expect(useStudioStore.getState().selectedCheckpointId).toBe(cp!.id);

    store.deleteCheckpoint(cp!.id);
    state = useStudioStore.getState();
    const updatedVar = state.variantsByTemplate[state.currentTemplateId]?.find(
      (v) => v.id === state.activeVariantByTemplate[state.currentTemplateId]
    );
    expect(updatedVar?.checkpoints.some((c) => c.id === cp!.id)).toBe(false);
    expect(state.selectedCheckpointId).toBeNull();
  });

  it("should prevent deleting default variant even if renamed", () => {
    const store = useStudioStore.getState();
    store.createVariant("Temp");
    let state = useStudioStore.getState();
    const defaultVar = state.variantsByTemplate[state.currentTemplateId]?.find(
      (v) => v.id.startsWith("var-default-")
    );
    expect(defaultVar).toBeDefined();

    store.renameVariant(defaultVar!.id, "Custom Core Name");
    store.deleteVariant(defaultVar!.id);
    state = useStudioStore.getState();
    expect(state.variantsByTemplate[state.currentTemplateId]?.some((v) => v.id === defaultVar!.id)).toBe(true);
  });

  it("should clear compilerError when restoring checkpoint", () => {
    const store = useStudioStore.getState();
    store.saveCheckpoint("Clean snapshot");
    const stateBefore = useStudioStore.getState();
    const activeVar = stateBefore.variantsByTemplate[stateBefore.currentTemplateId]?.find(
      (v) => v.id === stateBefore.activeVariantByTemplate[stateBefore.currentTemplateId]
    );
    const cpId = activeVar!.checkpoints[0].id;

    store.setCompilerState(true, "SyntaxError: Unexpected token");
    expect(useStudioStore.getState().compilerError).toBe("SyntaxError: Unexpected token");

    store.restoreCheckpoint(cpId);
    expect(useStudioStore.getState().compilerError).toBeNull();
  });

  it("should fallback to 'Checkpoint' if saving with empty name", () => {
    const store = useStudioStore.getState();
    store.saveCheckpoint("   ");
    const state = useStudioStore.getState();
    const activeVar = state.variantsByTemplate[state.currentTemplateId]?.find(
      (v) => v.id === state.activeVariantByTemplate[state.currentTemplateId]
    );
    expect(activeVar?.checkpoints[0].name).toBe("Checkpoint");
  });

  it("should delete and restore checkpoints even when activeVariantByTemplate is unset or stale", () => {
    const store = useStudioStore.getState();
    const templateId = store.currentTemplateId;

    store.updateFile("component.tsx", "export const V1 = () => <div>V1</div>;");
    store.saveCheckpoint("Snapshot V1");
    store.updateFile("component.tsx", "export const V2 = () => <div>V2</div>;");
    store.saveCheckpoint("Snapshot V2");

    const variantsBefore = useStudioStore.getState().variantsByTemplate[templateId];
    const cpV2Id = variantsBefore[0].checkpoints[0].id;
    const cpV1Id = variantsBefore[0].checkpoints[1].id;

    // Simulate stale/missing activeVariantByTemplate mapping
    useStudioStore.setState({
      activeVariantByTemplate: {
        ...useStudioStore.getState().activeVariantByTemplate,
        [templateId]: "non-existent-variant-id",
      },
    });

    // Restore V1 should still work via fallback resolution
    useStudioStore.getState().restoreCheckpoint(cpV1Id);
    expect(useStudioStore.getState().files["component.tsx"]).toBe(
      "export const V1 = () => <div>V1</div>;"
    );

    // Delete V2 should also work via fallback resolution
    useStudioStore.getState().deleteCheckpoint(cpV2Id);
    const remaining = useStudioStore.getState().variantsByTemplate[templateId][0].checkpoints;
    expect(remaining.some((c) => c.id === cpV2Id)).toBe(false);
    expect(remaining.some((c) => c.id === cpV1Id)).toBe(true);
  });

  it("should prevent deleting MCP default variant ('var-default') even after renaming", () => {
    const templateId = useStudioStore.getState().currentTemplateId;
    const now = Date.now();
    useStudioStore.setState({
      activeVariantByTemplate: { [templateId]: "var-default" },
      variantsByTemplate: {
        [templateId]: [
          {
            id: "var-default",
            name: "Renamed MCP Base",
            createdAt: now - 1000,
            updatedAt: now,
            files: {
              "component.tsx": "export const A = () => null;",
              "default.tsx": "export default function Demo() { return null; }",
              "demo.tsx": "export default function Demo() { return null; }",
              "index.css": "",
            },
            dependencies: [],
            checkpoints: [],
          },
          {
            id: "var-secondary",
            name: "Secondary",
            createdAt: now,
            updatedAt: now,
            files: {
              "component.tsx": "export const B = () => null;",
              "default.tsx": "export default function Demo() { return null; }",
              "demo.tsx": "export default function Demo() { return null; }",
              "index.css": "",
            },
            dependencies: [],
            checkpoints: [],
          },
        ],
      },
    });

    useStudioStore.getState().deleteVariant("var-default");
    const variants = useStudioStore.getState().variantsByTemplate[templateId];
    expect(variants.some((v) => v.id === "var-default")).toBe(true);
    expect(variants.length).toBe(2);
  });

  it("should preserve outgoing variant edits when switching or creating variants and not clobber on same-variant switch", () => {
    const store = useStudioStore.getState();
    const templateId = store.currentTemplateId;
    // Initialize Default variant first
    store.saveCheckpoint("Baseline");
    const defaultVarId = useStudioStore.getState().activeVariantByTemplate[templateId];
    expect(defaultVarId).toBeDefined();

    // Edit working file directly (simulating out-of-band update) and switch to same variant
    useStudioStore.setState((s) => ({
      files: { ...s.files, "component.tsx": "export const LiveEdit = () => <div/>;" },
    }));
    useStudioStore.getState().switchVariant(defaultVarId);
    expect(useStudioStore.getState().files["component.tsx"]).toBe(
      "export const LiveEdit = () => <div/>;"
    );

    // Create a new variant and ensure Default variant kept LiveEdit
    useStudioStore.getState().createVariant("Experiment", true);
    useStudioStore.getState().updateFile("component.tsx", "export const Exp = () => <span/>;");
    useStudioStore.getState().switchVariant(defaultVarId);
    expect(useStudioStore.getState().files["component.tsx"]).toBe(
      "export const LiveEdit = () => <div/>;"
    );
  });

  it("should mark repoSyncStatus dirty on checkpoint deletion and ignore no-op updateFile calls", () => {
    const store = useStudioStore.getState();
    const templateId = store.currentTemplateId;
    store.saveCheckpoint("Keep me");
    store.saveCheckpoint("Delete me");
    const cpToDelete = useStudioStore.getState().variantsByTemplate[templateId][0].checkpoints[0].id;

    // Reset repoSyncStatus to synced
    useStudioStore.setState({ repoSyncStatus: "synced" });

    // No-op updateFile with identical content must NOT dirty repoSyncStatus
    const currentCode = useStudioStore.getState().files["component.tsx"];
    useStudioStore.getState().updateFile("component.tsx", currentCode);
    expect(useStudioStore.getState().repoSyncStatus).toBe("synced");

    // Deleting a checkpoint MUST mark repoSyncStatus dirty so Repo Sync persists the deletion
    useStudioStore.getState().deleteCheckpoint(cpToDelete);
    expect(useStudioStore.getState().repoSyncStatus).toBe("dirty");
  });
});

