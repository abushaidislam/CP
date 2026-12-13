"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_FONT_OPTIONS,
  FloatingEditorToolbar,
  type FloatingEditorToolbarProps,
  type InsertBlockType,
  type ListType,
  type MediaType,
} from "@/components/ui/component";

const settings = {
  wordCount: 1546,
  characterCount: 10277,
  defaultHeadingFont: "Serif",
  defaultBodyFont: "Sans",
  assistantLabel: "Ask AI",
  showAssistantButton: true,
};

export function Demo(props: Partial<FloatingEditorToolbarProps>) {
  const merged = { ...settings, ...props };

  const [headingFont, setHeadingFont] = useState(merged.defaultHeadingFont);
  const [bodyFont, setBodyFont] = useState(merged.defaultBodyFont);
  const [activeList, setActiveList] = useState<ListType | null>(null);
  const [lastAction, setLastAction] = useState<string>(
    "Open any menu or More -> Font styles"
  );

  useEffect(() => {
    setHeadingFont(merged.defaultHeadingFont);
  }, [merged.defaultHeadingFont]);

  useEffect(() => {
    setBodyFont(merged.defaultBodyFont);
  }, [merged.defaultBodyFont]);

  const fontFamilyMap = useMemo(() => {
    const map = new Map<string, string>();
    DEFAULT_FONT_OPTIONS.forEach((f) => map.set(f.label, f.fontFamily));
    return map;
  }, []);

  const resolvedHeadingFamily =
    fontFamilyMap.get(headingFont) ?? "ui-serif, Georgia, Cambria, serif";
  const resolvedBodyFamily =
    fontFamilyMap.get(bodyFont) ??
    "ui-sans-serif, system-ui, -apple-system, sans-serif";

  return (
    <div className="flex min-h-[520px] w-full flex-col items-center justify-between px-4 py-8">
      <div className="w-full max-w-xl space-y-3 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Headings: {headingFont} · Body: {bodyFont}
          </span>
          <span>{lastAction}</span>
        </div>

        <h2
          style={{ fontFamily: resolvedHeadingFamily }}
          className="text-2xl font-semibold tracking-tight text-foreground"
        >
          Floating Document Editor Notes
        </h2>

        <p
          style={{ fontFamily: resolvedBodyFamily }}
          className="text-sm leading-relaxed text-muted-foreground"
        >
          Use the bottom dock to insert tables, media, structured lists, and
          document blocks, or open the overflow menu to inspect tab counts and
          switch heading and body typography in real time.
        </p>

        {activeList && (
          <div className="inline-flex items-center gap-2 rounded-md border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground">
            Active list format:{" "}
            <span className="font-medium text-foreground">{activeList}</span>
          </div>
        )}
      </div>

      <div className="pb-2">
        <FloatingEditorToolbar
          wordCount={merged.wordCount}
          characterCount={merged.characterCount}
          headingFont={headingFont}
          bodyFont={bodyFont}
          activeListType={activeList}
          assistantLabel={merged.assistantLabel}
          showAssistantButton={merged.showAssistantButton}
          onFontChange={({
            headingFont: nextH,
            bodyFont: nextB,
            scope,
            font,
          }) => {
            setHeadingFont(nextH);
            setBodyFont(nextB);
            setLastAction(`Set ${scope} font to ${font}`);
          }}
          onListSelect={(type: ListType) => {
            setActiveList(type);
            setLastAction(`Switched to ${type} list`);
          }}
          onInsertBlock={(block: InsertBlockType) => {
            setLastAction(`Inserted ${block.replace(/-/g, " ")}`);
          }}
          onInsertMedia={(media: MediaType) => {
            setLastAction(`Opening ${media} picker...`);
          }}
          onInsertTable={() => {
            setLastAction("Inserted 3x3 table");
          }}
          onAskAssistant={() => {
            setLastAction(`Opened ${merged.assistantLabel}`);
          }}
        />
      </div>
    </div>
  );
}

export const demo = Demo;
export default Demo;