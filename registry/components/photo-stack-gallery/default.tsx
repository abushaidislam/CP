"use client";

import React, { useEffect, useState } from "react";
import {
  PhotoStackGallery,
  type PhotoStackScrollMode,
} from "@/components/ui/component";

const settings = {
  scrollMode: "sticky",
  defaultOpen: false,
  title: "Field Kit",
  subtitle: "KOVA / Product photography / 2026",
  transitionDuration: 0.65,
  showCounter: true,
};

const VALID_SCROLL_MODES: PhotoStackScrollMode[] = ["sticky", "in-view", "off"];

export default function PhotoStackGalleryDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const [isOpen, setIsOpen] = useState(Boolean(config.defaultOpen));

  useEffect(() => {
    setIsOpen(Boolean(config.defaultOpen));
  }, [config.defaultOpen]);

  const scrollMode: PhotoStackScrollMode = VALID_SCROLL_MODES.includes(
    config.scrollMode as PhotoStackScrollMode
  )
    ? (config.scrollMode as PhotoStackScrollMode)
    : "sticky";

  const safeDuration =
    typeof config.transitionDuration === "number" &&
    Number.isFinite(config.transitionDuration)
      ? Math.min(1.4, Math.max(0.25, config.transitionDuration))
      : 0.65;

  return (
    <div className="w-full min-h-screen">
      <PhotoStackGallery
        scrollMode={scrollMode}
        open={isOpen}
        onOpenChange={setIsOpen}
        title={typeof config.title === "string" ? config.title : "Field Kit"}
        subtitle={
          typeof config.subtitle === "string"
            ? config.subtitle
            : "KOVA / Product photography / 2026"
        }
        transitionDuration={safeDuration}
        showCounter={Boolean(config.showCounter)}
      />
    </div>
  );
}

export { PhotoStackGalleryDemo as Demo, PhotoStackGalleryDemo as demo };
