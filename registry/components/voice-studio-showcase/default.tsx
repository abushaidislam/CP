"use client";

import React from "react";
import { VoiceStudioShowcase } from "@/components/ui/component";

const settings = {
  theme: "auto",
  defaultCloneMode: "original",
  voiceCloningTitle: "Voice Cloning",
  voiceDesignTitle: "Voice Design",
  dictionaryTitle: "Pronunciation Dictionary",
  enableAudio: true,
};

type ThemeOption = "auto" | "light" | "dark";
type CloneModeOption = "original" | "cloned";

const VALID_THEMES: ThemeOption[] = ["auto", "light", "dark"];
const VALID_MODES: CloneModeOption[] = ["original", "cloned"];

export function Demo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const theme: ThemeOption = VALID_THEMES.includes(config.theme as ThemeOption)
    ? (config.theme as ThemeOption)
    : "auto";

  const defaultCloneMode: CloneModeOption = VALID_MODES.includes(
    config.defaultCloneMode as CloneModeOption
  )
    ? (config.defaultCloneMode as CloneModeOption)
    : "original";

  return (
    <div className="flex min-h-[460px] w-full items-center justify-center px-4 py-8 sm:px-8">
      <VoiceStudioShowcase
        theme={theme}
        defaultCloneMode={defaultCloneMode}
        voiceCloningTitle={String(config.voiceCloningTitle)}
        voiceDesignTitle={String(config.voiceDesignTitle)}
        dictionaryTitle={String(config.dictionaryTitle)}
        enableAudio={Boolean(config.enableAudio)}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;