'use client';

import React from 'react';
import {
  WorkspaceSprintDashboard,
  type DashboardTab,
  type DashboardTheme,
} from '@/components/ui/component';

const settings = {
  workspaceName: 'Kestrel',
  projectName: 'Kestrel Core',
  userName: 'Rayan Tariq Zafar',
  sprintProgress: 71,
  teamCapacityHours: 240,
  showIconRail: true,
  showRightPanel: true,
  defaultTab: 'summary',
  theme: 'auto',
};

const VALID_TABS: DashboardTab[] = ['summary', 'assigned', 'created', 'subscribed', 'activity'];
const VALID_THEMES: DashboardTheme[] = ['auto', 'light', 'dark'];

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };
  const safeTab = VALID_TABS.includes(merged.defaultTab as DashboardTab)
    ? (merged.defaultTab as DashboardTab)
    : 'summary';
  const safeTheme = VALID_THEMES.includes(merged.theme as DashboardTheme)
    ? (merged.theme as DashboardTheme)
    : 'auto';

  return (
    <div className="w-full min-h-screen">
      <WorkspaceSprintDashboard
        workspaceName={String(merged.workspaceName)}
        projectName={String(merged.projectName)}
        userName={String(merged.userName)}
        sprintProgress={Number(merged.sprintProgress)}
        teamCapacityHours={Number(merged.teamCapacityHours)}
        showIconRail={Boolean(merged.showIconRail)}
        showRightPanel={Boolean(merged.showRightPanel)}
        defaultTab={safeTab}
        theme={safeTheme}
        className="min-h-screen rounded-none border-0 shadow-none"
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;
