"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Code2,
  Film,
  Image as ImageIcon,
  List,
  ListChecks,
  ListOrdered,
  ListTree,
  Minus,
  MoreHorizontal,
  Plus,
  Search,
  StickyNote,
  Table,
  TextQuote,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type FontScope = "all" | "headings" | "body";
export type MediaType = "image" | "video";
export type ListType = "bulleted" | "numbered" | "checklist" | "toggle";
export type InsertBlockType =
  | "quote"
  | "code-block"
  | "divider"
  | "table-of-contents"
  | "dropdown"
  | "date"
  | "footnote";

export interface FontOption {
  id: string;
  label: string;
  fontFamily: string;
  group: "generic" | "family";
}

export interface FontSelectionChange {
  scope: FontScope;
  font: string;
  headingFont: string;
  bodyFont: string;
}

export interface FloatingEditorToolbarProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** Word count displayed in the More popover */
  wordCount?: number;
  /** Character count displayed in the More popover */
  characterCount?: number;
  /** Controlled heading font label */
  headingFont?: string;
  /** Controlled body font label */
  bodyFont?: string;
  /** Default heading font label when uncontrolled */
  defaultHeadingFont?: string;
  /** Default body font label when uncontrolled */
  defaultBodyFont?: string;
  /** Available font options inside the Font styles submenu */
  fonts?: FontOption[];
  /** Callback fired whenever a font is selected */
  onFontChange?: (change: FontSelectionChange) => void;
  /** Controlled active list type */
  activeListType?: ListType | null;
  /** Default active list type when uncontrolled */
  defaultListType?: ListType | null;
  /** Callback fired when a list format is chosen */
  onListSelect?: (listType: ListType) => void;
  /** Callback fired when a block item is chosen from the Insert menu */
  onInsertBlock?: (blockType: InsertBlockType) => void;
  /** Callback fired when Image or Video is chosen from the Media menu */
  onInsertMedia?: (mediaType: MediaType) => void;
  /** Callback fired when the Table button is clicked */
  onInsertTable?: () => void;
  /** Label for the right-hand AI assistant action button */
  assistantLabel?: string;
  /** Toggle visibility of the right-hand AI assistant button */
  showAssistantButton?: boolean;
  /** Callback fired when the AI assistant button is clicked */
  onAskAssistant?: () => void;
}

export const DEFAULT_FONT_OPTIONS: FontOption[] = [
  {
    id: "sans",
    label: "Sans",
    fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
    group: "generic",
  },
  {
    id: "serif",
    label: "Serif",
    fontFamily: "ui-serif, Georgia, Cambria, serif",
    group: "generic",
  },
  {
    id: "mono",
    label: "Mono",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    group: "generic",
  },
  {
    id: "arial",
    label: "Arial",
    fontFamily: "Arial, Helvetica, sans-serif",
    group: "family",
  },
  {
    id: "courier-new",
    label: "Courier New",
    fontFamily: "'Courier New', Courier, monospace",
    group: "family",
  },
  {
    id: "georgia",
    label: "Georgia",
    fontFamily: "Georgia, serif",
    group: "family",
  },
  {
    id: "helvetica",
    label: "Helvetica",
    fontFamily: "Helvetica, Arial, sans-serif",
    group: "family",
  },
  {
    id: "times-new-roman",
    label: "Times New Roman",
    fontFamily: "'Times New Roman', Times, serif",
    group: "family",
  },
  {
    id: "verdana",
    label: "Verdana",
    fontFamily: "Verdana, Geneva, sans-serif",
    group: "family",
  },
];

type ActiveMenu = "media" | "list" | "insert" | "more" | null;
type TooltipTarget = "table" | "media" | "list" | "insert" | "more" | null;

const POPOVER_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const LIST_ITEMS: {
  id: ListType;
  label: string;
  shortcut?: string;
}[] = [
  { id: "bulleted", label: "Bulleted list", shortcut: "Ctrl+Shift+8" },
  { id: "numbered", label: "Numbered list", shortcut: "Ctrl+Shift+7" },
  { id: "checklist", label: "Checklist", shortcut: "Ctrl+Shift+9" },
  { id: "toggle", label: "Toggle list" },
];

