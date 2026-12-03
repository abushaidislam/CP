"use client";

import React, { useState, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { useStudioStore } from "@/lib/store/studio-store";
import { playStudioSound } from "@/lib/sound/studio-sounds";
import {
  COMPONENT_TYPES,
  ComponentType,
  MAX_TAGS_PER_COMPONENT,
  generateComponentTags,
  inferComponentType,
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
import {
  Sparkles,
  Layers,
  Check,
  FileCode,
  Loader2,
  Tag,
  Plus,
  X,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface CreateComponentDialogProps {
  onCreated?: (id: string) => void;
}

export interface StarterTemplateCard {
  id?: string;
  name: string;
  category: string;
  description: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const STARTER_TEMPLATES: StarterTemplateCard[] = [
  {
    id: undefined,
    name: "Blank Clean Slate",
    category: "UI",
    description: "Minimal clean boilerplate with empty harness and zero styling.",
    badge: "Clean",
    icon: FileCode,
  },
];

export function CreateComponentDialog({ onCreated }: CreateComponentDialogProps) {
  const {
    isCreateComponentDialogOpen,
    setCreateComponentDialogOpen,
    createComponent,
  } = useStudioStore(
    useShallow((state) => ({
      isCreateComponentDialogOpen: state.isCreateComponentDialogOpen,
      setCreateComponentDialogOpen: state.setCreateComponentDialogOpen,
      createComponent: state.createComponent,
    }))
  );

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [componentType, setComponentType] = useState<ComponentType>("UI");
  const [hasManualType, setHasManualType] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [hasManualTags, setHasManualTags] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | undefined>(undefined);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameRef = useRef("");
  const descriptionRef = useRef("");
  const componentTypeRef = useRef<ComponentType>("UI");
  const hasManualTypeRef = useRef(false);
  const tagsRef = useRef<string[]>([]);
  const hasManualTagsRef = useRef(false);
  const tagInputRef = useRef("");
  const templateIdRef = useRef<string | undefined>(undefined);

  const syncAutoTaxonomy = (
    nextName: string,
    nextDescription: string,
    explicitType?: ComponentType
  ) => {
    const nextType =
      explicitType ??
      (hasManualTypeRef.current
        ? componentTypeRef.current
        : inferComponentType({ name: nextName, description: nextDescription }));

    if (!hasManualTypeRef.current && explicitType === undefined) {
      componentTypeRef.current = nextType;
      setComponentType(nextType);
    }

    if (!hasManualTagsRef.current) {
      const hasInput = Boolean(nextName.trim() || nextDescription.trim());
      if (hasInput || explicitType !== undefined) {
        const nextTags = generateComponentTags({
          name: nextName,
          description: nextDescription,
          componentType: nextType,
        });
        tagsRef.current = nextTags;
        setTags(nextTags);
      } else {
        tagsRef.current = [];
        setTags([]);
      }
    }
  };

  const handleOpenChange = (open: boolean) => {
    setCreateComponentDialogOpen(open);
    if (!open) {
      nameRef.current = "";
      descriptionRef.current = "";
      componentTypeRef.current = "UI";
      hasManualTypeRef.current = false;
      tagsRef.current = [];
      hasManualTagsRef.current = false;
      tagInputRef.current = "";
      templateIdRef.current = undefined;

      setName("");
      setDescription("");
      setComponentType("UI");
      setHasManualType(false);
      setTags([]);
      setHasManualTags(false);
      setTagInput("");
      setSelectedTemplateId(undefined);
      setError("");
    }
  };

  const handleSelectType = (type: ComponentType) => {
    hasManualTypeRef.current = true;
    componentTypeRef.current = type;
    setHasManualType(true);
    setComponentType(type);
    syncAutoTaxonomy(nameRef.current, descriptionRef.current, type);
  };

  const handleResetAutoType = () => {
    hasManualTypeRef.current = false;
    setHasManualType(false);
    const inferred = inferComponentType({
      name: nameRef.current,
      description: descriptionRef.current,
    });
    componentTypeRef.current = inferred;
    setComponentType(inferred);
    syncAutoTaxonomy(nameRef.current, descriptionRef.current, inferred);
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
    hasManualTagsRef.current = true;
    tagsRef.current = nextTags;
    setHasManualTags(true);
    setTags(nextTags);

    if (rawTag === undefined) {
      tagInputRef.current = "";
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const nextTags = tagsRef.current.filter((t) => t !== tagToRemove);
    hasManualTagsRef.current = true;
    tagsRef.current = nextTags;
    setHasManualTags(true);
    setTags(nextTags);
  };

  const handleResetAutoTags = () => {
    hasManualTagsRef.current = false;
    setHasManualTags(false);
    const generated = generateComponentTags({
      name: nameRef.current,
      description: descriptionRef.current,
      componentType: componentTypeRef.current,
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

  const handleSelectTemplate = (template: StarterTemplateCard) => {
    templateIdRef.current = template.id;
    setSelectedTemplateId(template.id);
    if (error) setError("");
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault?.();
    const effectiveName = (nameRef.current || name).trim();
    if (!effectiveName) {
      setError("Please enter a component name.");
      return;
    }

    const effectiveDescription = (descriptionRef.current || description).trim() || undefined;
    const effectiveType = componentTypeRef.current || componentType;
    const effectiveTags =
      tagsRef.current.length > 0
        ? normalizeTags(tagsRef.current, MAX_TAGS_PER_COMPONENT)
        : generateComponentTags({
            name: effectiveName,
            description: effectiveDescription,
            componentType: effectiveType,
          });
    const effectiveTemplateId =
      templateIdRef.current !== undefined ? templateIdRef.current : selectedTemplateId;

    setIsSubmitting(true);
    try {
      const newId = createComponent({
        name: effectiveName,
        description: effectiveDescription,
        category: effectiveType,
        componentType: effectiveType,
        tags: effectiveTags,
        starterTemplateId: effectiveTemplateId || undefined,
      });

      if (newId) {
        playStudioSound("create");
      }

      if (onCreated && newId) {
        onCreated(newId);
      }

      handleOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const suggestedTags = generateComponentTags({
    name,
    description,
    componentType,
  }).filter((t) => !tags.includes(t));

  return (
    <Dialog open={isCreateComponentDialogOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 sm:max-w-xl w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col font-sans p-0 gap-0 rounded-lg border border-border bg-card">
        {/* Architectural Header Bar */}
        <DialogHeader className="studio-toolbar-surface border-b border-border px-6 py-4 pr-12 shrink-0">
          <div className="flex items-center gap-2">
            <Badge variant="eyebrow" className="rounded-sm font-mono">
              NEW COMPONENT
            </Badge>
          </div>
          <div className="flex items-start gap-3 mt-1.5">
            <div className="flex size-9 items-center justify-center rounded-md border border-border bg-background text-foreground shrink-0 mt-0.5">
              <Layers className="size-4" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-semibold font-sans tracking-tight text-foreground">
                Create New Component
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5 font-sans leading-normal">
                Start fresh with a blank canvas or clone from a curated starter template.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="px-6 py-5 space-y-4">
            {/* Component Name Field */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="component-name-input"
                className="text-xs font-medium text-foreground font-sans flex items-center justify-between"
              >
                <span>
                  Component Name <span className="text-destructive">*</span>
                </span>
                <span className="text-[11px] text-muted-foreground font-sans tabular-nums">
                  {name.length}/60
                </span>
              </label>
              <Input
                id="component-name-input"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "component-name-error" : undefined}
                aria-required="true"
                value={name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  nameRef.current = nextName;
                  setName(nextName);
                  if (error) setError("");
                  syncAutoTaxonomy(nextName, descriptionRef.current);
                }}
                placeholder="e.g. Animated Pricing Card"
                className="text-xs font-sans h-9 rounded-md bg-background border-border"
                autoFocus
                maxLength={60}
              />
              {error && (
                <span
                  id="component-name-error"
                  role="alert"
                  className="text-[11px] text-destructive font-sans animate-in fade-in-0 slide-in-from-top-1 duration-150"
                >
                  {error}
                </span>
              )}
            </div>

            {/* Component Type Segmented Selector */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  id="component-type-label"
                  className="text-xs font-medium text-foreground font-sans"
                >
                  Component Type
                </label>
                <div className="flex items-center gap-1.5">
                  {!hasManualType ? (
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-sans px-1.5 py-0 rounded-sm"
                    >
                      Auto-inferred
                    </Badge>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleResetAutoType}
                      className="h-5 px-1.5 text-[11px] font-sans text-muted-foreground hover:text-foreground gap-1"
                    >
                      <RotateCcw className="size-2.5" />
                      <span>Auto-detect</span>
                    </Button>
                  )}
                </div>
              </div>
              <div
                role="group"
                aria-labelledby="component-type-label"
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
                        "rounded-none font-sans text-xs h-8 px-2 transition-colors duration-150",
                        isSelected
                          ? "bg-primary text-primary-foreground font-medium"
                          : "bg-background text-muted-foreground hover:text-foreground hover:bg-muted/60"
                      )}
                    >
                      {type}
                    </Button>
                  );
                })}
              </div>
            </div>

            {/* Description Field (Optional) */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="component-description-input"
                className="text-xs font-medium text-foreground font-sans flex items-center justify-between"
              >
                <span>Description (Optional)</span>
                <span className="text-[11px] text-muted-foreground font-sans tabular-nums">
                  {description.length}/200
                </span>
              </label>
              <Textarea
                id="component-description-input"
                value={description}
                onChange={(e) => {
                  const nextDesc = e.target.value;
                  descriptionRef.current = nextDesc;
                  setDescription(nextDesc);
                  syncAutoTaxonomy(nameRef.current, nextDesc);
                }}
                placeholder="e.g. Interactive glassmorphic card with dynamic lighting and tilt physics"
                className="text-xs font-sans min-h-[56px] rounded-md resize-none bg-background border-border"
                rows={2}
                maxLength={200}
              />
            </div>

            {/* Tags (max 5) Section */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="component-tag-input"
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
                  onClick={handleResetAutoTags}
                  className="h-6 px-2 text-[11px] font-sans text-muted-foreground hover:text-foreground gap-1"
                >
                  <RotateCcw className="size-3" />
                  <span>Reset / Auto-generate 5 tags</span>
                </Button>
              </div>

              {/* Selected Tags Chips */}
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

              {/* Custom Tag Input + Add Button */}
              <div className="flex items-center gap-2">
                <Input
                  id="component-tag-input"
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
                  className="text-xs font-sans h-8 rounded-md bg-background border-border flex-1"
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

              {/* Clickable Suggested Tag Chips */}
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

            {/* Starter Template Selection - Connected Hairline Grid with Proper Text Wrapping */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label id="starter-template-label" className="text-xs font-medium text-foreground font-sans">
                  Starter Template
                </label>
                <span className="text-[11px] text-muted-foreground font-sans">
                  Select baseline code & dependencies
                </span>
              </div>

              <div
                role="group"
                aria-labelledby="starter-template-label"
                className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-border border border-border rounded-md overflow-hidden"
              >
                {STARTER_TEMPLATES.map((tmpl, index) => {
                  const isSelected = selectedTemplateId === tmpl.id;
                  const Icon = tmpl.icon;
                  const isFullSpan = index === 0;

                  return (
                    <Button
                      key={tmpl.id ?? "blank-slate"}
                      type="button"
                      variant="ghost"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectTemplate(tmpl)}
                      className={cn(
                        "h-auto w-full whitespace-normal overflow-hidden flex flex-col items-start justify-start p-3.5 text-left rounded-none transition-colors duration-150 relative",
                        isFullSpan && "sm:col-span-2",
                        isSelected
                          ? "bg-muted/80 text-foreground ring-1 ring-inset ring-primary"
                          : "bg-background hover:bg-muted/40 text-foreground"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 w-full mb-1.5">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div
                            className={cn(
                              "flex size-6 shrink-0 items-center justify-center rounded-sm border",
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-muted/40 text-muted-foreground"
                            )}
                          >
                            <Icon className="size-3.5" />
                          </div>
                          <span className="text-xs font-medium font-sans truncate text-foreground">
                            {tmpl.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge
                            variant={isSelected ? "default" : "secondary"}
                            className="rounded-sm text-[10px] px-1.5 py-0 font-sans leading-tight"
                          >
                            {tmpl.badge}
                          </Badge>
                          {isSelected && (
                            <div className="flex size-4 items-center justify-center rounded-sm bg-primary text-primary-foreground">
                              <Check className="size-2.5" />
                            </div>
                          )}
                        </div>
                      </div>
                      <p className="w-full text-[11px] text-muted-foreground font-sans whitespace-normal break-words line-clamp-2 leading-relaxed">
                        {tmpl.description}
                      </p>
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sticky Architectural Dialog Footer */}
          <DialogFooter className="studio-toolbar-surface sticky bottom-0 z-10 flex items-center justify-end gap-2 px-6 py-3.5 border-t border-border bg-card">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenChange(false)}
              className="rounded-md font-sans text-xs h-8 px-3.5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="rounded-md font-sans text-xs h-8 px-4 gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  <span>Create Component</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
