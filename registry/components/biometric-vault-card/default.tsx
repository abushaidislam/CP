"use client";

import React from "react";
import {
  BiometricVaultCard,
  type BiometricVaultTheme,
} from "@/components/ui/component";

const settings = {
  title: "Advanced security",
  description:
    "Nuvora is SOC 2 Type II and CCPA compliant. We conduct regular third-party audits and penetration tests.",
  accentColor: "#38e8ff",
  theme: "auto",
  autoScan: false,
};

const VALID_THEMES: BiometricVaultTheme[] = ["auto", "dark", "light"];

export default function BiometricVaultCardDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const theme: BiometricVaultTheme = VALID_THEMES.includes(
    config.theme as BiometricVaultTheme
  )
    ? (config.theme as BiometricVaultTheme)
    : "auto";

  const accentColor =
    typeof config.accentColor === "string" && config.accentColor.trim().length > 0
      ? config.accentColor.trim()
      : "#38e8ff";

  return (
    <div className="flex min-h-[380px] w-full items-center justify-center p-6">
      <BiometricVaultCard
        title={config.title}
        description={config.description}
        accentColor={accentColor}
        theme={theme}
        autoScan={Boolean(config.autoScan)}
      />
    </div>
  );
}

export { BiometricVaultCardDemo as Demo, BiometricVaultCardDemo as demo };