const INSERT_PRIMARY_ITEMS: {
  id: InsertBlockType;
  label: string;
}[] = [
  { id: "quote", label: "Quote" },
  { id: "code-block", label: "Code block" },
  { id: "divider", label: "Divider" },
  { id: "table-of-contents", label: "Table of contents" },
];

const INSERT_SECONDARY_ITEMS: {
  id: InsertBlockType;
  label: string;
}[] = [
  { id: "dropdown", label: "Dropdown" },
  { id: "date", label: "Date" },
  { id: "footnote", label: "Footnote" },
];

function MediaStackIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-[17px] w-[17px]", className)}
      aria-hidden="true"
    >
      <rect x="2.5" y="3.5" width="10.5" height="9.5" rx="2" />
      <circle cx="6" cy="7" r="1" fill="currentColor" stroke="none" />
      <path d="M3.5 11.5 6.8 8.7 9.4 11l1.4-1.2 1.7 1.7" />
      <path d="M13 7.2h2.7a1.8 1.8 0 0 1 1.8 1.8v5.7a1.8 1.8 0 0 1-1.8 1.8H9a1.8 1.8 0 0 1-1.8-1.8V13" />
    </svg>
  );
}

function ToggleListIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-4 w-4", className)}
      aria-hidden="true"
    >
      <path d="m4.5 6 2.5 2-2.5 2" />
      <path d="m4.5 12 2.5 2-2.5 2" />
      <path d="M10 8h6.5" />
      <path d="M10 14h6.5" />
    </svg>
  );
}

function DropdownBlockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-4 w-4", className)}
      aria-hidden="true"
    >
      <rect x="3" y="4.5" width="14" height="11" rx="2.5" />
      <path d="m7.5 9 2.5 2.5L12.5 9" />
    </svg>
  );
}

function FontStyleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-4 w-4", className)}
      aria-hidden="true"
    >
      <path d="M3 5.5h8.5" />
      <path d="M7.25 5.5v9.5" />
      <path d="M11.5 9.5h5.5" />
      <path d="M14.25 9.5V15" />
    </svg>
  );
}

function AssistantBubbleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-4 w-4", className)}
      aria-hidden="true"
    >
      <path d="M9.75 3.5a6.25 6.25 0 0 0-5.42 9.35L3.5 16.25l3.55-.78A6.25 6.25 0 1 0 9.75 3.5Z" />
      <path d="M13.5 13.75 16.5 16.75" />
    </svg>
  );
}

export const FloatingEditorToolbar = forwardRef<
  HTMLDivElement,
  FloatingEditorToolbarProps
