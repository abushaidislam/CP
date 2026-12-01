"use client";

import React, { useEffect, useState } from "react";
import {
  SalesTrendMatrix,
  type SalesTrendTheme,
  type SalesTrendTimeframe,
} from "@/components/ui/component";

const settings = {
  timeframe: "monthly",
  theme: "auto",
  showTooltip: true,
  animated: true,
};

const VALID_TIMEFRAMES: SalesTrendTimeframe[] = ["weekly", "monthly", "yearly"];
const VALID_THEMES: SalesTrendTheme[] = ["auto", "light", "dark"];

export default function SalesTrendMatrixDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const validatedTimeframe: SalesTrendTimeframe = VALID_TIMEFRAMES.includes(
    config.timeframe as SalesTrendTimeframe
  )
    ? (config.timeframe as SalesTrendTimeframe)
    : "monthly";

  const validatedTheme: SalesTrendTheme = VALID_THEMES.includes(
    config.theme as SalesTrendTheme
  )
    ? (config.theme as SalesTrendTheme)
    : "auto";

  const [timeframe, setTimeframe] =
    useState<SalesTrendTimeframe>(validatedTimeframe);

  useEffect(() => {
    setTimeframe(validatedTimeframe);
  }, [validatedTimeframe]);

  return (
    <div className="w-full min-h-[460px] flex items-center justify-center p-4 sm:p-8">
      <SalesTrendMatrix
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        theme={validatedTheme}
        showTooltip={Boolean(config.showTooltip)}
        animated={Boolean(config.animated)}
      />
    </div>
  );
}

export { SalesTrendMatrixDemo as Demo, SalesTrendMatrixDemo as demo };