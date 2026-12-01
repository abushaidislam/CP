import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import { createDefaultVariant, normalizeStudioFiles } from "../default-previews";
import { flushPendingStorageNow } from "../storage";
import type {
  ComponentCheckpoint,
  ComponentVariant,
  StudioFiles,
  StudioSliceCreator,
  StudioState,
} from "../types";

export type VersionControlSlice = Pick<
  StudioState,
  | "variantsByTemplate"
  | "activeVariantByTemplate"
  | "isHistorySheetOpen"
  | "selectedCheckpointId"
  | "isCreateVariantDialogOpen"
  | "isSaveCheckpointDialogOpen"
  | "createVariant"
  | "switchVariant"
  | "deleteVariant"
  | "renameVariant"
  | "saveCheckpoint"
  | "restoreCheckpoint"
  | "forkCheckpointToNewVariant"
  | "deleteCheckpoint"
  | "setHistorySheetOpen"
  | "setSelectedCheckpointId"
  | "setCreateVariantDialogOpen"
  | "setSaveCheckpointDialogOpen"
>;

export function isDefaultComponentVariant(variant?: ComponentVariant | null): boolean {
  if (!variant) return false;
  return (
    variant.id === "var-default" ||
    variant.id.startsWith("var-default-") ||
    variant.name === "Default"
  );
}

function resolveActiveVariant(
  variants: ComponentVariant[],
  activeId?: string
): ComponentVariant | undefined {
  if (variants.length === 0) return undefined;
  return variants.find((v) => v.id === activeId) || variants[0];
}

function syncOutgoingActiveVariant(
  variants: ComponentVariant[],
  activeId: string | undefined,
  files: StudioFiles,
  dependencies: string[]
): ComponentVariant[] {
  const activeVar = resolveActiveVariant(variants, activeId);
  if (!activeVar) return variants;
  const normalized = normalizeStudioFiles(files);
  return variants.map((v) =>
    v.id === activeVar.id
      ? {
          ...v,
          files: normalized,
          dependencies: [...dependencies],
          updatedAt: Date.now(),
        }
      : v
  );
}

function buildDirtyUserComponents(
  state: StudioState,
  templateId: string,
  nextFiles?: StudioFiles,
  nextDeps?: string[]
): {
  userComponents: StudioState["userComponents"];
  repoSyncStatus: StudioState["repoSyncStatus"];
} {
  const existingComp = state.userComponents?.[templateId];
  const nextRepoSyncStatus: StudioState["repoSyncStatus"] =
    state.repoSyncStatus === "syncing" ? "syncing" : "dirty";

  if (!existingComp) {
    return {
      userComponents: state.userComponents,
      repoSyncStatus: nextRepoSyncStatus,
    };
  }

  return {
    userComponents: {
      ...state.userComponents,
      [templateId]: {
        ...existingComp,
        ...(nextFiles ? { files: normalizeStudioFiles(nextFiles) } : {}),
        ...(nextDeps ? { dependencies: [...nextDeps] } : {}),
        savedInRepo: false,
        updatedAt: Date.now(),
      },
    },
    repoSyncStatus: nextRepoSyncStatus,
  };
}

