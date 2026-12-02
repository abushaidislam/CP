"use client";

import React from "react";
import { SignalHubDiagram } from "@/components/ui/component";

const settings = {
  theme: "auto",
  autoCycle: true,
  cycleInterval: 2800,
  animateFlow: true,
  interactive: true,
};

type ThemeOption = "auto" | "light" | "dark";
const VALID_THEMES: ThemeOption[] = ["auto", "light", "dark"];

export default function SignalHubDiagramDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: ThemeOption = VALID_THEMES.includes(config.theme as ThemeOption)
    ? (config.theme as ThemeOption)
    : "auto";

  const cycleInterval =
    typeof config.cycleInterval === "number" &&
    Number.isFinite(config.cycleInterval)
      ? Math.min(10000, Math.max(1000, config.cycleInterval))
      : 2800;

  return (
    <div className="w-full min-h-[400px] flex items-center justify-center p-4 sm:p-8">
      <SignalHubDiagram
        theme={theme}
        autoCycle={Boolean(config.autoCycle)}
        cycleInterval={cycleInterval}
        animateFlow={Boolean(config.animateFlow)}
        interactive={Boolean(config.interactive)}
      />
    </div>
  );
}

export { SignalHubDiagramDemo as Demo, SignalHubDiagramDemo as demo };