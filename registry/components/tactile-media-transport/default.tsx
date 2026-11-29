"use client";

import React, { useEffect, useState } from "react";
import {
  TactileMediaTransport,
  type TransportActiveState,
  type TransportSize,
  type TransportTheme,
} from "@/components/ui/component";

const settings = {
  initialActive: "pause",
  size: "md",
  theme: "auto",
  soundEnabled: true,
  disabled: false,
};

const VALID_ACTIVE: TransportActiveState[] = [
  "none",
  "replay",
  "previous",
  "pause",
  "next",
  "stop",
];
const VALID_SIZES: TransportSize[] = ["sm", "md", "lg"];
const VALID_THEMES: TransportTheme[] = ["auto", "light", "dark"];

export default function TactileMediaTransportDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const initialActive: TransportActiveState = VALID_ACTIVE.includes(
    config.initialActive as TransportActiveState
  )
    ? (config.initialActive as TransportActiveState)
    : "pause";

  const size: TransportSize = VALID_SIZES.includes(config.size as TransportSize)
    ? (config.size as TransportSize)
    : "md";

  const theme: TransportTheme = VALID_THEMES.includes(
    config.theme as TransportTheme
  )
    ? (config.theme as TransportTheme)
    : "auto";

  const soundEnabled = Boolean(config.soundEnabled);
  const disabled = Boolean(config.disabled);

  const [activeAction, setActiveAction] =
    useState<TransportActiveState>(initialActive);

  useEffect(() => {
    setActiveAction(initialActive);
  }, [initialActive]);

  return (
    <div className="w-full min-h-[360px] flex items-center justify-center p-8">
      <TactileMediaTransport
        activeAction={activeAction}
        onActiveActionChange={setActiveAction}
        size={size}
        theme={theme}
        soundEnabled={soundEnabled}
        disabled={disabled}
      />
    </div>
  );
}

export { TactileMediaTransportDemo as Demo, TactileMediaTransportDemo as demo };