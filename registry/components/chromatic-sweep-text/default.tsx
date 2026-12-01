"use client";

import React from "react";
import { ChromaticSweepText } from "@/components/ui/component";

const settings = {
  text: "WE MOVE\nSYSTEMS.\nWE OWN\nTHE OUTCOME.",
  mutedLines: 2,
  accentColor: "#2639f0",
  duration: 1.15,
  stagger: 0.14,
  loop: false,
};

export default function ChromaticSweepTextDemo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const text = typeof config.text === "string" && config.text.length > 0 ? config.text : settings.text;
  const mutedLines =
    typeof config.mutedLines === "number" && Number.isFinite(config.mutedLines)
      ? Math.max(0, Math.min(8, Math.floor(config.mutedLines)))
      : settings.mutedLines;
  const accentColor =
    typeof config.accentColor === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(config.accentColor.trim())
      ? config.accentColor.trim()
      : settings.accentColor;
  const duration =
    typeof config.duration === "number" && Number.isFinite(config.duration)
      ? Math.max(0.25, Math.min(4, config.duration))
      : settings.duration;
  const stagger =
    typeof config.stagger === "number" && Number.isFinite(config.stagger)
      ? Math.max(0, Math.min(1, config.stagger))
      : settings.stagger;
  const loop = typeof config.loop === "boolean" ? config.loop : settings.loop;

  const headlineLineCount = text.split("\n").length;
  const bodyDelay = Math.min(0.9, Math.max(0.25, headlineLineCount * stagger * 0.65));

  return (
    <div className="w-full min-h-[420px] flex items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-end">
        <div className="md:col-span-6">
          <ChromaticSweepText
            as="h2"
            text={text}
            mutedLines={mutedLines}
            accentColor={accentColor}
            duration={duration}
            stagger={stagger}
            loop={loop}
            trigger="mount"
            replayOnClick
            className="font-sans text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.035em] leading-[1.03]"
          />
        </div>

        <div className="md:col-span-6 space-y-5">
          <ChromaticSweepText
            as="p"
            text={
              "With every workflow under one roof and one\naccountable team, your operation moves the\nway your business demands: predictably,\ntransparently, and without excuses."
            }
            accentColor={accentColor}
            duration={duration}
            stagger={stagger * 0.75}
            delay={bodyDelay}
            loop={loop}
            trigger="mount"
            replayOnClick
            className="font-sans text-[15px] sm:text-base font-medium leading-[1.45] tracking-[-0.01em]"
          />

          <ChromaticSweepText
            as="p"
            text={"Click any text block to replay the chromatic sweep."}
            mutedLines={1}
            accentColor={accentColor}
            duration={duration * 0.85}
            delay={bodyDelay + 0.35}
            loop={loop}
            trigger="mount"
            replayOnClick
            className="font-sans text-xs font-medium tracking-[0.01em]"
          />
        </div>
      </div>
    </div>
  );
}

export { ChromaticSweepTextDemo as Demo, ChromaticSweepTextDemo as demo };