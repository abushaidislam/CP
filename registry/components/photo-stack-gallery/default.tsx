"use client";

import React, { useEffect, useState } from "react";
import { PhotoStackGallery } from "@/components/ui/component";

const settings = {
  defaultOpen: false,
  title: "Field Kit",
  subtitle: "KOVA / Product photography / 2026",
  transitionDuration: 0.55,
  showCounter: true,
};

export default function PhotoStackGalleryDemo(
  props: Partial<typeof settings>
) {
  const config = { ...settings, ...props };

  const [isOpen, setIsOpen] = useState(Boolean(config.defaultOpen));

  useEffect(() => {
    setIsOpen(Boolean(config.defaultOpen));
  }, [config.defaultOpen]);

  const safeDuration =
    typeof config.transitionDuration === "number" &&
    Number.isFinite(config.transitionDuration)
      ? Math.min(1.2, Math.max(0.2, config.transitionDuration))
      : 0.55;

  return (
    <div className="w-full max-w-4xl mx-auto p-4 sm:p-6">
      <PhotoStackGallery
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