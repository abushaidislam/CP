import {
  Activity,
  Building2,
  FolderKanban,
  KeyRound,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface SettingsNavItem {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  group: "account" | "organization";
}

export const SETTINGS_NAV_ITEMS: readonly SettingsNavItem[] = [
  {
    href: "/settings/profile",
    label: "Profile",
    description: "Personal details, avatar, and pending organization invites.",
    icon: User,
    group: "account",
  },
  {
    href: "/settings",
    label: "General",
    description: "Organization overview, namespace slug, and new teams.",
    icon: Building2,
    group: "organization",
  },
  {
    href: "/settings/workspaces",
    label: "Workspaces",
    description: "Manage workspaces, default branches, and client portals.",
    icon: FolderKanban,
    group: "organization",
  },
  {
    href: "/settings/members",
    label: "Members",
    description: "Invite teammates and manage organization role permissions.",
    icon: Users,
    group: "organization",
  },
  {
    href: "/settings/usage",
    label: "Usage & Credits",
    description: "Monthly AI credit balance, rate limits, and activity ledger.",
    icon: Activity,
    group: "organization",
  },
  {
    href: "/settings/api-keys",
    label: "API Keys",
    description: "Scoped tokens for cstudio CLI, CI/CD pipelines, and MCP.",
    icon: KeyRound,
    group: "organization",
  },
] as const;

export function findSettingsNavItem(pathname: string): SettingsNavItem {
  const exact = SETTINGS_NAV_ITEMS.find((item) => item.href === pathname);
  if (exact) return exact;
  const nested = SETTINGS_NAV_ITEMS.find(
    (item) => item.href !== "/settings" && pathname.startsWith(item.href)
  );
  return nested ?? SETTINGS_NAV_ITEMS[1];
}
