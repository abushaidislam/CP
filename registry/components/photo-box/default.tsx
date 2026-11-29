"use client";

import React from "react";
import Component from "../components/ui/component";

const settings = {
  title: "Archives",
  subtitle: "Field Collection",
  archiveLabel: "SERIES · 01",
  theme: "auto" as "auto" | "light" | "dark"
};

export default function Demo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props };
  return (
    <div className="flex min-h-[360px] w-full items-center justify-center bg-background p-6 text-foreground">
      <Component {...s} />
    </div>
  );
}