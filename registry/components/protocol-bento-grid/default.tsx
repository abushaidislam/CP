"use client";

import * as React from "react";
import {
  ProtocolBentoGrid,
  type ProtocolBentoTheme,
} from "@/components/ui/component";

const settings = {
  theme: "dark",
  leverage: 20,
  collateral: "USDC",
  interactive: true,
};

const VALID_THEMES: ProtocolBentoTheme[] = ["dark", "light", "auto"];

export default function ProtocolBentoGridDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: ProtocolBentoTheme = VALID_THEMES.includes(
    config.theme as ProtocolBentoTheme
  )
    ? (config.theme as ProtocolBentoTheme)
    : "dark";

  const leverage =
    typeof config.leverage === "number" && Number.isFinite(config.leverage)
      ? Math.max(1, Math.min(200, Math.round(config.leverage)))
      : 20;

  const collateral =
    typeof config.collateral === "string" && config.collateral.trim().length > 0
      ? config.collateral.trim().slice(0, 8)
      : "USDC";

  const interactive =
    typeof config.interactive === "boolean" ? config.interactive : true;

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center p-4 sm:p-8">
      <ProtocolBentoGrid
        theme={theme}
        leverage={leverage}
        collateral={collateral}
        interactive={interactive}
      />
    </div>
  );
}

export { ProtocolBentoGridDemo as Demo, ProtocolBentoGridDemo as demo };