export const createVersionControlSlice: StudioSliceCreator<VersionControlSlice> = (
  set
) => ({
  variantsByTemplate: DEFAULT_TEMPLATES.reduce<Record<string, ComponentVariant[]>>(
    (acc, tmpl) => {
      acc[tmpl.id] = [createDefaultVariant(tmpl.id, tmpl.files, tmpl.dependencies)];
      return acc;
    },
    {}
  ),
  activeVariantByTemplate: DEFAULT_TEMPLATES.reduce<Record<string, string>>(
    (acc, tmpl) => {
      acc[tmpl.id] = `var-default-${tmpl.id}`;
      return acc;
    },
    {}
  ),

  isHistorySheetOpen: false,
  selectedCheckpointId: null,
  isCreateVariantDialogOpen: false,
  isSaveCheckpointDialogOpen: false,

  createVariant: (name, copyFromActive = true) => {
    set((state) => {
      const templateId = state.currentTemplateId;
      let currentVariants = state.variantsByTemplate?.[templateId]
        ? [...state.variantsByTemplate[templateId]]
        : [];
      const currentActiveId = state.activeVariantByTemplate?.[templateId];

      if (currentVariants.length === 0) {
        const defVar = createDefaultVariant(
          templateId,
          state.files,
          state.dependencies
        );
        currentVariants = [defVar];
      } else {
        // Persist latest working files into the outgoing active variant before branching
        currentVariants = syncOutgoingActiveVariant(
          currentVariants,
          currentActiveId,
          state.files,
          state.dependencies
        );
      }

      let sourceFiles: StudioState["files"];
      let sourceDeps: string[];

      if (copyFromActive !== false) {
        sourceFiles = { ...state.files };
        sourceDeps = [...state.dependencies];
      } else {
        const builtInTmpl = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
        const defaultVar = currentVariants.find((v) => isDefaultComponentVariant(v));
        const fallbackSource =
          builtInTmpl ||
          defaultVar ||
          state.userComponents?.[templateId] ||
          DEFAULT_TEMPLATES[0];
        sourceFiles = { ...fallbackSource.files };
        sourceDeps = [...fallbackSource.dependencies];
      }

      const trimmedName = name.trim() || "Untitled Variant";
      const normalizedVariantFiles = normalizeStudioFiles(sourceFiles);
      const now = Date.now();
      const newVariant: ComponentVariant = {
        id: `var-${now}-${Math.random().toString(36).substring(2, 7)}`,
        name: trimmedName,
        createdAt: now,
        updatedAt: now,
        files: normalizedVariantFiles,
        dependencies: [...sourceDeps],
        checkpoints: [],
      };

      const updatedVariants = [...currentVariants, newVariant];
      const dirtyMeta = buildDirtyUserComponents(
        state,
        templateId,
        newVariant.files,
        newVariant.dependencies
      );

      return {
        files: { ...newVariant.files },
        dependencies: [...newVariant.dependencies],
        compilerError: null,
        ...dirtyMeta,
        variantsByTemplate: {
          ...(state.variantsByTemplate || {}),
          [templateId]: updatedVariants,
        },
        activeVariantByTemplate: {
          ...(state.activeVariantByTemplate || {}),
          [templateId]: newVariant.id,
        },
        selectedCheckpointId: null,
      };
    });
    flushPendingStorageNow();
  },

  switchVariant: (variantId) => {
    set((state) => {
      const templateId = state.currentTemplateId;
      const variants = state.variantsByTemplate?.[templateId] || [];
      const targetVariant = variants.find((v) => v.id === variantId);
      if (!targetVariant) return state;

      const currentActiveVar = resolveActiveVariant(
        variants,
        state.activeVariantByTemplate?.[templateId]
      );

      // If clicking the already-active variant, keep working edits intact and just normalize activeVariantId
      if (currentActiveVar && currentActiveVar.id === targetVariant.id) {
        return {
          activeVariantByTemplate: {
            ...(state.activeVariantByTemplate || {}),
            [templateId]: targetVariant.id,
          },
          selectedCheckpointId: null,
        };
      }

      // Preserve current working changes into the outgoing active variant before switching
      const syncedVariants = syncOutgoingActiveVariant(
        variants,
        currentActiveVar?.id,
        state.files,
        state.dependencies
      );

      const resolvedTarget =
        syncedVariants.find((v) => v.id === variantId) || targetVariant;
      const normalizedFiles = normalizeStudioFiles(resolvedTarget.files);
      const nextDeps = [...(resolvedTarget.dependencies || [])];
      const dirtyMeta = buildDirtyUserComponents(
        state,
        templateId,
        normalizedFiles,
        nextDeps
      );

      return {
        files: normalizedFiles,
        dependencies: nextDeps,
        compilerError: null,
        ...dirtyMeta,
        variantsByTemplate: {
          ...(state.variantsByTemplate || {}),
          [templateId]: syncedVariants,
        },
        activeVariantByTemplate: {
          ...(state.activeVariantByTemplate || {}),
          [templateId]: resolvedTarget.id,
        },
        selectedCheckpointId: null,
      };
    });
    flushPendingStorageNow();
  },

  deleteVariant: (variantId) => {
    set((state) => {
      const templateId = state.currentTemplateId;
      const variants = state.variantsByTemplate?.[templateId] || [];
      if (variants.length <= 1) return state;
      const targetVariant = variants.find((v) => v.id === variantId);
      if (!targetVariant || isDefaultComponentVariant(targetVariant)) {
        return state;
      }

      const currentActiveVar = resolveActiveVariant(
        variants,
        state.activeVariantByTemplate?.[templateId]
      );
      const updatedVariants = variants.filter((v) => v.id !== variantId);
      let activeId = currentActiveVar?.id || updatedVariants[0].id;
      let nextFiles = state.files;
      let nextDeps = state.dependencies;
      let clearError = false;

      if (activeId === variantId) {
        const fallback = updatedVariants[0];
        activeId = fallback.id;
        nextFiles = normalizeStudioFiles(fallback.files);
        nextDeps = [...(fallback.dependencies || [])];
        clearError = true;
      }

      const dirtyMeta = buildDirtyUserComponents(
        state,
        templateId,
        nextFiles,
        nextDeps
      );

      return {
        files: nextFiles,
        dependencies: nextDeps,
        ...(clearError ? { compilerError: null } : {}),
        ...dirtyMeta,
        variantsByTemplate: {
          ...(state.variantsByTemplate || {}),
          [templateId]: updatedVariants,
        },
        activeVariantByTemplate: {
          ...(state.activeVariantByTemplate || {}),
          [templateId]: activeId,
        },
        selectedCheckpointId: null,
      };
    });
    flushPendingStorageNow();
  },

  renameVariant: (variantId, newName) => {
    set((state) => {
      const templateId = state.currentTemplateId;
      const trimmed = newName.trim();
      if (!trimmed) return state;
      const variants = state.variantsByTemplate?.[templateId] || [];
      if (!variants.some((v) => v.id === variantId)) return state;

      const dirtyMeta = buildDirtyUserComponents(state, templateId);

      return {
        ...dirtyMeta,
        variantsByTemplate: {
          ...(state.variantsByTemplate || {}),
          [templateId]: variants.map((v) =>
            v.id === variantId
              ? { ...v, name: trimmed, updatedAt: Date.now() }
              : v
          ),
        },
      };
    });
    flushPendingStorageNow();
  },

  saveCheckpoint: (name, description) => {
    set((state) => {
      const templateId = state.currentTemplateId;
      let variants = state.variantsByTemplate?.[templateId]
        ? [...state.variantsByTemplate[templateId]]
        : [];
      let activeId = state.activeVariantByTemplate?.[templateId];

      if (variants.length === 0) {
        const defVar = createDefaultVariant(
          templateId,
          state.files,
          state.dependencies
        );
        variants = [defVar];
        activeId = defVar.id;
      } else if (!activeId || !variants.some((v) => v.id === activeId)) {
        activeId = variants[0].id;
      }

      const now = new Date();
      const nowMs = now.getTime();
      const trimmedName = name.trim() || "Checkpoint";
      const normalizedFiles = normalizeStudioFiles(state.files);
      const newCheckpoint: ComponentCheckpoint = {
        id: `cp-${nowMs}-${Math.random().toString(36).substring(2, 7)}`,
        name: trimmedName,
        description: description?.trim() || undefined,
        timestamp: now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        createdAt: nowMs,
        files: normalizedFiles,
        dependencies: [...state.dependencies],
      };

      const updatedVariants = variants.map((v) => {
        if (v.id === activeId) {
          const updatedCheckpoints = [newCheckpoint, ...(v.checkpoints || [])].slice(
            0,
            50
          );
          return {
            ...v,
            files: { ...normalizedFiles },
            dependencies: [...state.dependencies],
            updatedAt: nowMs,
            checkpoints: updatedCheckpoints,
          };
        }
        return v;
      });

      const dirtyMeta = buildDirtyUserComponents(state, templateId);

      return {
        ...dirtyMeta,
        variantsByTemplate: {
          ...(state.variantsByTemplate || {}),
          [templateId]: updatedVariants,
        },
        activeVariantByTemplate: {
          ...(state.activeVariantByTemplate || {}),
          [templateId]: activeId,
        },
      };
    });
    flushPendingStorageNow();
  },

  restoreCheckpoint: (checkpointId) => {
    set((state) => {
      const templateId = state.currentTemplateId;
      const variants = state.variantsByTemplate?.[templateId] || [];
      const activeVar = resolveActiveVariant(
        variants,
        state.activeVariantByTemplate?.[templateId]
      );
      if (!activeVar) return state;

      let targetCheckpoint = (activeVar.checkpoints || []).find(
        (cp) => cp.id === checkpointId
      );
      if (!targetCheckpoint) {
        for (const v of variants) {
          const found = (v.checkpoints || []).find((cp) => cp.id === checkpointId);
          if (found) {
            targetCheckpoint = found;
            break;
          }
        }
      }
      if (!targetCheckpoint) return state;

      const restoredFiles = normalizeStudioFiles(targetCheckpoint.files);
      const restoredDeps = [...(targetCheckpoint.dependencies || [])];
      const now = Date.now();

      const updatedVariants = variants.map((v) =>
        v.id === activeVar.id
          ? {
              ...v,
              files: { ...restoredFiles },
              dependencies: [...restoredDeps],
              updatedAt: now,
            }
          : v
      );

      const dirtyMeta = buildDirtyUserComponents(
        state,
        templateId,
        restoredFiles,
        restoredDeps
      );

      return {
        files: restoredFiles,
        dependencies: restoredDeps,
        compilerError: null,
        ...dirtyMeta,
        variantsByTemplate: {
          ...(state.variantsByTemplate || {}),
          [templateId]: updatedVariants,
        },
        activeVariantByTemplate: {
          ...(state.activeVariantByTemplate || {}),
          [templateId]: activeVar.id,
        },
        selectedCheckpointId: checkpointId,
      };
    });
    flushPendingStorageNow();
  },

  forkCheckpointToNewVariant: (checkpointId, newVariantName) => {
    set((state) => {
      const templateId = state.currentTemplateId;
      const rawVariants = state.variantsByTemplate?.[templateId] || [];
      const activeVar = resolveActiveVariant(
        rawVariants,
        state.activeVariantByTemplate?.[templateId]
      );

      let targetCheckpoint = (activeVar?.checkpoints || []).find(
        (cp) => cp.id === checkpointId
      );
      if (!targetCheckpoint) {
        for (const v of rawVariants) {
          const found = (v.checkpoints || []).find((cp) => cp.id === checkpointId);
          if (found) {
            targetCheckpoint = found;
            break;
          }
        }
      }
      if (!targetCheckpoint) return state;

      // Sync outgoing active variant's working edits before switching to the fork
      const variants = syncOutgoingActiveVariant(
        rawVariants,
        activeVar?.id,
        state.files,
        state.dependencies
      );

      const trimmedName =
        newVariantName.trim() || `Fork of ${targetCheckpoint.name}`;
      const forkedFiles = normalizeStudioFiles(targetCheckpoint.files);
      const forkedDeps = [...(targetCheckpoint.dependencies || [])];
      const now = Date.now();
      const newVariant: ComponentVariant = {
        id: `var-${now}-${Math.random().toString(36).substring(2, 7)}`,
        name: trimmedName,
        createdAt: now,
        updatedAt: now,
        files: forkedFiles,
        dependencies: forkedDeps,
        checkpoints: [],
      };

      const updatedVariants = [...variants, newVariant];
      const dirtyMeta = buildDirtyUserComponents(
        state,
        templateId,
        newVariant.files,
        newVariant.dependencies
      );

      return {
        files: { ...newVariant.files },
        dependencies: [...newVariant.dependencies],
        compilerError: null,
        ...dirtyMeta,
        variantsByTemplate: {
          ...(state.variantsByTemplate || {}),
          [templateId]: updatedVariants,
        },
        activeVariantByTemplate: {
          ...(state.activeVariantByTemplate || {}),
          [templateId]: newVariant.id,
        },
        selectedCheckpointId: null,
      };
    });
    flushPendingStorageNow();
  },

  deleteCheckpoint: (checkpointId) => {
    set((state) => {
      const templateId = state.currentTemplateId;
      const variants = state.variantsByTemplate?.[templateId] || [];
      if (variants.length === 0) return state;

      const activeVar = resolveActiveVariant(
        variants,
        state.activeVariantByTemplate?.[templateId]
      );
      const activeOwnsCheckpoint = Boolean(
        activeVar?.checkpoints?.some((cp) => cp.id === checkpointId)
      );

      let deletedAny = false;
      const now = Date.now();
      const updatedVariants = variants.map((v) => {
        const shouldInspect = activeOwnsCheckpoint
          ? v.id === activeVar?.id
          : (v.checkpoints || []).some((cp) => cp.id === checkpointId);
        if (!shouldInspect) return v;

        const beforeLen = (v.checkpoints || []).length;
        const filtered = (v.checkpoints || []).filter(
          (cp) => cp.id !== checkpointId
        );
        if (filtered.length !== beforeLen) {
          deletedAny = true;
          return {
            ...v,
            checkpoints: filtered,
            updatedAt: now,
          };
        }
        return v;
      });

      if (!deletedAny) {
        return {
          selectedCheckpointId:
            state.selectedCheckpointId === checkpointId
              ? null
              : state.selectedCheckpointId,
        };
      }

      const dirtyMeta = buildDirtyUserComponents(state, templateId);

      return {
        ...dirtyMeta,
        variantsByTemplate: {
          ...(state.variantsByTemplate || {}),
          [templateId]: updatedVariants,
        },
        ...(activeVar
          ? {
              activeVariantByTemplate: {
                ...(state.activeVariantByTemplate || {}),
                [templateId]: activeVar.id,
              },
            }
          : {}),
        selectedCheckpointId:
          state.selectedCheckpointId === checkpointId
            ? null
            : state.selectedCheckpointId,
      };
    });
    flushPendingStorageNow();
  },

  setHistorySheetOpen: (open) => set({ isHistorySheetOpen: open }),
  setSelectedCheckpointId: (id) => set({ selectedCheckpointId: id }),
  setCreateVariantDialogOpen: (open) => set({ isCreateVariantDialogOpen: open }),
  setSaveCheckpointDialogOpen: (open) =>
    set({ isSaveCheckpointDialogOpen: open }),
});
