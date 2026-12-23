"use client";

import React, { useState, useEffect, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { useStudioStore } from "@/lib/store/studio-store";
import { playStudioSound } from "@/lib/sound/studio-sounds";
import { DEFAULT_TEMPLATES } from "@/lib/sandbox/default-templates";
import {
  COMPONENT_TYPES,
  ComponentType,
  MAX_TAGS_PER_COMPONENT,
  generateComponentTags,
  inferComponentType,
  normalizeComponentType,
  normalizeTag,
  normalizeTags,
} from "@/lib/registry/taxonomy";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Pencil, Check, X, Tag, Plus, Sparkles, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EditComponentDialogProps {
  componentId?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onUpdated?: (id: string, name: string) => void;
}

function resolveInitialComponentType(
  comp: {
    name?: string;
    description?: string;
    category?: string;
    componentType?: ComponentType;
    tags?: string[];
    files?: { "component.tsx"?: string };
  } | undefined
): ComponentType {
  if (!comp) return "UI";
  if (comp.componentType) {
    return normalizeComponentType(comp.componentType);
  }
  return inferComponentType({
    name: comp.name,
    description: comp.description,
    category: comp.category,
    code: comp.files?.["component.tsx"],
    tags: comp.tags,
  });
}

function resolveInitialTags(
  comp: {
    name?: string;
    description?: string;
    category?: string;
    componentType?: ComponentType;
    tags?: string[];
    dependencies?: string[];
    files?: { "component.tsx"?: string };
  } | undefined,
  resolvedType: ComponentType
): string[] {
  if (!comp) return [];
  if (Array.isArray(comp.tags) && comp.tags.length > 0) {
    return normalizeTags(comp.tags, MAX_TAGS_PER_COMPONENT);
  }
  return generateComponentTags({
    name: comp.name,
    description: comp.description,
    category: comp.category,
    componentType: resolvedType,
    dependencies: comp.dependencies,
    code: comp.files?.["component.tsx"],
  });
}

export function EditComponentDialog({
  componentId: propComponentId,
  open: propOpen,
  onOpenChange: propOnOpenChange,
  onUpdated,
}: EditComponentDialogProps = {}) {
  const {
    isEditComponentDialogOpen,
    editingComponentId,
    setEditComponentDialogOpen,
    updateComponentMetadata,
    userComponents,
    currentTemplateId,
  } = useStudioStore(
    useShallow((state) => ({
      isEditComponentDialogOpen: state.isEditComponentDialogOpen,
      editingComponentId: state.editingComponentId,
      setEditComponentDialogOpen: state.setEditComponentDialogOpen,
      updateComponentMetadata: state.updateComponentMetadata,
      userComponents: state.userComponents,
      currentTemplateId: state.currentTemplateId,
    }))
  );

  const effectiveComponentId =
    propComponentId || editingComponentId || currentTemplateId;
  const isControlled = propOpen !== undefined;
  const isOpen = isControlled ? propOpen : isEditComponentDialogOpen;

  const currentComp =
    userComponents?.[effectiveComponentId] ||
    DEFAULT_TEMPLATES.find((t) => t.id === effectiveComponentId);

  const initialType = resolveInitialComponentType(currentComp);
  const initialTags = resolveInitialTags(currentComp, initialType);

  const [name, setName] = useState(currentComp?.name || "");
  const [description, setDescription] = useState(currentComp?.description || "");
  const [componentType, setComponentType] = useState<ComponentType>(initialType);
  const [tags, setTags] = useState<string[]>(initialTags);
  const [tagInput, setTagInput] = useState("");
  const [error, setError] = useState("");

  const inputRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef(currentComp?.name || "");
  const descriptionRef = useRef(currentComp?.description || "");
  const componentTypeRef = useRef<ComponentType>(initialType);
  const tagsRef = useRef<string[]>(initialTags);
  const tagInputRef = useRef("");
  const currentCompRef = useRef(currentComp);
  currentCompRef.current = currentComp;
  const prevInitRef = useRef<{ isOpen: boolean; componentId: string }>({
    isOpen: false,
    componentId: "",
  });

  useEffect(() => {
    const prev = prevInitRef.current;
    const justOpened = isOpen && !prev.isOpen;
    const changedComponentWhileOpen =
      isOpen && prev.componentId !== effectiveComponentId;

    prevInitRef.current = { isOpen, componentId: effectiveComponentId };

    if ((justOpened || changedComponentWhileOpen) && currentCompRef.current) {
      const comp = currentCompRef.current;
      const nextName = comp.name || "";
      const nextDesc = comp.description || "";
      const nextType = resolveInitialComponentType(comp);
      const nextTags = resolveInitialTags(comp, nextType);

      nameRef.current = nextName;
      descriptionRef.current = nextDesc;
      componentTypeRef.current = nextType;
      tagsRef.current = nextTags;
      tagInputRef.current = "";

      setName(nextName);
      setDescription(nextDesc);
      setComponentType(nextType);
      setTags(nextTags);
      setTagInput("");
      setError("");

      const t = setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
      return () => clearTimeout(t);
    }
  }, [isOpen, effectiveComponentId]);

  const handleClose = () => {
    if (isControlled) {
      propOnOpenChange?.(false);
    } else {
      setEditComponentDialogOpen(false);
    }
  };

  const handleSelectType = (type: ComponentType) => {
    componentTypeRef.current = type;
    setComponentType(type);
  };

  const handleAddTag = (rawTag?: string) => {
    const source = rawTag !== undefined ? rawTag : tagInputRef.current;
    const clean = normalizeTag(source);
    if (!clean) {
      if (rawTag === undefined) {
        tagInputRef.current = "";
        setTagInput("");
      }
      return;
    }

    const current = tagsRef.current;
    if (current.length >= MAX_TAGS_PER_COMPONENT || current.includes(clean)) {
      if (rawTag === undefined) {
        tagInputRef.current = "";
        setTagInput("");
      }
      return;
    }

    const nextTags = normalizeTags([...current, clean], MAX_TAGS_PER_COMPONENT);
    tagsRef.current = nextTags;
    setTags(nextTags);

    if (rawTag === undefined) {
      tagInputRef.current = "";
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const nextTags = tagsRef.current.filter((t) => t !== tagToRemove);
    tagsRef.current = nextTags;
    setTags(nextTags);
  };

  const handleAutoSuggestTags = () => {
    const generated = generateComponentTags({
      name: nameRef.current,
      description: descriptionRef.current,
      category: currentComp?.category,
      componentType: componentTypeRef.current,
      dependencies: currentComp?.dependencies,
      code: currentComp?.files?.["component.tsx"],
    });
    tagsRef.current = generated;
    setTags(generated);
  };

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault?.();
    if (!currentComp) return;
    const trimmedName = (nameRef.current ?? name).trim();
    if (!trimmedName) {
      setError("Component title/name is required.");
      return;
    }

    const trimmedDescription = (descriptionRef.current ?? description).trim();
    const selectedType = componentTypeRef.current ?? componentType;
    const normalizedTags = normalizeTags(
      tagsRef.current ?? tags,
      MAX_TAGS_PER_COMPONENT
    );

    updateComponentMetadata(effectiveComponentId, {
      name: trimmedName,
      description: trimmedDescription,
      category: selectedType,
      componentType: selectedType,
      tags: normalizedTags,
    });

    playStudioSound("update");
    onUpdated?.(effectiveComponentId, trimmedName);
    handleClose();
  };

  const suggestedTags = generateComponentTags({
    name,
    description,
    category: currentComp?.category,
    componentType,
    dependencies: currentComp?.dependencies,
    code: currentComp?.files?.["component.tsx"],
  }).filter((t) => !tags.includes(t));

  return (
    <Dialog open={isOpen} onOpenChange={(val) => !val && handleClose()}>
      <DialogContent className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-2rem)] sm:max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col font-sans p-0 gap-0 rounded-xl border border-border bg-card shadow-lg">
        {/* Clean Header */}
        <DialogHeader className="border-b border-border px-5 py-4 pr-12 shrink-0 bg-card">
          <DialogTitle className="text-base font-semibold font-sans tracking-tight text-foreground text-balance">
            Edit Component Details
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5 font-sans leading-normal text-pretty">
            Update the title, component type, tags, and description for this component.
          </DialogDescription>
        </DialogHeader>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="px-5 py-4 space-y-4">
            {/* Title / Name Field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-component-name-input"
                className="text-xs font-medium text-foreground font-sans flex items-center justify-between"
              >
                <span>
                  Title / Name <span className="text-destructive">*</span>
                </span>
                <span className="text-[11px] text-muted-foreground font-sans tabular-nums">
                  {name.length}/60
                </span>
              </label>
              <Input
                ref={inputRef}
                id="edit-component-name-input"
                value={name}
                maxLength={60}
                placeholder="e.g. Bento Brand Footer"
                onChange={(e) => {
                  const nextName = e.target.value;
                  nameRef.current = nextName;
                  setName(nextName);
                  if (error) setError("");
                }}
                className={cn(
                  "h-9 font-sans text-xs rounded-md bg-background",
                  error && "border-destructive focus-visible:ring-destructive"
                )}
                aria-invalid={Boolean(error)}
                aria-required="true"
              />
              {error && (
                <p className="text-[11px] text-destructive font-sans">{error}</p>
              )}
            </div>

            {/* Component Type Selector */}
            <div className="flex flex-col gap-1.5">
              <label
                id="edit-component-type-label"
                className="text-xs font-medium text-foreground font-sans flex items-center gap-1.5"
              >
                <Layers className="size-3 text-muted-foreground" />
                <span>Component Type</span>
              </label>

              <div
                role="group"
                aria-labelledby="edit-component-type-label"
                className="grid grid-cols-3 sm:grid-cols-6 gap-px bg-border border border-border rounded-md overflow-hidden"
              >
                {COMPONENT_TYPES.map((type) => {
                  const isSelected = componentType === type;
                  return (
                    <Button
                      key={type}
                      type="button"
                      variant={isSelected ? "default" : "ghost"}
                      size="sm"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectType(type)}
                      className={cn(
                        "rounded-none h-8 px-2 text-xs font-sans transition-colors duration-150",
                        isSelected
                          ? "bg-primary text-primary-foreground font-medium"
                          : "bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      )}
                    >
                      {type}
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Tags (max 5) Editor */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="edit-component-tag-input"
                  className="text-xs font-medium text-foreground font-sans flex items-center gap-1.5"
                >
                  <Tag className="size-3 text-muted-foreground" />
                  <span>{`Tags (max ${MAX_TAGS_PER_COMPONENT})`}</span>
                  <span className="text-[11px] text-muted-foreground font-sans tabular-nums">
                    {`${tags.length}/${MAX_TAGS_PER_COMPONENT}`}
                  </span>
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleAutoSuggestTags}
                  className="h-6 px-2 text-[11px] font-sans text-muted-foreground hover:text-foreground gap-1"
                >
                  <Sparkles className="size-3" />
                  <span>Auto-suggest 5 tags</span>
                </Button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="pl-2 pr-1 py-0.5 gap-1 font-sans text-xs rounded-md"
                    >
                      <span className="font-mono text-[11px]">{`#${tag}`}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove tag ${tag}`}
                        onClick={() => handleRemoveTag(tag)}
                        className="size-4 p-0 rounded-sm text-muted-foreground hover:text-foreground hover:bg-background/60"
                      >
                        <X className="size-2.5" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <Input
                  id="edit-component-tag-input"
                  value={tagInput}
                  disabled={tags.length >= MAX_TAGS_PER_COMPONENT}
                  onChange={(e) => {
                    tagInputRef.current = e.target.value;
                    setTagInput(e.target.value);
                  }}
                  onKeyDown={handleTagInputKeyDown}
                  placeholder={
                    tags.length >= MAX_TAGS_PER_COMPONENT
                      ? "Maximum 5 tags selected"
                      : "Add custom tag (press Enter)"
                  }
                  className="h-8 font-sans text-xs rounded-md bg-background flex-1"
                  maxLength={32}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={tags.length >= MAX_TAGS_PER_COMPONENT}
                  onClick={() => handleAddTag()}
                  className="h-8 px-2.5 font-sans text-xs gap-1 shrink-0"
                >
                  <Plus className="size-3" />
                  <span>Add Tag</span>
                </Button>
              </div>

              {suggestedTags.length > 0 && tags.length < MAX_TAGS_PER_COMPONENT && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] text-muted-foreground font-sans mr-0.5">
                    Suggested:
                  </span>
                  {suggestedTags.map((suggested) => (
                    <Button
                      key={suggested}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleAddTag(suggested)}
                      className="h-6 px-2 text-[11px] font-sans rounded-md gap-1 text-muted-foreground hover:text-foreground"
                    >
                      <Plus className="size-2.5" />
                      <span>{suggested}</span>
                    </Button>
                  ))}
                </div>
              )}
            </div>

            {/* Description Field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-component-description-input"
                className="text-xs font-medium text-foreground font-sans flex items-center justify-between"
              >
                <span>Description</span>
                <span className="text-[11px] text-muted-foreground font-sans tabular-nums">
                  {description.length}/240
                </span>
              </label>
              <Textarea
                id="edit-component-description-input"
                value={description}
                maxLength={240}
                rows={3}
                placeholder="A high-performance modern card with interactive dynamic lighting..."
                onChange={(e) => {
                  const nextDesc = e.target.value;
                  descriptionRef.current = nextDesc;
                  setDescription(nextDesc);
                }}
                className="font-sans text-xs rounded-md resize-none bg-background"
              />
              <p className="text-[11px] text-muted-foreground font-sans">
                Shown in the component templates menu and library cards.
              </p>
            </div>
          </div>

          {/* Footer Actions */}
          <DialogFooter className="border-t border-border px-5 py-3 bg-muted/20 flex flex-row items-center justify-end gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              className="h-8 font-sans text-xs rounded-md"
            >
              <X className="size-3 mr-1" />
              <span>Cancel</span>
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              disabled={!currentComp}
              onClick={handleSubmit}
              className="h-8 font-sans text-xs rounded-md gap-1.5"
            >
              <Check className="size-3.5" />
              <span>Save Changes</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
