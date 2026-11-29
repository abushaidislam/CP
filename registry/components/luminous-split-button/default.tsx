"use client";

import * as React from "react";
import {
  LuminousSplitButton,
  type SplitButtonMenuItem,
  type SplitButtonSize,
  type SplitButtonTheme,
  type SplitButtonVariant,
} from "@/components/ui/component";

const settings = {
  label: "New",
  size: "md",
  glow: true,
  disabled: false,
  theme: "auto",
};

const VALID_SIZES: SplitButtonSize[] = ["sm", "md", "lg"];
const VALID_THEMES: SplitButtonTheme[] = ["auto", "dark", "light"];

const SHOWCASE_VARIANTS: Array<{
  variant: SplitButtonVariant;
  name: string;
}> = [
  { variant: "violet", name: "Violet" },
  { variant: "sky", name: "Sky" },
  { variant: "emerald", name: "Emerald" },
  { variant: "amber", name: "Amber" },
  { variant: "rose", name: "Rose" },
  { variant: "white", name: "White" },
];

export default function LuminousSplitButtonDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };
  const [lastAction, setLastAction] = React.useState<string | null>(null);
  const [openVariant, setOpenVariant] =
    React.useState<SplitButtonVariant | null>(null);

  const size: SplitButtonSize = VALID_SIZES.includes(
    config.size as SplitButtonSize
  )
    ? (config.size as SplitButtonSize)
    : "md";

  const theme: SplitButtonTheme = VALID_THEMES.includes(
    config.theme as SplitButtonTheme
  )
    ? (config.theme as SplitButtonTheme)
    : "auto";

  const label =
    typeof config.label === "string" && config.label.trim().length > 0
      ? config.label
      : "New";

  const handlePrimaryClick = (variantName: string) => {
    setLastAction(`${variantName}: Created "${label}"`);
  };

  const handleSelectItem = (
    variantName: string,
    item: SplitButtonMenuItem
  ) => {
    setLastAction(`${variantName}: ${item.label}`);
  };

  return (
    <div className="flex min-h-[420px] w-full flex-col items-center justify-center gap-7 px-8 pb-36 pt-12">
      <div className="flex max-w-[540px] flex-wrap items-center justify-center gap-5">
        {SHOWCASE_VARIANTS.map(({ variant, name }) => {
          const isOpen = openVariant === variant;
          return (
            <LuminousSplitButton
              key={variant}
              label={label}
              size={size}
              variant={variant}
              glow={Boolean(config.glow)}
              disabled={Boolean(config.disabled)}
              theme={theme}
              open={isOpen}
              onOpenChange={(next) => setOpenVariant(next ? variant : null)}
              onPrimaryClick={() => handlePrimaryClick(name)}
              onSelectItem={(item) => handleSelectItem(name, item)}
              className={isOpen ? "z-30" : "z-10"}
            />
          );
        })}
      </div>
      <p
        aria-live="polite"
        className="min-h-[18px] text-xs font-medium tracking-tight text-zinc-500 dark:text-zinc-400"
      >
        {lastAction ?? ""}
      </p>
    </div>
  );
}

export {
  LuminousSplitButtonDemo as Demo,
  LuminousSplitButtonDemo as demo,
};
