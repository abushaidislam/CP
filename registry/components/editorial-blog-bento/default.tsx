"use client";

import React from "react";
import { EditorialBlogBento } from "@/components/ui/component";
import type { EditorialBlogTheme } from "@/components/ui/component";

const settings = {
  theme: "auto",
  eyebrow: "BLOGS TO READ",
  heading: "Learn. Create. Evolve.",
  subheading:
    "Explore articles on design trends, AI-powered tools, and creative workflows that help you build better, faster.",
  interactiveHalftone: true,
  showBadges: true,
};

const VALID_THEMES: EditorialBlogTheme[] = ["auto", "light", "dark"];

export function EditorialBlogBentoDemo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const resolvedTheme: EditorialBlogTheme = VALID_THEMES.includes(
    config.theme as EditorialBlogTheme
  )
    ? (config.theme as EditorialBlogTheme)
    : "auto";

  return (
    <div className="w-full">
      <EditorialBlogBento
        theme={resolvedTheme}
        eyebrow={String(config.eyebrow ?? settings.eyebrow)}
        heading={String(config.heading ?? settings.heading)}
        subheading={String(config.subheading ?? settings.subheading)}
        interactiveHalftone={Boolean(config.interactiveHalftone)}
        showBadges={Boolean(config.showBadges)}
      />
    </div>
  );
}

export { EditorialBlogBentoDemo as Demo, EditorialBlogBentoDemo as demo };
export default EditorialBlogBentoDemo;