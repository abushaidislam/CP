import type { Metadata } from "next";
import { DesignSystemShowcase } from "@/components/design-system/design-system-showcase";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Design System",
  description:
    "Canonical shadcn/ui New York theme tokens, typography, spacing, and component primitives for Component Studio.",
  canonical: "/design-system",
  keywords: [
    "Design System",
    "shadcn/ui",
    "Geist Sans",
    "Geist Mono",
    "Tailwind CSS tokens",
    "Component Studio",
  ],
});

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
