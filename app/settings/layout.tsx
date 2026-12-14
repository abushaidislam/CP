import type { Metadata } from "next";
import { SettingsShell } from "@/components/settings/settings-shell";
import { TenantSessionProvider } from "@/components/settings/tenant-session-provider";

export const metadata: Metadata = {
  title: "Workspace Settings",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TenantSessionProvider>
      <SettingsShell>{children}</SettingsShell>
    </TenantSessionProvider>
  );
}
