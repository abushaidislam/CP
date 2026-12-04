"use client";

import React, { useMemo } from "react";
import {
  LeatherWalletWidget,
  type WalletAccountCard,
} from "@/components/ui/component";

const settings = {
  stripeBalance: 84500,
  paypalBalance: 35500,
  currencySymbol: "$",
  balanceLabel: "Total Balance",
  interactive: true,
  showCents: false,
  leatherFinish: "pebbled",
};

type LeatherFinish = "pebbled" | "matte" | "obsidian";

const VALID_FINISHES: LeatherFinish[] = ["pebbled", "matte", "obsidian"];

export default function LeatherWalletWidgetDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const stripeBalance =
    typeof config.stripeBalance === "number" &&
    Number.isFinite(config.stripeBalance)
      ? Math.max(0, config.stripeBalance)
      : settings.stripeBalance;

  const paypalBalance =
    typeof config.paypalBalance === "number" &&
    Number.isFinite(config.paypalBalance)
      ? Math.max(0, config.paypalBalance)
      : settings.paypalBalance;

  const leatherFinish: LeatherFinish = VALID_FINISHES.includes(
    config.leatherFinish as LeatherFinish
  )
    ? (config.leatherFinish as LeatherFinish)
    : "pebbled";

  const cards: WalletAccountCard[] = useMemo(
    () => [
      {
        id: "stripe",
        name: "Stripe",
        balance: stripeBalance,
        accentColor: "#6372E8",
        textColor: "#FFFFFF",
        logo: "stripe",
        last4: "4821",
        status: "Connected",
      },
      {
        id: "paypal",
        name: "PayPal",
        balance: paypalBalance,
        accentColor: "#FFFFFF",
        textColor: "#0F172A",
        logo: "paypal",
        last4: "9034",
        status: "Verified",
      },
    ],
    [stripeBalance, paypalBalance]
  );

  return (
    <div className="relative flex min-h-[520px] w-full items-center justify-center overflow-hidden px-8 pt-16 pb-12 bg-gradient-to-br from-[#F8F6F1] via-[#EEEAE1] to-[#E4DFD4] dark:from-[#0C0D12] dark:via-[#08090D] dark:to-[#050507]">
      {/* Light mode ambient studio spotlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 dark:hidden"
        style={{
          background:
            "radial-gradient(60% 50% at 50% 24%, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0) 70%), radial-gradient(42% 40% at 24% 26%, rgba(99, 114, 232, 0.14) 0%, rgba(99, 114, 232, 0) 72%), radial-gradient(45% 42% at 78% 76%, rgba(212, 184, 146, 0.24) 0%, rgba(212, 184, 146, 0) 72%)",
        }}
      />

      {/* Dark mode atmospheric indigo & obsidian studio glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{
          background:
            "radial-gradient(54% 46% at 50% 34%, rgba(99, 114, 232, 0.18) 0%, rgba(99, 114, 232, 0.04) 46%, rgba(0, 0, 0, 0) 75%), radial-gradient(42% 38% at 72% 68%, rgba(34, 140, 224, 0.11) 0%, rgba(34, 140, 224, 0) 72%), radial-gradient(48% 40% at 26% 72%, rgba(255, 255, 255, 0.045) 0%, rgba(0, 0, 0, 0) 70%)",
        }}
      />

      {/* Soft grounded studio floor shadow beneath the wallet */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 h-12 w-[300px] rounded-full bg-black/15 blur-2xl dark:bg-black/70"
      />

      <div className="relative z-10">
        <LeatherWalletWidget
          cards={cards}
          currencySymbol={config.currencySymbol || "$"}
          balanceLabel={config.balanceLabel || "Total Balance"}
          interactive={Boolean(config.interactive)}
          showCents={Boolean(config.showCents)}
          leatherFinish={leatherFinish}
        />
      </div>
    </div>
  );
}