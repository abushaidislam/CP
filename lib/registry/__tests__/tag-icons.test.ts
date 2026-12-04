import { describe, expect, it } from "bun:test";
import { getTagIcon } from "../tag-icons";

describe("getTagIcon", () => {
  it("assigns distinct icons across all primary sidebar tags", () => {
    const topTags = [
      "animation",
      "framer-motion",
      "tailwind",
      "hover",
      "card",
      "icons",
      "interactive",
      "gradient",
      "block",
      "glow",
      "badge",
      "hero",
      "widget",
      "button",
      "effect",
      "3d",
      "canvas",
      "accessible",
      "navigation",
      "bento",
      "svg",
      "spotlight",
      "dropdown",
      "carousel",
      "form",
      "glassmorphism",
      "shimmer",
    ];

    const resolvedIcons = topTags.map((tag) => getTagIcon(tag));
    const uniqueIcons = new Set(resolvedIcons);

    expect(uniqueIcons.size).toBe(topTags.length);
  });

  it("normalizes casing and hashes unknown custom tags deterministically", () => {
    expect(getTagIcon("Animation")).toBe(getTagIcon("animation"));
    expect(getTagIcon("#framer-motion")).toBe(getTagIcon("framer-motion"));

    const iconA1 = getTagIcon("my-unique-custom-tag-alpha");
    const iconA2 = getTagIcon("my-unique-custom-tag-alpha");
    expect(iconA1).toBe(iconA2);
    expect(typeof iconA1).toBe("object");
  });
});