>(function FloatingEditorToolbar(
  {
    wordCount = 1546,
    characterCount = 10277,
    headingFont: controlledHeadingFont,
    bodyFont: controlledBodyFont,
    defaultHeadingFont = "Serif",
    defaultBodyFont = "Sans",
    fonts = DEFAULT_FONT_OPTIONS,
    onFontChange,
    activeListType: controlledListType,
    defaultListType = null,
    onListSelect,
    onInsertBlock,
    onInsertMedia,
    onInsertTable,
    assistantLabel = "Ask AI",
    showAssistantButton = true,
    onAskAssistant,
    className,
    ...rest
  },
  ref
) {
  const uid = useId().replace(/:/g, "");
  const prefersReducedMotion = useReducedMotion();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const toolbarButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const tooltipTimerRef = useRef<number | null>(null);

  const [openMenu, setOpenMenu] = useState<ActiveMenu>(null);
  const [fontSubmenuOpen, setFontSubmenuOpen] = useState(false);
  const [fontScope, setFontScope] = useState<FontScope>("all");
  const [fontQuery, setFontQuery] = useState("");
  const [visibleTooltip, setVisibleTooltip] = useState<TooltipTarget>(null);

  const [internalHeadingFont, setInternalHeadingFont] =
    useState(defaultHeadingFont);
  const [internalBodyFont, setInternalBodyFont] = useState(defaultBodyFont);
  const [internalListType, setInternalListType] = useState<ListType | null>(
    defaultListType
  );

  const headingFont = controlledHeadingFont ?? internalHeadingFont;
  const bodyFont = controlledBodyFont ?? internalBodyFont;
  const activeListType =
    controlledListType !== undefined ? controlledListType : internalListType;

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );

  const clearHoverTimer = useCallback(() => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const clearTooltipTimer = useCallback(() => {
    if (tooltipTimerRef.current !== null) {
      window.clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = null;
    }
  }, []);

  const closeAllMenus = useCallback(() => {
    clearHoverTimer();
    setOpenMenu(null);
    setFontSubmenuOpen(false);
    setFontQuery("");
  }, [clearHoverTimer]);

  const toggleMenu = useCallback(
    (menu: Exclude<ActiveMenu, null>) => {
      clearTooltipTimer();
      setVisibleTooltip(null);
      setOpenMenu((prev) => {
        const next = prev === menu ? null : menu;
        if (next !== "more") {
          setFontSubmenuOpen(false);
          setFontQuery("");
        }
        return next;
      });
    },
    [clearTooltipTimer]
  );

  const scheduleTooltip = useCallback(
    (target: Exclude<TooltipTarget, null>) => {
      clearTooltipTimer();
      if (openMenu !== null) return;
      tooltipTimerRef.current = window.setTimeout(() => {
        setVisibleTooltip(target);
      }, 220);
    },
    [clearTooltipTimer, openMenu]
  );

  const hideTooltip = useCallback(() => {
    clearTooltipTimer();
    setVisibleTooltip(null);
  }, [clearTooltipTimer]);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        closeAllMenus();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [openMenu, closeAllMenus]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (fontSubmenuOpen) {
          event.preventDefault();
          setFontSubmenuOpen(false);
          return;
        }
        if (openMenu) {
          event.preventDefault();
          closeAllMenus();
          return;
        }
      }

      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (isTyping) return;

      if ((event.ctrlKey || event.metaKey) && event.shiftKey) {
        if (event.key === "8" || event.key === "*") {
          event.preventDefault();
          if (controlledListType === undefined) setInternalListType("bulleted");
          onListSelect?.("bulleted");
        } else if (event.key === "7" || event.key === "&") {
          event.preventDefault();
          if (controlledListType === undefined) setInternalListType("numbered");
          onListSelect?.("numbered");
        } else if (event.key === "9" || event.key === "(") {
          event.preventDefault();
          if (controlledListType === undefined)
            setInternalListType("checklist");
          onListSelect?.("checklist");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    openMenu,
    fontSubmenuOpen,
    closeAllMenus,
    controlledListType,
    onListSelect,
  ]);

  useEffect(() => {
    return () => {
      clearHoverTimer();
      clearTooltipTimer();
    };
  }, [clearHoverTimer, clearTooltipTimer]);

  const handleToolbarKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const buttons = toolbarButtonRefs.current.filter(
        (btn): btn is HTMLButtonElement => btn !== null
      );
      const currentIdx = buttons.indexOf(
        document.activeElement as HTMLButtonElement
      );
      if (currentIdx === -1) return;
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      const nextIdx = (currentIdx + delta + buttons.length) % buttons.length;
      buttons[nextIdx]?.focus();
    },
    []
  );

  const handleSelectFont = useCallback(
    (fontLabel: string) => {
      let nextHeading = headingFont;
      let nextBody = bodyFont;

      if (fontScope === "all") {
        nextHeading = fontLabel;
        nextBody = fontLabel;
      } else if (fontScope === "headings") {
        nextHeading = fontLabel;
      } else {
        nextBody = fontLabel;
      }

      if (controlledHeadingFont === undefined) {
        setInternalHeadingFont(nextHeading);
      }
      if (controlledBodyFont === undefined) {
        setInternalBodyFont(nextBody);
      }

      onFontChange?.({
        scope: fontScope,
        font: fontLabel,
        headingFont: nextHeading,
        bodyFont: nextBody,
      });
    },
    [
      headingFont,
      bodyFont,
      fontScope,
      controlledHeadingFont,
      controlledBodyFont,
      onFontChange,
    ]
  );

  const handleSelectList = useCallback(
    (listType: ListType) => {
      if (controlledListType === undefined) {
        setInternalListType(listType);
      }
      onListSelect?.(listType);
      closeAllMenus();
    },
    [controlledListType, onListSelect, closeAllMenus]
  );

  const handleSelectBlock = useCallback(
    (blockType: InsertBlockType) => {
      onInsertBlock?.(blockType);
      closeAllMenus();
    },
    [onInsertBlock, closeAllMenus]
  );

  const handleSelectMedia = useCallback(
    (mediaType: MediaType) => {
      onInsertMedia?.(mediaType);
      closeAllMenus();
    },
    [onInsertMedia, closeAllMenus]
  );

  const filteredFonts = useMemo(() => {
    const q = fontQuery.trim().toLowerCase();
    if (!q) return fonts;
    return fonts.filter((f) => f.label.toLowerCase().includes(q));
  }, [fonts, fontQuery]);

  const genericFonts = useMemo(
    () => filteredFonts.filter((f) => f.group === "generic"),
    [filteredFonts]
  );
  const familyFonts = useMemo(
    () => filteredFonts.filter((f) => f.group === "family"),
    [filteredFonts]
  );

  const fontSummary = useMemo(() => {
    if (headingFont === bodyFont) return headingFont;
    return `${headingFont}, ${bodyFont}`;
  }, [headingFont, bodyFont]);

  const getFontBadge = useCallback(
    (label: string): string | null => {
      const isHeading = headingFont === label;
      const isBody = bodyFont === label;
      if (fontScope === "headings") return isHeading ? "Headings" : null;
      if (fontScope === "body") return isBody ? "Body" : null;
      if (isHeading && isBody) return "All";
      if (isHeading) return "Headings";
      if (isBody) return "Body";
      return null;
    },
    [headingFont, bodyFont, fontScope]
  );

  const popoverMotionProps = useMemo(
    () => ({
      initial: prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, y: 5, scale: 0.98 },
      animate: prefersReducedMotion
        ? { opacity: 1 }
        : { opacity: 1, y: 0, scale: 1 },
      exit: prefersReducedMotion
        ? { opacity: 0, transition: { duration: 0.08 } }
        : {
            opacity: 0,
            y: 3,
            scale: 0.985,
            transition: { duration: 0.1, ease: POPOVER_EASE },
          },
      transition: {
        duration: prefersReducedMotion ? 0.08 : 0.14,
        ease: POPOVER_EASE,
      },
    }),
    [prefersReducedMotion]
  );

  const renderListIcon = (type: ListType) => {
    switch (type) {
      case "bulleted":
        return <List className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case "numbered":
        return <ListOrdered className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case "checklist":
        return <ListChecks className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case "toggle":
        return <ToggleListIcon className="shrink-0" />;
    }
  };

  const renderInsertIcon = (type: InsertBlockType) => {
    switch (type) {
      case "quote":
        return <TextQuote className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case "code-block":
        return <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case "divider":
        return <Minus className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case "table-of-contents":
        return <ListTree className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case "dropdown":
        return <DropdownBlockIcon className="shrink-0" />;
      case "date":
        return <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />;
      case "footnote":
        return <StickyNote className="h-4 w-4 shrink-0" aria-hidden="true" />;
    }
  };

  const popoverSurfaceClass =
    "rounded-[14px] border border-border bg-popover text-popover-foreground shadow-xl dark:border-[#3c3c3c] dark:bg-[#2f2f2f] dark:text-[#f2f2f2]";

  const menuRowClass =
    "flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13.5px] font-medium text-popover-foreground hover:bg-accent focus-visible:bg-accent focus-visible:outline-none dark:text-[#f2f2f2] dark:hover:bg-[#3e3e3e] dark:focus-visible:bg-[#3e3e3e]";

  const tooltipSurfaceClass =
    "pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-border bg-popover px-2.5 py-1 text-xs font-medium text-popover-foreground shadow-md dark:border-[#3c3c3c] dark:bg-[#2f2f2f] dark:text-[#f2f2f2]";

  return (
    <div
      ref={setMergedRef}
      className={cn(
        "relative inline-flex select-none flex-col items-center",
        className
      )}
      {...rest}
    >
      {/* Main floating toolbar dock */}
      <div
        role="toolbar"
        aria-label="Document formatting and insert toolbar"
        onKeyDown={handleToolbarKeyDown}
        className="relative flex h-[46px] items-center gap-1 rounded-[14px] border border-border bg-card px-1.5 text-card-foreground shadow-lg dark:border-[#242424] dark:bg-[#111111] dark:text-[#f2f2f2]"
      >
        {/* 1. Table button */}
        <div className="relative flex items-center">
          <AnimatePresence>
            {visibleTooltip === "table" && openMenu === null && (
              <motion.div
                key="tip-table"
                role="tooltip"
                {...popoverMotionProps}
                className={tooltipSurfaceClass}
              >
                Table
              </motion.div>
            )}
          </AnimatePresence>
          <button
            ref={(el) => {
              toolbarButtonRefs.current[0] = el;
            }}
            type="button"
            aria-label="Insert table"
            onMouseEnter={() => scheduleTooltip("table")}
            onMouseLeave={hideTooltip}
            onClick={() => {
              closeAllMenus();
              onInsertTable?.();
            }}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-[#ececec] dark:hover:bg-[#262626]"
          >
            <Table className="h-[17px] w-[17px]" aria-hidden="true" />
          </button>
        </div>

        {/* 2. Media dropdown */}
        <div className="relative flex items-center">
          <AnimatePresence>
            {visibleTooltip === "media" && openMenu === null && (
              <motion.div
                key="tip-media"
                role="tooltip"
                {...popoverMotionProps}
                className={tooltipSurfaceClass}
              >
                Media
              </motion.div>
            )}

            {openMenu === "media" && (
              <motion.div
                key="menu-media"
                id={`${uid}-media-menu`}
                role="menu"
                aria-label="Insert media"
                {...popoverMotionProps}
                style={{ transformOrigin: "bottom left" }}
                className={cn(
                  "absolute bottom-full left-0 z-30 mb-2.5 min-w-[144px] p-1.5",
                  popoverSurfaceClass
                )}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelectMedia("image")}
                  className={menuRowClass}
                >
                  <ImageIcon
                    className="h-4 w-4 shrink-0 text-muted-foreground dark:text-[#d4d4d4]"
                    aria-hidden="true"
                  />
                  <span>Image...</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelectMedia("video")}
                  className={menuRowClass}
                >
                  <Film
                    className="h-4 w-4 shrink-0 text-muted-foreground dark:text-[#d4d4d4]"
                    aria-hidden="true"
                  />
                  <span>Video...</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            ref={(el) => {
              toolbarButtonRefs.current[1] = el;
            }}
            type="button"
            aria-label="Insert media"
            aria-haspopup="menu"
            aria-expanded={openMenu === "media"}
            aria-controls={openMenu === "media" ? `${uid}-media-menu` : undefined}
            onMouseEnter={() => scheduleTooltip("media")}
            onMouseLeave={hideTooltip}
            onClick={() => toggleMenu("media")}
            className={cn(
              "flex h-[34px] items-center gap-0.5 rounded-[9px] px-2 text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-[#ececec] dark:hover:bg-[#262626]",
              openMenu === "media" && "bg-accent dark:bg-[#2a2a2a]"
            )}
          >
            <MediaStackIcon />
            <ChevronDown
              className="h-3 w-3 text-muted-foreground dark:text-[#9a9a9a]"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* 3. Lists dropdown */}
        <div className="relative flex items-center">
          <AnimatePresence>
            {visibleTooltip === "list" && openMenu === null && (
              <motion.div
                key="tip-list"
                role="tooltip"
                {...popoverMotionProps}
                className={tooltipSurfaceClass}
              >
                Lists
              </motion.div>
            )}

            {openMenu === "list" && (
              <motion.div
                key="menu-list"
                id={`${uid}-list-menu`}
                role="menu"
                aria-label="List options"
                {...popoverMotionProps}
                style={{ transformOrigin: "bottom left" }}
                className={cn(
                  "absolute bottom-full left-0 z-30 mb-2.5 w-[268px] p-1.5",
                  popoverSurfaceClass
                )}
              >
                {LIST_ITEMS.map((item) => {
                  const isActive = activeListType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      onClick={() => handleSelectList(item.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-[9px] px-2.5 py-2 text-left text-[13.5px] font-medium hover:bg-accent focus-visible:bg-accent focus-visible:outline-none dark:hover:bg-[#3e3e3e] dark:focus-visible:bg-[#3e3e3e]",
                        isActive
                          ? "bg-accent text-accent-foreground dark:bg-[#3e3e3e] dark:text-[#ffffff]"
                          : "text-popover-foreground dark:text-[#f2f2f2]"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="text-muted-foreground dark:text-[#d4d4d4]">
                          {renderListIcon(item.id)}
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {item.shortcut && (
                        <span className="text-xs font-normal tracking-tight text-muted-foreground dark:text-[#9a9a9a]">
                          {item.shortcut}
                        </span>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            ref={(el) => {
              toolbarButtonRefs.current[2] = el;
            }}
            type="button"
            aria-label="Lists"
            aria-haspopup="menu"
            aria-expanded={openMenu === "list"}
            aria-controls={openMenu === "list" ? `${uid}-list-menu` : undefined}
            onMouseEnter={() => scheduleTooltip("list")}
            onMouseLeave={hideTooltip}
            onClick={() => toggleMenu("list")}
            className={cn(
              "flex h-[34px] items-center gap-0.5 rounded-[9px] px-2 text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-[#ececec] dark:hover:bg-[#262626]",
              openMenu === "list" && "bg-accent dark:bg-[#2a2a2a]"
            )}
          >
            <List className="h-[17px] w-[17px]" aria-hidden="true" />
            <ChevronDown
              className="h-3 w-3 text-muted-foreground dark:text-[#9a9a9a]"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* 4. Insert block (+) dropdown */}
        <div className="relative flex items-center">
          <AnimatePresence>
            {visibleTooltip === "insert" && openMenu === null && (
              <motion.div
                key="tip-insert"
                role="tooltip"
                {...popoverMotionProps}
                className={cn(
                  tooltipSurfaceClass,
                  "flex items-center gap-1.5"
                )}
              >
                <span>Insert</span>
                <span className="font-mono text-muted-foreground dark:text-[#9a9a9a]">
                  /
                </span>
              </motion.div>
            )}

            {openMenu === "insert" && (
              <motion.div
                key="menu-insert"
                id={`${uid}-insert-menu`}
                role="menu"
                aria-label="Insert block"
                {...popoverMotionProps}
                style={{ transformOrigin: "bottom left" }}
                className={cn(
                  "absolute bottom-full left-0 z-30 mb-2.5 w-[204px] p-1.5",
                  popoverSurfaceClass
                )}
              >
                {INSERT_PRIMARY_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelectBlock(item.id)}
                    className={menuRowClass}
                  >
                    <span className="text-muted-foreground dark:text-[#d4d4d4]">
                      {renderInsertIcon(item.id)}
                    </span>
                    <span>{item.label}</span>
                  </button>
                ))}

                <div
                  role="separator"
                  className="my-1.5 h-px w-full bg-border dark:bg-[#3f3f3f]"
                />

                {INSERT_SECONDARY_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelectBlock(item.id)}
                    className={menuRowClass}
                  >
                    <span className="text-muted-foreground dark:text-[#d4d4d4]">
                      {renderInsertIcon(item.id)}
                    </span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <button
            ref={(el) => {
              toolbarButtonRefs.current[3] = el;
            }}
            type="button"
            aria-label="Insert block"
            aria-haspopup="menu"
            aria-expanded={openMenu === "insert"}
            aria-controls={
              openMenu === "insert" ? `${uid}-insert-menu` : undefined
            }
            onMouseEnter={() => scheduleTooltip("insert")}
            onMouseLeave={hideTooltip}
            onClick={() => toggleMenu("insert")}
            className={cn(
              "flex h-[34px] items-center gap-0.5 rounded-[9px] px-2 text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-[#ececec] dark:hover:bg-[#262626]",
              openMenu === "insert" && "bg-accent dark:bg-[#2a2a2a]"
            )}
          >
            <Plus className="h-[17px] w-[17px]" aria-hidden="true" />
            <ChevronDown
              className="h-3 w-3 text-muted-foreground dark:text-[#9a9a9a]"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* 5. More options (...) with document stats + cascading Font styles submenu */}
        <div className="relative flex items-center">
          <AnimatePresence>
            {visibleTooltip === "more" && openMenu === null && (
              <motion.div
                key="tip-more"
                role="tooltip"
                {...popoverMotionProps}
                className={tooltipSurfaceClass}
              >
                More
              </motion.div>
            )}

            {openMenu === "more" && (
              <motion.div
                key="menu-more"
                id={`${uid}-more-menu`}
                role="menu"
                aria-label="Document info and font styles"
                {...popoverMotionProps}
                style={{ transformOrigin: "bottom right" }}
                className={cn(
                  "absolute bottom-full right-0 z-30 mb-2.5 w-[274px] p-1.5",
                  popoverSurfaceClass
                )}
              >
                {/* Telemetry rows */}
                <div className="space-y-1 px-2.5 py-2 text-[13px] leading-snug text-muted-foreground tabular-nums dark:text-[#a3a3a3]">
                  <div>{wordCount.toLocaleString()} words in this tab</div>
                  <div>{characterCount.toLocaleString()} characters</div>
                </div>

                <div
                  role="separator"
                  className="my-1 h-px w-full bg-border dark:bg-[#3f3f3f]"
                />

                {/* Font styles submenu trigger */}
                <div
                  className="relative"
                  onMouseEnter={() => {
                    clearHoverTimer();
                    setFontSubmenuOpen(true);
                  }}
                  onMouseLeave={() => {
                    clearHoverTimer();
                    hoverCloseTimerRef.current = window.setTimeout(() => {
                      setFontSubmenuOpen(false);
                    }, 160);
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    aria-haspopup="menu"
                    aria-expanded={fontSubmenuOpen}
                    aria-controls={
                      fontSubmenuOpen ? `${uid}-font-submenu` : undefined
                    }
                    onClick={() => setFontSubmenuOpen((prev) => !prev)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left text-[13.5px] font-medium hover:bg-accent focus-visible:bg-accent focus-visible:outline-none dark:hover:bg-[#3e3e3e] dark:focus-visible:bg-[#3e3e3e]",
                      fontSubmenuOpen && "bg-accent dark:bg-[#3e3e3e]"
                    )}
                  >
                    <span className="flex items-center gap-2 text-popover-foreground dark:text-[#f2f2f2]">
                      <FontStyleIcon className="shrink-0" />
                      <span>Font styles</span>
                    </span>
                    <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground dark:text-[#a3a3a3]">
                      <span className="max-w-[96px] truncate">
                        {fontSummary}
                      </span>
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </span>
                  </button>

                  {/* Cascading Font styles submenu */}
                  <AnimatePresence>
                    {fontSubmenuOpen && (
                      <motion.div
                        key="submenu-fonts"
                        id={`${uid}-font-submenu`}
                        role="menu"
                        aria-label="Font styles"
                        initial={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: -4, scale: 0.985 }
                        }
                        animate={
                          prefersReducedMotion
                            ? { opacity: 1 }
                            : { opacity: 1, x: 0, scale: 1 }
                        }
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0, transition: { duration: 0.08 } }
                            : {
                                opacity: 0,
                                x: -3,
                                scale: 0.985,
                                transition: {
                                  duration: 0.09,
                                  ease: POPOVER_EASE,
                                },
                              }
                        }
                        transition={{
                          duration: prefersReducedMotion ? 0.08 : 0.13,
                          ease: POPOVER_EASE,
                        }}
                        style={{ transformOrigin: "bottom left" }}
                        onMouseEnter={clearHoverTimer}
                        className={cn(
                          "absolute -bottom-1.5 left-full z-40 ml-2 w-[238px] p-2 max-sm:bottom-full max-sm:left-0 max-sm:mb-2 max-sm:ml-0",
                          popoverSurfaceClass
                        )}
                      >
                        {/* Segmented scope tabs */}
                        <div
                          role="tablist"
                          aria-label="Font target scope"
                          className="mb-2 flex items-center gap-1"
                        >
                          {(
                            [
                              { id: "all", label: "All" },
                              { id: "headings", label: "Headings" },
                              { id: "body", label: "Body" },
                            ] as const
                          ).map((tab) => {
                            const selected = fontScope === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                onClick={() => setFontScope(tab.id)}
                                className={cn(
                                  "rounded-[8px] px-2.5 py-1 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                  selected
                                    ? "bg-secondary text-secondary-foreground dark:bg-[#494949] dark:text-[#ffffff]"
                                    : "text-muted-foreground hover:text-popover-foreground dark:text-[#b0b0b0] dark:hover:text-[#ffffff]"
                                )}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Search input */}
                        <div className="relative mb-2">
                          <Search
                            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground dark:text-[#9a9a9a]"
                            aria-hidden="true"
                          />
                          <input
                            ref={searchInputRef}
                            type="text"
                            value={fontQuery}
                            onChange={(e) => setFontQuery(e.target.value)}
                            placeholder="Search fonts"
                            aria-label="Search fonts"
                            className="h-8 w-full rounded-[8px] border border-border bg-muted pl-8 pr-2.5 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-transparent dark:bg-[#3c3c3c] dark:text-[#f2f2f2] dark:placeholder:text-[#9a9a9a]"
                          />
                        </div>

                        {/* Font list */}
                        <div className="max-h-[268px] overflow-y-auto pr-0.5">
                          {genericFonts.map((font) => {
                            const badge = getFontBadge(font.label);
                            return (
                              <button
                                key={font.id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={badge !== null}
                                onClick={() => handleSelectFont(font.label)}
                                className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[13.5px] text-popover-foreground hover:bg-accent focus-visible:bg-accent focus-visible:outline-none dark:text-[#f2f2f2] dark:hover:bg-[#3e3e3e] dark:focus-visible:bg-[#3e3e3e]"
                              >
                                <span style={{ fontFamily: font.fontFamily }}>
                                  {font.label}
                                </span>
                                {badge && (
                                  <span className="text-xs font-normal text-muted-foreground dark:text-[#a3a3a3]">
                                    {badge}
                                  </span>
                                )}
                              </button>
                            );
                          })}

                          {genericFonts.length > 0 &&
                            familyFonts.length > 0 && (
                              <div
                                role="separator"
                                className="my-1.5 h-px w-full bg-border dark:bg-[#3f3f3f]"
                              />
                            )}

                          {familyFonts.map((font) => {
                            const badge = getFontBadge(font.label);
                            return (
                              <button
                                key={font.id}
                                type="button"
                                role="menuitemradio"
                                aria-checked={badge !== null}
                                onClick={() => handleSelectFont(font.label)}
                                className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[13.5px] text-popover-foreground hover:bg-accent focus-visible:bg-accent focus-visible:outline-none dark:text-[#f2f2f2] dark:hover:bg-[#3e3e3e] dark:focus-visible:bg-[#3e3e3e]"
                              >
                                <span style={{ fontFamily: font.fontFamily }}>
                                  {font.label}
                                </span>
                                {badge && (
                                  <span className="text-xs font-normal text-muted-foreground dark:text-[#a3a3a3]">
                                    {badge}
                                  </span>
                                )}
                              </button>
                            );
                          })}

                          {genericFonts.length === 0 &&
                            familyFonts.length === 0 && (
                              <div className="px-2.5 py-4 text-center text-xs text-muted-foreground dark:text-[#9a9a9a]">
                                No matching fonts
                              </div>
                            )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            ref={(el) => {
              toolbarButtonRefs.current[4] = el;
            }}
            type="button"
            aria-label="More options"
            aria-haspopup="menu"
            aria-expanded={openMenu === "more"}
            aria-controls={openMenu === "more" ? `${uid}-more-menu` : undefined}
            onMouseEnter={() => scheduleTooltip("more")}
            onMouseLeave={hideTooltip}
            onClick={() => toggleMenu("more")}
            className={cn(
              "flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-[#ececec] dark:hover:bg-[#262626]",
              openMenu === "more" && "bg-accent dark:bg-[#2a2a2a]"
            )}
          >
            <MoreHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
          </button>
        </div>

        {/* 6. Ask AI assistant pill */}
        {showAssistantButton && (
          <button
            ref={(el) => {
              toolbarButtonRefs.current[5] = el;
            }}
            type="button"
            onClick={() => {
              closeAllMenus();
              onAskAssistant?.();
            }}
            className="ml-0.5 flex h-[34px] items-center gap-1.5 rounded-[10px] bg-secondary px-3 text-[13.5px] font-medium text-secondary-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:bg-[#343434] dark:text-[#f2f2f2] dark:hover:bg-[#3f3f3f]"
          >
            <AssistantBubbleIcon className="shrink-0" />
            <span className="whitespace-nowrap">{assistantLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
});

export const component = FloatingEditorToolbar;
export const Component = FloatingEditorToolbar;
export default FloatingEditorToolbar;