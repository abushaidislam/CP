import type { Metadata } from "next";
import { DesignSystemShowcase } from "@/components/design-system/design-system-showcase";

export const metadata: Metadata = {
  title: "Design System · Component Studio",
  description:
    "Canonical shadcn/ui New York theme tokens, typography, spacing, and component primitives for Component Studio.",
};

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
