'use client';

import React, { forwardRef, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import * as Collapsible from '@radix-ui/react-collapsible';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Popover from '@radix-ui/react-popover';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Clock,
  Cloud,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Flame,
  Folder,
  HelpCircle,
  Hexagon,
  Home,
  Inbox,
  Info,
  Mail,
  MessageSquare,
  MoreHorizontal,
  Network,
  PanelLeft,
  Pencil,
  PieChart,
  Plus,
  PlusCircle,
  Rocket,
  Search,
  Send,
  Share2,
  Sparkles,
  User,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type DashboardTheme = 'auto' | 'light' | 'dark';
export type DashboardTab = 'summary' | 'assigned' | 'created' | 'subscribed' | 'activity';
export type ActivityFilter = 'all' | 'mentions' | 'comments';
export type TimeframeKey = '7d' | '14d' | '30d';
export type WorkloadStageKey = 'backlog' | 'not_started' | 'working_on' | 'completed';

export interface ActivityItem {
  id: string;
  actor: string;
  actorInitials: string;
  avatarUrl?: string;
  avatarTone: 'slate' | 'emerald' | 'amber' | 'violet';
  actionText: string;
  targetHighlight?: string;
  issueKey?: string;
  issueTitle: string;
  timestamp: string;
  project: string;
  badgeLabel: 'Assigned' | 'Comment' | 'Done' | 'At risk';
  badgeTone: 'blue' | 'neutral' | 'green' | 'red';
  category: 'mentions' | 'comments' | 'general';
}

export interface TeamPerformanceMember {
  id: string;
  name: string;
  initial: string;
  percentage: number;
  completed: number;
  assigned: number;
  delta?: string;
  barTone: 'green' | 'orange' | 'blue' | 'muted';
  avatarTone: 'emerald' | 'violet' | 'blue' | 'amber';
}

export interface UpcomingEvent {
  id: string;
  title: string;
  schedule: string;
  icon: 'clock' | 'calendar' | 'users';
}

export interface WorkspaceSprintDashboardProps extends React.HTMLAttributes<HTMLDivElement> {
  workspaceName?: string;
  projectName?: string;
  userName?: string;
  userHandle?: string;
  userAvatarUrl?: string;
  userJoined?: string;
  userTimezone?: string;
  sprintLabel?: string;
  sprintProgress?: number;
  teamCapacityHours?: number;
  showIconRail?: boolean;
  showRightPanel?: boolean;
  defaultTab?: DashboardTab;
  theme?: DashboardTheme;
}

const DEFAULT_USER_AVATAR =
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&h=160&q=80';
const AVATAR_BEN =
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&h=120&q=80';
const AVATAR_SARA =
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80';
const AVATAR_PRIYA =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80';

const LIGHT_VARS: React.CSSProperties = {
  ['--background' as string]: '0 0% 100%',
  ['--foreground' as string]: '240 10% 8%',
  ['--card' as string]: '0 0% 100%',
  ['--card-foreground' as string]: '240 10% 8%',
  ['--popover' as string]: '0 0% 100%',
  ['--popover-foreground' as string]: '240 10% 8%',
  ['--primary' as string]: '240 6% 10%',
  ['--primary-foreground' as string]: '0 0% 98%',
  ['--secondary' as string]: '240 5% 96%',
  ['--secondary-foreground' as string]: '240 6% 10%',
  ['--muted' as string]: '240 5% 96%',
  ['--muted-foreground' as string]: '240 4% 46%',
  ['--accent' as string]: '240 5% 95%',
  ['--accent-foreground' as string]: '240 6% 10%',
  ['--border' as string]: '240 6% 91%',
  ['--input' as string]: '240 6% 91%',
  ['--ring' as string]: '221 83% 53%',
  ['--dash-rail-bg' as string]: '#F7F8FA',
  ['--dash-surface-subtle' as string]: '#F8F9FB',
  ['--dash-hatch' as string]: 'rgba(15, 23, 42, 0.065)',
  ['--dash-dot' as string]: 'rgba(15, 23, 42, 0.09)',
  ['--dash-tick' as string]: 'rgba(15, 23, 42, 0.16)',
  ['--dash-bar-muted' as string]: '#E5E7EB',
  ['--dash-bar-muted-text' as string]: '#18181B',
  ['--dash-card-shadow' as string]: '0 1px 2px rgba(16, 24, 40, 0.04)',
};

const DARK_VARS: React.CSSProperties = {
  ['--background' as string]: '240 10% 5.5%',
  ['--foreground' as string]: '0 0% 98%',
  ['--card' as string]: '240 10% 7.5%',
  ['--card-foreground' as string]: '0 0% 98%',
  ['--popover' as string]: '240 10% 8.5%',
  ['--popover-foreground' as string]: '0 0% 98%',
  ['--primary' as string]: '0 0% 98%',
  ['--primary-foreground' as string]: '240 6% 10%',
  ['--secondary' as string]: '240 4% 15%',
  ['--secondary-foreground' as string]: '0 0% 98%',
  ['--muted' as string]: '240 4% 13%',
  ['--muted-foreground' as string]: '240 5% 65%',
  ['--accent' as string]: '240 4% 16%',
  ['--accent-foreground' as string]: '0 0% 98%',
  ['--border' as string]: '240 4% 18%',
  ['--input' as string]: '240 4% 18%',
  ['--ring' as string]: '217 91% 60%',
  ['--dash-rail-bg' as string]: '#0B0B0E',
  ['--dash-surface-subtle' as string]: '#121216',
  ['--dash-hatch' as string]: 'rgba(255, 255, 255, 0.075)',
  ['--dash-dot' as string]: 'rgba(255, 255, 255, 0.11)',
  ['--dash-tick' as string]: 'rgba(255, 255, 255, 0.22)',
  ['--dash-bar-muted' as string]: '#27272A',
  ['--dash-bar-muted-text' as string]: '#F4F4F5',
  ['--dash-card-shadow' as string]: '0 1px 2px rgba(0, 0, 0, 0.35)',
};

function themed(theme: DashboardTheme, lightCls: string, darkCls: string, autoDarkCls: string): string {
  if (theme === 'light') return lightCls;
  if (theme === 'dark') return darkCls;
  return `${lightCls} ${autoDarkCls}`;
}

const TIMEFRAME_DATA: Record<
  TimeframeKey,
  {
    label: string;
    created: number;
    createdDelta: string;
    assigned: number;
    assignedDelta: string;
    subscribed: number;
    subscribedDelta: string;
  }
> = {
  '7d': {
    label: 'Last 7 days',
    created: 15,
    createdDelta: '+3',
    assigned: 12,
    assignedDelta: '2',
    subscribed: 20,
    subscribedDelta: '+5',
  },
  '14d': {
    label: 'Last 14 days',
    created: 29,
    createdDelta: '+7',
    assigned: 18,
    assignedDelta: '4',
    subscribed: 31,
    subscribedDelta: '+9',
  },
  '30d': {
    label: 'Last 30 days',
    created: 64,
    createdDelta: '+14',
    assigned: 27,
    assignedDelta: '3',
    subscribed: 48,
    subscribedDelta: '+12',
  },
};

const WORKLOAD_STAGES: Array<{
  key: WorkloadStageKey;
  label: string;
  due: string;
  count: number;
  activeSegments: number;
  ringColor: string;
  members: Array<{ initial: string; tone: 'emerald' | 'violet' | 'blue' }>;
}> = [
  {
    key: 'backlog',
    label: 'Backlog',
    due: 'Due 12 Nov',
    count: 2,
    activeSegments: 1,
    ringColor: '#3F3F46',
    members: [
      { initial: 'M', tone: 'emerald' },
      { initial: 'J', tone: 'violet' },
    ],
  },
  {
    key: 'not_started',
    label: 'Not started',
    due: 'Due 14 Nov',
    count: 1,
    activeSegments: 1,
    ringColor: '#F97316',
    members: [{ initial: 'J', tone: 'violet' }],
  },
  {
    key: 'working_on',
    label: 'Working on',
    due: 'Due 12 Nov',
    count: 3,
    activeSegments: 2,
    ringColor: '#2563EB',
    members: [
      { initial: 'P', tone: 'blue' },
      { initial: 'M', tone: 'emerald' },
    ],
  },
  {
    key: 'completed',
    label: 'Completed',
    due: 'Due 12 Nov',
    count: 4,
    activeSegments: 3,
    ringColor: '#16A34A',
    members: [
      { initial: 'P', tone: 'blue' },
      { initial: 'J', tone: 'violet' },
    ],
  },
];

const TEAM_PERFORMANCE_BY_PROJECT: Record<string, TeamPerformanceMember[]> = {
  'Kestrel Core': [
    { id: 'maya', name: 'Maya', initial: 'M', percentage: 19, completed: 4, assigned: 21, delta: '↑ 4%', barTone: 'green', avatarTone: 'emerald' },
    { id: 'jon', name: 'Jon', initial: 'J', percentage: 65, completed: 13, assigned: 20, delta: '↑ 8%', barTone: 'orange', avatarTone: 'violet' },
    { id: 'priya', name: 'Priya', initial: 'P', percentage: 87, completed: 20, assigned: 23, delta: '↑ 12%', barTone: 'blue', avatarTone: 'blue' },
    { id: 'alex', name: 'Alex', initial: 'A', percentage: 34, completed: 6, assigned: 18, delta: '↑ 5%', barTone: 'muted', avatarTone: 'amber' },
  ],
  'Design System': [
    { id: 'maya', name: 'Maya', initial: 'M', percentage: 48, completed: 11, assigned: 23, delta: '↑ 9%', barTone: 'green', avatarTone: 'emerald' },
    { id: 'jon', name: 'Jon', initial: 'J', percentage: 78, completed: 14, assigned: 18, delta: '↑ 14%', barTone: 'orange', avatarTone: 'violet' },
    { id: 'priya', name: 'Priya', initial: 'P', percentage: 72, completed: 13, assigned: 18, delta: '↑ 6%', barTone: 'blue', avatarTone: 'blue' },
    { id: 'alex', name: 'Alex', initial: 'A', percentage: 56, completed: 9, assigned: 16, delta: '↑ 11%', barTone: 'muted', avatarTone: 'amber' },
  ],
  'Platform Ops': [
    { id: 'maya', name: 'Maya', initial: 'M', percentage: 62, completed: 13, assigned: 21, delta: '↑ 7%', barTone: 'green', avatarTone: 'emerald' },
    { id: 'jon', name: 'Jon', initial: 'J', percentage: 54, completed: 11, assigned: 20, delta: '↑ 3%', barTone: 'orange', avatarTone: 'violet' },
    { id: 'priya', name: 'Priya', initial: 'P', percentage: 91, completed: 21, assigned: 23, delta: '↑ 15%', barTone: 'blue', avatarTone: 'blue' },
    { id: 'alex', name: 'Alex', initial: 'A', percentage: 44, completed: 8, assigned: 18, delta: '↑ 6%', barTone: 'muted', avatarTone: 'amber' },
  ],
};

const INITIAL_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act-1',
    actor: 'You',
    actorInitials: 'RZ',
    avatarUrl: DEFAULT_USER_AVATAR,
    avatarTone: 'slate',
    actionText: 'assigned',
    targetHighlight: 'alexsmith',
    issueKey: 'KST-39',
    issueTitle: 'Loading state guidelines',
    timestamp: '5 minutes ago',
    project: 'Kestrel Core',
    badgeLabel: 'Assigned',
    badgeTone: 'blue',
    category: 'mentions',
  },
  {
    id: 'act-2',
    actor: 'Jon D.',
    actorInitials: 'J',
    avatarTone: 'emerald',
    actionText: 'commented on',
    issueKey: 'KST-41',
    issueTitle: 'Onboarding empty state',
    timestamp: '32 minutes ago',
    project: 'Kestrel Core',
    badgeLabel: 'Comment',
    badgeTone: 'neutral',
    category: 'comments',
  },
  {
    id: 'act-3',
    actor: 'Ben K.',
    actorInitials: 'BK',
    avatarUrl: AVATAR_BEN,
    avatarTone: 'amber',
    actionText: 'completed',
    issueKey: 'KST-27',
    issueTitle: 'Hiring pipeline review',
    timestamp: '1 hour ago',
    project: 'Hiring',
    badgeLabel: 'Done',
    badgeTone: 'green',
    category: 'general',
  },
  {
    id: 'act-4',
    actor: 'Sara M.',
    actorInitials: 'SM',
    avatarUrl: AVATAR_SARA,
    avatarTone: 'violet',
    actionText: 'moved',
    targetHighlight: 'Retention objective',
    issueTitle: 'to At risk',
    timestamp: 'Yesterday',
    project: 'OKRs Q4',
    badgeLabel: 'At risk',
    badgeTone: 'red',
    category: 'mentions',
  },
  {
    id: 'act-5',
    actor: 'Priya N.',
    actorInitials: 'PN',
    avatarUrl: AVATAR_PRIYA,
    avatarTone: 'slate',
    actionText: 'commented on',
    issueKey: 'KST-44',
    issueTitle: 'Token contrast audit for dark mode',
    timestamp: 'Yesterday',
    project: 'Design System',
    badgeLabel: 'Comment',
    badgeTone: 'neutral',
    category: 'comments',
  },
];

const UPCOMING_EVENTS: UpcomingEvent[] = [
  { id: 'ev-1', title: 'Sprint 14 review', schedule: 'Today, 3:00 PM', icon: 'clock' },
  { id: 'ev-2', title: 'Client CRM demo', schedule: 'Thu, Nov 12 · 10:30 AM', icon: 'calendar' },
  { id: 'ev-3', title: 'Team standup', schedule: 'Daily · 9:30 AM', icon: 'users' },
];

async function safeCopyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for sandboxed iframes
  }
  try {
    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    }
  } catch {
    return false;
  }
  return false;
}

function BrandMark() {
  return (
    <div
      className="flex h-8 w-8 items-center justify-center rounded-[10px] text-white shadow-sm"
      style={{
        background: 'linear-gradient(155deg, #43A1FF 0%, #1778FF 58%, #0E5ED8 100%)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 2px 6px rgba(23,120,255,0.28)',
      }}
      aria-hidden="true"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <rect x="10.8" y="3.5" width="2.4" height="5.4" rx="1.2" fill="currentColor" />
        <rect x="10.8" y="15.1" width="2.4" height="5.4" rx="1.2" fill="currentColor" />
        <rect
          x="10.8"
          y="3.5"
          width="2.4"
          height="5.4"
          rx="1.2"
          fill="currentColor"
          transform="rotate(60 12 12)"
        />
        <rect
          x="10.8"
          y="15.1"
          width="2.4"
          height="5.4"
          rx="1.2"
          fill="currentColor"
          transform="rotate(60 12 12)"
        />
        <rect
          x="10.8"
          y="3.5"
          width="2.4"
          height="5.4"
          rx="1.2"
          fill="currentColor"
          transform="rotate(120 12 12)"
        />
        <rect
          x="10.8"
          y="15.1"
          width="2.4"
          height="5.4"
          rx="1.2"
          fill="currentColor"
          transform="rotate(120 12 12)"
        />
      </svg>
    </div>
  );
}

function BlueFolderGlyph({ uid }: { uid: string }) {
  const backId = `bf-back-${uid}`;
  const frontId = `bf-front-${uid}`;
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.5 7.2C3.5 5.98 4.48 5 5.7 5H9.4C10.02 5 10.61 5.26 11.03 5.72L12.15 6.95C12.57 7.41 13.16 7.67 13.78 7.67H18.3C19.52 7.67 20.5 8.65 20.5 9.87V16.8C20.5 18.02 19.52 19 18.3 19H5.7C4.48 19 3.5 18.02 3.5 16.8V7.2Z"
        fill={`url(#${backId})`}
      />
      <rect x="3.5" y="9.2" width="17" height="9.8" rx="2.2" fill={`url(#${frontId})`} />
      <defs>
        <linearGradient id={backId} x1="3.5" y1="5" x2="20.5" y2="19" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="1" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id={frontId} x1="12" y1="9.2" x2="12" y2="19" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function TargetSwitcherGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function ChatChannelsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="10" width="7" height="3.2" rx="1.6" fill="#E01E5A" />
      <rect x="10.8" y="3" width="3.2" height="7" rx="1.6" fill="#36C5F0" />
      <rect x="14" y="10.8" width="7" height="3.2" rx="1.6" fill="#2EB67D" />
      <rect x="10" y="14" width="3.2" height="7" rx="1.6" fill="#ECB22E" />
    </svg>
  );
}

function RichAvatar({
  initials,
  src,
  alt,
  tone = 'slate',
  size = 'sm',
  theme = 'auto',
}: {
  initials: string;
  src?: string;
  alt?: string;
  tone?: 'slate' | 'emerald' | 'amber' | 'violet' | 'blue';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  theme?: DashboardTheme;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const toneStyles: Record<string, string> = {
    slate: themed(theme, 'bg-zinc-200 text-zinc-800', 'bg-zinc-700 text-zinc-100', 'dark:bg-zinc-700 dark:text-zinc-100'),
    emerald: themed(
      theme,
      'bg-emerald-100 text-emerald-800',
      'bg-emerald-950 text-emerald-200',
      'dark:bg-emerald-950 dark:text-emerald-200'
    ),
    amber: themed(theme, 'bg-amber-100 text-amber-800', 'bg-amber-950 text-amber-200', 'dark:bg-amber-950 dark:text-amber-200'),
    violet: themed(
      theme,
      'bg-violet-100 text-violet-800',
      'bg-violet-950 text-violet-200',
      'dark:bg-violet-950 dark:text-violet-200'
    ),
    blue: themed(theme, 'bg-blue-100 text-blue-800', 'bg-blue-950 text-blue-200', 'dark:bg-blue-950 dark:text-blue-200'),
  };
  const sizeStyles: Record<string, string> = {
    xs: 'h-5 w-5 text-[10px]',
    sm: 'h-6 w-6 text-[10px]',
    md: 'h-7 w-7 text-[11px]',
    lg: 'h-[66px] w-[66px] text-lg',
  };

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={alt ?? initials}
        onError={() => setImgFailed(true)}
        className={cn('inline-block shrink-0 rounded-full object-cover select-none', sizeStyles[size])}
      />
    );
  }

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none',
        toneStyles[tone],
        sizeStyles[size]
      )}
    >
      {initials}
    </span>
  );
}

function SegmentedRing({
  value,
  activeSegments,
  color,
}: {
  value: number;
  activeSegments: number;
  color: string;
}) {
  const radius = 13.5;
  const cx = 18;
  const cy = 18;
  const totalSegments = 4;
  const circumference = 2 * Math.PI * radius;
  const gap = 4.2;
  const segLen = circumference / totalSegments - gap;

  return (
    <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
      <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
        {Array.from({ length: totalSegments }).map((_, idx) => {
          const offset = -(idx * (segLen + gap));
          const isActive = idx < activeSegments;
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={isActive ? color : 'currentColor'}
              className={isActive ? undefined : 'text-border'}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeDasharray={`${segLen} ${circumference - segLen}`}
              strokeDashoffset={offset}
            />
          );
        })}
      </svg>
      <span className="absolute text-xs font-semibold text-foreground tabular-nums">{value}</span>
    </div>
  );
}

export const WorkspaceSprintDashboard = forwardRef<HTMLDivElement, WorkspaceSprintDashboardProps>(
  function WorkspaceSprintDashboard(
    {
      workspaceName = 'Kestrel',
      projectName = 'Kestrel Core',
      userName = 'Rayan Tariq Zafar',
      userHandle = '@rayanzafar',
      userAvatarUrl = DEFAULT_USER_AVATAR,
      userJoined = 'Aug 20, 2026',
      userTimezone = '07:20 UTC',
      sprintLabel = 'Sprint 14',
      sprintProgress = 71,
      teamCapacityHours = 240,
      showIconRail = true,
      showRightPanel = true,
      defaultTab = 'summary',
      theme = 'auto',
      className,
      style,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const uid = rawId.replace(/:/g, '');
    const prefersReducedMotion = useReducedMotion();

    const [activeRail, setActiveRail] = useState<'projects' | 'ai' | 'inbox' | 'docs' | 'pulse' | 'mail' | 'settings'>('projects');
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [activeNav, setActiveNav] = useState('Your work');
    const [workspaceExpanded, setWorkspaceExpanded] = useState(true);
    const [projectsExpanded, setProjectsExpanded] = useState(true);
    const [activeTab, setActiveTab] = useState<DashboardTab>(defaultTab);
    const [timeframe, setTimeframe] = useState<TimeframeKey>('7d');
    const [selectedStage, setSelectedStage] = useState<WorkloadStageKey | null>(null);
    const [cycleMode, setCycleMode] = useState<'current' | 'previous'>('current');
    const [perfProject, setPerfProject] = useState<string>('Kestrel Core');
    const [hoveredMemberId, setHoveredMemberId] = useState<string | null>(null);
    const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
    const [showAllActivities, setShowAllActivities] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [commandOpen, setCommandOpen] = useState(false);
    const [inviteOpen, setInviteOpen] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [dmOpen, setDmOpen] = useState(false);
    const [dmText, setDmText] = useState('');
    const [activities, setActivities] = useState<ActivityItem[]>(INITIAL_ACTIVITIES);
    const [composerOpen, setComposerOpen] = useState(false);
    const [newItemTitle, setNewItemTitle] = useState('');
    const [extraCreatedCount, setExtraCreatedCount] = useState(0);
    const [recapState, setRecapState] = useState<'idle' | 'generated' | 'dismissed'>('idle');
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
      setActiveTab(defaultTab);
    }, [defaultTab]);

    const triggerToast = useCallback((msg: string) => {
      setToastMessage(msg);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToastMessage(null), 2400);
    }, []);

    useEffect(() => {
      return () => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      };
    }, []);

    useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          setCommandOpen((open) => !open);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    const clampedProgress = Math.max(0, Math.min(100, Math.round(sprintProgress)));
    const safeCapacity = Math.max(40, Math.round(teamCapacityHours));

    const capacitySplit = useMemo(() => {
      const loggedPct = cycleMode === 'current' ? 50 : 72;
      const plannedPct = cycleMode === 'current' ? 30 : 18;
      const freePct = 100 - loggedPct - plannedPct;
      const total = cycleMode === 'current' ? safeCapacity : Math.round(safeCapacity * 0.92);
      return {
        subtitle: cycleMode === 'current' ? `${sprintLabel} · 6 days left` : 'Sprint 13 · Completed',
        total,
        loggedPct,
        plannedPct,
        freePct,
        loggedHrs: Math.round((total * loggedPct) / 100),
        plannedHrs: Math.round((total * plannedPct) / 100),
        freeHrs: Math.round((total * freePct) / 100),
      };
    }, [cycleMode, safeCapacity, sprintLabel]);

    const currentTimeframe = TIMEFRAME_DATA[timeframe];
    const perfMembers = TEAM_PERFORMANCE_BY_PROJECT[perfProject] ?? TEAM_PERFORMANCE_BY_PROJECT['Kestrel Core'];

    const filteredActivities = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      return activities.filter((item) => {
        if (activityFilter === 'mentions' && item.category !== 'mentions') return false;
        if (activityFilter === 'comments' && item.category !== 'comments') return false;
        if (activeTab === 'assigned' && item.badgeLabel !== 'Assigned') return false;
        if (activeTab === 'created' && item.actor !== 'You') return false;
        if (activeTab === 'subscribed' && item.badgeLabel !== 'At risk' && item.badgeLabel !== 'Comment') return false;
        if (q) {
          const hay = `${item.actor} ${item.actionText} ${item.targetHighlight ?? ''} ${item.issueKey ?? ''} ${item.issueTitle} ${item.project}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }, [activities, activityFilter, activeTab, searchQuery]);

    const visibleActivities = showAllActivities ? filteredActivities : filteredActivities.slice(0, 4);

    const handleAddWorkItem = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = newItemTitle.trim();
      if (!trimmed) return;
      const nextNum = 45 + extraCreatedCount;
      const created: ActivityItem = {
        id: `act-new-${nextNum}`,
        actor: 'You',
        actorInitials: 'RZ',
        avatarUrl: userAvatarUrl,
        avatarTone: 'slate',
        actionText: 'created',
        issueKey: `KST-${nextNum}`,
        issueTitle: trimmed,
        timestamp: 'Just now',
        project: projectName,
        badgeLabel: 'Assigned',
        badgeTone: 'blue',
        category: 'general',
      };
      setActivities((prev) => [created, ...prev]);
      setExtraCreatedCount((n) => n + 1);
      setNewItemTitle('');
      setComposerOpen(false);
      triggerToast(`Created KST-${nextNum}`);
    };

    const handleSendInvite = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = inviteEmail.trim();
      if (!trimmed) return;
      setInviteEmail('');
      setInviteOpen(false);
      triggerToast(`Invitation sent to ${trimmed}`);
    };

    const handleSendDm = (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = dmText.trim();
      if (!trimmed) return;
      setDmText('');
      setDmOpen(false);
      triggerToast(`Message sent to ${userHandle}`);
    };

    const handleShare = async (label: string) => {
      const ok = await safeCopyToClipboard(`https://${workspaceName.toLowerCase()}.app/dashboard`);
      triggerToast(ok ? `${label} link copied` : `${label} ready to share`);
    };

    const handleExport = async () => {
      const summary = `${workspaceName} · ${sprintLabel} (${clampedProgress}% complete, ${safeCapacity}h capacity)`;
      await safeCopyToClipboard(summary);
      triggerToast('Sprint summary copied for export');
    };

    const userInitials = useMemo(() => {
      const parts = userName.trim().split(/\s+/);
      return parts.length >= 2 ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase() : userName.slice(0, 2).toUpperCase();
    }, [userName]);

    const resolvedThemeStyle: React.CSSProperties =
      theme === 'light'
        ? { ...LIGHT_VARS, ...style }
        : theme === 'dark'
        ? { ...DARK_VARS, ...style }
        : {
            ['--dash-rail-bg' as string]: 'hsl(var(--muted))',
            ['--dash-surface-subtle' as string]: 'hsl(var(--muted))',
            ['--dash-hatch' as string]: 'rgba(128, 128, 140, 0.13)',
            ['--dash-dot' as string]: 'rgba(128, 128, 140, 0.15)',
            ['--dash-tick' as string]: 'rgba(128, 128, 140, 0.26)',
            ['--dash-bar-muted' as string]: 'hsl(var(--secondary))',
            ['--dash-bar-muted-text' as string]: 'hsl(var(--secondary-foreground))',
            ['--dash-card-shadow' as string]: '0 1px 2px rgba(0, 0, 0, 0.06)',
            ...style,
          };

    const portalSurfaceClass = cn(
      'rounded-xl border border-border bg-popover text-popover-foreground shadow-lg font-sans antialiased',
      theme === 'dark' ? 'dark' : ''
    );

    const hatchBg: React.CSSProperties = {
      backgroundImage:
        'repeating-linear-gradient(-45deg, var(--dash-hatch) 0px, var(--dash-hatch) 1.5px, transparent 1.5px, transparent 6px)',
    };

    const tickTrackBg: React.CSSProperties = {
      backgroundImage:
        'repeating-linear-gradient(90deg, var(--dash-tick) 0px, var(--dash-tick) 1.5px, transparent 1.5px, transparent 5px)',
    };

    const tabs: Array<{ id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'summary', label: 'Summary', icon: CircleDot },
      { id: 'assigned', label: 'Assigned', icon: FileText },
      { id: 'created', label: 'Created', icon: Pencil },
      { id: 'subscribed', label: 'Subscribed', icon: Bookmark },
      { id: 'activity', label: 'Activity', icon: Activity },
    ];

    const projectChildren = [
      { label: 'Overview', icon: PieChart, color: 'text-orange-500' },
      { label: 'Work items', icon: CheckCircle2, color: 'text-emerald-500', count: 15 + extraCreatedCount },
      { label: 'Cycles', icon: CircleDot, color: 'text-rose-500' },
      { label: 'Modules', icon: Network, color: 'text-blue-500' },
      { label: 'Views', icon: Eye, color: 'text-emerald-600' },
      { label: 'Pages', icon: FileText, color: 'text-rose-600' },
      { label: 'Intake', icon: Flame, color: 'text-sky-500' },
    ];

    const badgeToneClasses: Record<ActivityItem['badgeTone'], string> = {
      blue: themed(theme, 'bg-blue-50 text-blue-600', 'bg-blue-950 text-blue-300', 'dark:bg-blue-950 dark:text-blue-300'),
      neutral: 'bg-muted text-muted-foreground',
      green: themed(
        theme,
        'bg-emerald-50 text-emerald-700',
        'bg-emerald-950 text-emerald-300',
        'dark:bg-emerald-950 dark:text-emerald-300'
      ),
      red: themed(theme, 'bg-rose-50 text-rose-600', 'bg-rose-950 text-rose-300', 'dark:bg-rose-950 dark:text-rose-300'),
    };

    const badgeDotClasses: Record<ActivityItem['badgeTone'], string> = {
      blue: 'bg-blue-500',
      neutral: 'bg-muted-foreground',
      green: 'bg-emerald-500',
      red: 'bg-rose-500',
    };

    const barToneStyles: Record<TeamPerformanceMember['barTone'], { background: string; color: string }> = {
      green: { background: 'linear-gradient(180deg, #22C55E 0%, #16A34A 100%)', color: '#FFFFFF' },
      orange: { background: 'linear-gradient(180deg, #FB923C 0%, #F59E0B 100%)', color: '#FFFFFF' },
      blue: { background: 'linear-gradient(180deg, #3B82F6 0%, #2563EB 100%)', color: '#FFFFFF' },
      muted: { background: 'var(--dash-bar-muted)', color: 'var(--dash-bar-muted-text)' },
    };

    const transitionFast = prefersReducedMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 420, damping: 34 };

    return (
      <Tooltip.Provider delayDuration={180}>
        <div
          ref={ref}
          data-theme={theme}
          style={resolvedThemeStyle}
          className={cn(
            'relative flex w-full overflow-hidden rounded-[20px] border border-border bg-background text-foreground shadow-md font-sans antialiased',
            theme === 'dark' ? 'dark' : '',
            className
          )}
          {...rest}
        >
          {/* Far-left Icon Rail */}
          {showIconRail && (
            <aside
              aria-label="Primary application navigation"
              style={{ backgroundColor: 'var(--dash-rail-bg)' }}
              className="hidden sm:flex w-[52px] shrink-0 flex-col items-center justify-between border-r border-border py-3"
            >
              <div className="flex flex-col items-center gap-3">
                <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveNav('Your work');
                        setActiveTab('summary');
                      }}
                      aria-label={`${workspaceName} Home`}
                      className="rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <BrandMark />
                    </button>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content
                      side="right"
                      sideOffset={8}
                      style={resolvedThemeStyle}
                      className={cn(portalSurfaceClass, 'z-50 px-2.5 py-1 text-[11px] font-medium')}
                    >
                      {workspaceName} Workspace
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>

                <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <button
                      type="button"
                      onClick={() => setActiveRail('projects')}
                      aria-label="Projects"
                      aria-pressed={activeRail === 'projects'}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        activeRail === 'projects'
                          ? 'bg-card shadow-sm border border-border'
                          : 'text-muted-foreground hover:bg-card hover:text-foreground'
                      )}
                    >
                      <BlueFolderGlyph uid={uid} />
                    </button>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content
                      side="right"
                      sideOffset={8}
                      style={resolvedThemeStyle}
                      className={cn(portalSurfaceClass, 'z-50 px-2.5 py-1 text-[11px] font-medium')}
                    >
                      Projects
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>

                <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <button
                      type="button"
                      onClick={() => triggerToast(`Signed in as ${userName}`)}
                      aria-label={`Profile ${userName}`}
                      className="rounded-full ring-2 ring-card shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <RichAvatar
                        initials={userInitials}
                        src={userAvatarUrl}
                        alt={userName}
                        tone="blue"
                        size="sm"
                        theme={theme}
                      />
                    </button>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content
                      side="right"
                      sideOffset={8}
                      style={resolvedThemeStyle}
                      className={cn(portalSurfaceClass, 'z-50 px-2.5 py-1 text-[11px] font-medium')}
                    >
                      {userName}
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>

                <div className="h-px w-4 bg-border" />

                {(
                  [
                    { id: 'ai', icon: Sparkles, label: 'AI Assistant' },
                    { id: 'inbox', icon: Inbox, label: 'Inbox' },
                    { id: 'docs', icon: BookOpen, label: 'Docs' },
                    { id: 'pulse', icon: Flame, label: 'Sprints' },
                    { id: 'mail', icon: Mail, label: 'Messages' },
                    { id: 'settings', icon: Hexagon, label: 'Workspace settings' },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <Tooltip.Root key={id}>
                    <Tooltip.Trigger asChild>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveRail(id);
                          triggerToast(`${label} selected`);
                        }}
                        aria-label={label}
                        aria-pressed={activeRail === id}
                        className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          activeRail === id
                            ? 'bg-card text-foreground shadow-xs border border-border'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <Icon className="h-[17px] w-[17px]" />
                      </button>
                    </Tooltip.Trigger>
                    <Tooltip.Portal>
                      <Tooltip.Content
                        side="right"
                        sideOffset={8}
                        style={resolvedThemeStyle}
                        className={cn(portalSurfaceClass, 'z-50 px-2.5 py-1 text-[11px] font-medium')}
                      >
                        {label}
                      </Tooltip.Content>
                    </Tooltip.Portal>
                  </Tooltip.Root>
                ))}
              </div>

              <div className="flex flex-col items-center gap-2.5 pt-4">
                <button
                  type="button"
                  onClick={() => triggerToast('Help center opened')}
                  aria-label="Help"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <HelpCircle className="h-[17px] w-[17px]" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerToast('2 unread notifications')}
                  aria-label="Notifications"
                  className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Bell className="h-[17px] w-[17px]" />
                  <span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500" />
                </button>
                <button
                  type="button"
                  onClick={() => triggerToast('Quick launch ready')}
                  aria-label="Releases"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Rocket className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  aria-label="Command launcher"
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <TargetSwitcherGlyph />
                </button>
              </div>
            </aside>
          )}

          {/* Right Shell (Header + 3 Columns) */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Global Top Bar */}
            <header className="flex h-[54px] shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4">
              <div className="flex items-center gap-2 text-[13px]">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((v) => !v)}
                  aria-label="Toggle sidebar"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
                >
                  <PanelLeft className="h-4 w-4" />
                </button>
                <span className="text-muted-foreground font-medium">{workspaceName}</span>
                <span className="text-muted-foreground opacity-50">/</span>
                <span className="font-semibold text-foreground">Dashboard</span>
              </div>

              {/* Search trigger / live input */}
              <div className="relative hidden max-w-[340px] flex-1 md:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks, docs, people"
                  aria-label="Search tasks, docs, people"
                  className="h-8 w-full rounded-lg border border-border bg-muted pl-8 pr-12 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  aria-label="Open command palette"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground shadow-2xs hover:text-foreground"
                >
                  ⌘K
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExport}
                  style={{ boxShadow: 'var(--dash-card-shadow)' }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="hidden sm:inline">Export</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShare('Dashboard')}
                  style={{ boxShadow: 'var(--dash-card-shadow)' }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="hidden sm:inline">Share</span>
                </button>

                <Popover.Root open={inviteOpen} onOpenChange={setInviteOpen}>
                  <Popover.Trigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Invite</span>
                    </button>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Content
                      align="end"
                      sideOffset={8}
                      style={resolvedThemeStyle}
                      className={cn(portalSurfaceClass, 'z-50 w-72 p-3')}
                    >
                      <form onSubmit={handleSendInvite} className="space-y-2.5">
                        <div className="text-xs font-semibold text-foreground">Invite to {workspaceName}</div>
                        <input
                          type="email"
                          required
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder="teammate@company.com"
                          className="h-8 w-full rounded-lg border border-border bg-muted px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInviteOpen(false)}
                            className="h-7 rounded-md px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
                          >
                            <Send className="h-3 w-3" />
                            <span>Send invite</span>
                          </button>
                        </div>
                      </form>
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>
              </div>
            </header>

            {/* Main 3-Column Body */}
            <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
              {/* Secondary Project Sidebar */}
              {sidebarOpen && (
                <nav
                  aria-label="Project navigation"
                  className="flex w-full shrink-0 flex-col justify-between border-b border-border bg-background p-3.5 lg:w-[216px] lg:border-b-0 lg:border-r"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-[13px] font-semibold text-foreground">Projects</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => triggerToast('Project filters active')}
                          aria-label="Filter projects"
                          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Filter className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSidebarOpen(false)}
                          aria-label="Collapse sidebar"
                          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <PanelLeft className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setComposerOpen((v) => !v)}
                        style={{ boxShadow: 'var(--dash-card-shadow)' }}
                        className="flex h-8 w-full items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>New work item</span>
                      </button>

                      <AnimatePresence initial={false}>
                        {composerOpen && (
                          <motion.form
                            onSubmit={handleAddWorkItem}
                            initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                            className="mt-2 overflow-hidden"
                          >
                            <div className="rounded-lg border border-border bg-muted p-2">
                              <input
                                type="text"
                                value={newItemTitle}
                                onChange={(e) => setNewItemTitle(e.target.value)}
                                placeholder="Work item title..."
                                aria-label="Work item title"
                                className="w-full rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                autoFocus
                              />
                              <div className="mt-1.5 flex justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => setComposerOpen(false)}
                                  className="rounded px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="rounded bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground"
                                >
                                  Add
                                </button>
                              </div>
                            </div>
                          </motion.form>
                        )}
                      </AnimatePresence>
                    </div>

                    <ul className="space-y-0.5">
                      {[
                        { label: 'Home', icon: Home },
                        { label: 'Drafts', icon: FileText, count: 3 },
                        { label: 'Your work', icon: User, count: 12 + extraCreatedCount },
                        { label: 'Stickies', icon: Edit3, count: 3 },
                      ].map(({ label, icon: Icon, count }) => {
                        const active = activeNav === label;
                        return (
                          <li key={label}>
                            <button
                              type="button"
                              onClick={() => setActiveNav(label)}
                              className={cn(
                                'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                active
                                  ? 'bg-muted font-semibold text-foreground'
                                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                              )}
                            >
                              <span className="flex items-center gap-2.5">
                                <Icon className={cn('h-3.5 w-3.5', active && 'fill-current')} />
                                <span>{label}</span>
                              </span>
                              {typeof count === 'number' && (
                                <span
                                  className={cn(
                                    'text-[11px] tabular-nums',
                                    active ? 'font-semibold text-foreground' : 'text-muted-foreground'
                                  )}
                                >
                                  {count}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    {/* WORKSPACE Collapsible */}
                    <Collapsible.Root open={workspaceExpanded} onOpenChange={setWorkspaceExpanded}>
                      <Collapsible.Trigger asChild>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
                        >
                          <span>Workspace</span>
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-muted">
                            <ChevronDown
                              className={cn('h-3 w-3 transition-transform', !workspaceExpanded && '-rotate-90')}
                            />
                          </span>
                        </button>
                      </Collapsible.Trigger>
                      <Collapsible.Content>
                        <ul className="mt-1 space-y-0.5">
                          {[
                            { label: 'Projects', icon: Folder },
                            { label: 'More', icon: MoreHorizontal },
                          ].map(({ label, icon: Icon }) => (
                            <li key={label}>
                              <button
                                type="button"
                                onClick={() => setActiveNav(label)}
                                className={cn(
                                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs',
                                  activeNav === label
                                    ? 'bg-muted font-semibold text-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                )}
                              >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{label}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </Collapsible.Content>
                    </Collapsible.Root>

                    {/* PROJECTS Collapsible Tree with Curved Connectors */}
                    <Collapsible.Root open={projectsExpanded} onOpenChange={setProjectsExpanded}>
                      <Collapsible.Trigger asChild>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
                        >
                          <span>Projects</span>
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-muted">
                            <ChevronDown
                              className={cn('h-3 w-3 transition-transform', !projectsExpanded && '-rotate-90')}
                            />
                          </span>
                        </button>
                      </Collapsible.Trigger>
                      <Collapsible.Content>
                        <div className="mt-1">
                          <div className="flex items-center justify-between px-2 py-1 text-xs font-semibold text-foreground">
                            <span className="flex items-center gap-2">
                              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                                <path
                                  d="M8 2.2L13.5 12.6C13.8 13.1 13.4 13.8 12.8 13.8H3.2C2.6 13.8 2.2 13.1 2.5 12.6L8 2.2Z"
                                  stroke="currentColor"
                                  strokeWidth="1.7"
                                  fill="none"
                                />
                                <path d="M4.2 10.6H11.8L13 13.2H3L4.2 10.6Z" fill="currentColor" />
                              </svg>
                              <span>{projectName}</span>
                            </span>
                            <span className="text-[11px] font-normal tabular-nums text-muted-foreground">3</span>
                          </div>

                          <ul className="relative ml-3.5 mt-1 space-y-0.5 border-l border-border pl-2">
                            {projectChildren.map(({ label, icon: Icon, color, count }) => (
                              <li key={label} className="relative">
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute -left-2 top-1/2 h-2.5 w-2 -translate-y-full rounded-bl-md border-b border-l border-border"
                                />
                                <button
                                  type="button"
                                  onClick={() => setActiveNav(label)}
                                  className={cn(
                                    'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs',
                                    activeNav === label
                                      ? 'bg-muted font-medium text-foreground'
                                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                  )}
                                >
                                  <span className="flex items-center gap-2">
                                    <Icon className={cn('h-3.5 w-3.5', color)} />
                                    <span>{label}</span>
                                  </span>
                                  {typeof count === 'number' && (
                                    <span className="text-[11px] tabular-nums text-muted-foreground">{count}</span>
                                  )}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </Collapsible.Content>
                    </Collapsible.Root>
                  </div>

                  {/* Bottom TRY & Trial Card */}
                  <div className="mt-6 space-y-3">
                    <div>
                      <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Try
                      </div>
                      <ul className="space-y-0.5">
                        <li>
                          <button
                            type="button"
                            onClick={() => triggerToast('GitHub integration settings')}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                          >
                            <GitHubIcon className="h-3.5 w-3.5 text-foreground" />
                            <span>Connect GitHub</span>
                          </button>
                        </li>
                        <li>
                          <button
                            type="button"
                            onClick={() => triggerToast('Slack integration settings')}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                          >
                            <ChatChannelsIcon className="h-3.5 w-3.5" />
                            <span>Connect Slack</span>
                          </button>
                        </li>
                        <li>
                          <button
                            type="button"
                            onClick={() => setRecapState('generated')}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>Try {workspaceName} AI</span>
                          </button>
                        </li>
                      </ul>
                    </div>

                    <div
                      style={{ backgroundColor: 'var(--dash-surface-subtle)', boxShadow: 'var(--dash-card-shadow)' }}
                      className="rounded-xl border border-border p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                          <Zap className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                          <span>Ends in 7 days</span>
                        </span>
                        <span className="rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          Free
                        </span>
                      </div>
                      <div className="my-2.5 h-1.5 w-full overflow-hidden rounded-full bg-border">
                        <div className="h-full w-1/3 rounded-full bg-blue-500" />
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Local time</span>
                        <button
                          type="button"
                          onClick={() => triggerToast('Upgrade plans opened')}
                          className={cn(
                            'font-medium hover:underline',
                            themed(theme, 'text-blue-600', 'text-blue-400', 'dark:text-blue-400')
                          )}
                        >
                          Upgrade
                        </button>
                      </div>
                    </div>
                  </div>
                </nav>
              )}

              {/* Center Main Workspace */}
              <main className="flex min-w-0 flex-1 flex-col bg-background">
                {/* Sub-header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
                  <div className="flex items-center gap-2">
                    {!sidebarOpen && (
                      <button
                        type="button"
                        onClick={() => setSidebarOpen(true)}
                        aria-label="Expand sidebar"
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <PanelLeft className="h-4 w-4" />
                      </button>
                    )}
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <h1 className="text-[13px] font-semibold text-foreground">{activeNav}</h1>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs">
                    <span className="hidden items-center gap-1.5 text-muted-foreground sm:inline-flex">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Updated just now</span>
                    </span>
                    <div className="flex -space-x-1.5">
                      <span className="rounded-full ring-2 ring-background">
                        <RichAvatar initials="RZ" src={userAvatarUrl} alt={userName} tone="blue" size="xs" theme={theme} />
                      </span>
                      <span className="rounded-full ring-2 ring-background">
                        <RichAvatar initials="SM" src={AVATAR_SARA} alt="Sara M." tone="violet" size="xs" theme={theme} />
                      </span>
                      <span className="rounded-full ring-2 ring-background">
                        <RichAvatar initials="BK" src={AVATAR_BEN} alt="Ben K." tone="amber" size="xs" theme={theme} />
                      </span>
                    </div>
                    <span
                      style={{ boxShadow: 'var(--dash-card-shadow)' }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                      <span>Live</span>
                    </span>
                  </div>
                </div>

                {/* Tabs Bar */}
                <div
                  role="tablist"
                  aria-label="Work views"
                  className="flex items-center gap-5 overflow-x-auto border-b border-border px-5"
                >
                  {tabs.map(({ id, label, icon: Icon }) => {
                    const isActive = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(id)}
                        className={cn(
                          'relative flex shrink-0 items-center gap-1.5 py-2.5 text-xs focus-visible:outline-none',
                          isActive ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                        {isActive && (
                          <motion.span
                            layoutId={`tab-underline-${uid}`}
                            transition={transitionFast}
                            className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-foreground"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 space-y-5 p-5">
                  {/* Overview KPI Row */}
                  <section aria-labelledby={`overview-heading-${uid}`}>
                    <div className="mb-3 flex items-center justify-between">
                      <h2 id={`overview-heading-${uid}`} className="text-[13px] font-semibold text-foreground">
                        Overview
                      </h2>

                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                          <button
                            type="button"
                            style={{ boxShadow: 'var(--dash-card-shadow)' }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span>{currentTimeframe.label}</span>
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content
                            align="end"
                            sideOffset={6}
                            style={resolvedThemeStyle}
                            className={cn(portalSurfaceClass, 'z-50 min-w-[140px] p-1')}
                          >
                            {(['7d', '14d', '30d'] as const).map((key) => (
                              <DropdownMenu.Item
                                key={key}
                                onSelect={() => setTimeframe(key)}
                                className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs outline-none hover:bg-muted focus:bg-muted"
                              >
                                <span>{TIMEFRAME_DATA[key].label}</span>
                                {timeframe === key && <Check className="h-3.5 w-3.5 text-foreground" />}
                              </DropdownMenu.Item>
                            ))}
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                      {[
                        {
                          label: 'Work items created',
                          tip: 'Total issues and tasks authored by you during the selected window.',
                          value: currentTimeframe.created + extraCreatedCount,
                          delta: currentTimeframe.createdDelta,
                          suffix: 'this week',
                          icon: FileText,
                          iconColor: 'text-blue-600 fill-blue-600',
                        },
                        {
                          label: 'Work items assigned',
                          tip: 'Active sprint work items currently assigned to your queue.',
                          value: currentTimeframe.assigned,
                          delta: currentTimeframe.assignedDelta,
                          suffix: 'due today',
                          icon: Briefcase,
                          iconColor: 'text-rose-500 fill-rose-500',
                        },
                        {
                          label: 'Work items subscribed',
                          tip: 'Issues you follow for status updates, reviews, and mentions.',
                          value: currentTimeframe.subscribed,
                          delta: currentTimeframe.subscribedDelta,
                          suffix: 'new',
                          icon: Users,
                          iconColor: 'text-violet-500 fill-violet-500',
                        },
                      ].map((kpi) => {
                        const KpiIcon = kpi.icon;
                        const dotId = `dot-${uid}-${kpi.label.replace(/\s+/g, '')}`;
                        return (
                          <div
                            key={kpi.label}
                            style={{ boxShadow: 'var(--dash-card-shadow)' }}
                            className="relative overflow-hidden rounded-xl border border-border bg-card p-4"
                          >
                            <svg
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-y-0 right-0 h-full w-32"
                              style={{
                                maskImage: 'radial-gradient(circle at 82% 45%, black 0%, transparent 74%)',
                                WebkitMaskImage: 'radial-gradient(circle at 82% 45%, black 0%, transparent 74%)',
                              }}
                            >
                              <defs>
                                <pattern id={dotId} width="6.5" height="6.5" patternUnits="userSpaceOnUse">
                                  <circle cx="1.5" cy="1.5" r="1" fill="var(--dash-dot)" />
                                </pattern>
                              </defs>
                              <rect width="100%" height="100%" fill={`url(#${dotId})`} />
                            </svg>

                            <div className="relative flex items-start justify-between">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                                <span>{kpi.label}</span>
                                <Tooltip.Root>
                                  <Tooltip.Trigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`About ${kpi.label}`}
                                      className="inline-flex text-muted-foreground opacity-70 hover:opacity-100 focus-visible:outline-none"
                                    >
                                      <Info className="h-3 w-3" />
                                    </button>
                                  </Tooltip.Trigger>
                                  <Tooltip.Portal>
                                    <Tooltip.Content
                                      side="top"
                                      sideOffset={6}
                                      style={resolvedThemeStyle}
                                      className={cn(portalSurfaceClass, 'z-50 max-w-[200px] px-2.5 py-1.5 text-[11px]')}
                                    >
                                      {kpi.tip}
                                    </Tooltip.Content>
                                  </Tooltip.Portal>
                                </Tooltip.Root>
                              </span>
                              <KpiIcon className={cn('h-4 w-4 shrink-0', kpi.iconColor)} />
                            </div>

                            <div className="relative mt-3 text-[28px] leading-none font-semibold tracking-tight text-foreground tabular-nums">
                              {kpi.value}
                            </div>

                            <div className="relative mt-2.5 flex items-center gap-1.5 text-[11px]">
                              <span
                                className={cn(
                                  'inline-flex h-4 w-4 items-center justify-center rounded-full',
                                  themed(
                                    theme,
                                    'bg-emerald-100 text-emerald-700',
                                    'bg-emerald-950 text-emerald-300',
                                    'dark:bg-emerald-950 dark:text-emerald-300'
                                  )
                                )}
                              >
                                <ArrowUpRight className="h-2.5 w-2.5 stroke-[2.5]" />
                              </span>
                              <span
                                className={cn(
                                  'font-semibold tabular-nums',
                                  themed(theme, 'text-emerald-600', 'text-emerald-400', 'dark:text-emerald-400')
                                )}
                              >
                                {kpi.delta}
                              </span>
                              <span className="text-muted-foreground">{kpi.suffix}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Workload Strip */}
                  <section aria-labelledby={`workload-heading-${uid}`}>
                    <div className="mb-2.5 flex items-center justify-between">
                      <h2 id={`workload-heading-${uid}`} className="text-[13px] font-semibold text-foreground">
                        Workload
                      </h2>
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                        <Cloud className="h-3.5 w-3.5" />
                        <span>{12 + extraCreatedCount} open items</span>
                      </span>
                    </div>

                    <div
                      style={{ boxShadow: 'var(--dash-card-shadow)' }}
                      className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x"
                    >
                      {WORKLOAD_STAGES.map((stage) => {
                        const isSelected = selectedStage === stage.key;
                        return (
                          <button
                            key={stage.key}
                            type="button"
                            onClick={() => setSelectedStage((prev) => (prev === stage.key ? null : stage.key))}
                            className={cn(
                              'flex items-center justify-between gap-2 px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                              isSelected ? 'bg-muted' : 'hover:bg-muted'
                            )}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <SegmentedRing
                                value={stage.count}
                                activeSegments={stage.activeSegments}
                                color={stage.ringColor}
                              />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-foreground">{stage.label}</div>
                                <div className="truncate text-[10px] text-muted-foreground">{stage.due}</div>
                              </div>
                            </div>
                            <div className="flex shrink-0 -space-x-1">
                              {stage.members.map((m, idx) => (
                                <span key={`${stage.key}-${idx}`} className="rounded-full ring-2 ring-card">
                                  <RichAvatar initials={m.initial} tone={m.tone} size="xs" theme={theme} />
                                </span>
                              ))}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Analytics Grid: Cycle Capacity & Team Performance */}
                  <section className="grid grid-cols-1 gap-3.5 xl:grid-cols-2" aria-label="Sprint analytics">
                    {/* Cycle Capacity Card */}
                    <div
                      style={{ boxShadow: 'var(--dash-card-shadow)' }}
                      className="flex flex-col justify-between rounded-xl border border-border bg-card p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-[13px] font-semibold text-foreground">Cycle capacity</h3>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{capacitySplit.subtitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCycleMode((m) => (m === 'current' ? 'previous' : 'current'))}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span>{cycleMode === 'current' ? 'This cycle' : 'Last cycle'}</span>
                        </button>
                      </div>

                      <div className="mt-4 flex items-baseline gap-2">
                        <span className="text-[32px] leading-none font-semibold tracking-tight text-foreground tabular-nums">
                          {capacitySplit.total}h
                        </span>
                        <span className="text-xs text-muted-foreground">Team capacity</span>
                      </div>

                      <div className="mt-6">
                        {/* Proportional Guide Labels + Vertical Hairlines */}
                        <div className="flex w-full text-[11px] tabular-nums">
                          <div
                            style={{ width: `${capacitySplit.loggedPct}%` }}
                            className="border-l border-border pl-1.5 pb-16"
                          >
                            <span className="font-semibold text-foreground">{capacitySplit.loggedPct}%</span>{' '}
                            <span className="text-muted-foreground">{capacitySplit.loggedHrs}h</span>
                          </div>
                          <div
                            style={{ width: `${capacitySplit.plannedPct}%` }}
                            className="border-l border-border pl-1.5 pb-16"
                          >
                            <span className="font-semibold text-foreground">{capacitySplit.plannedPct}%</span>{' '}
                            <span className="text-muted-foreground">{capacitySplit.plannedHrs}h</span>
                          </div>
                          <div
                            style={{ width: `${capacitySplit.freePct}%` }}
                            className="border-l border-border pl-1.5 pb-16"
                          >
                            <span className="font-semibold text-foreground">{capacitySplit.freePct}%</span>{' '}
                            <span className="text-muted-foreground">{capacitySplit.freeHrs}h</span>
                          </div>
                        </div>

                        {/* Segmented Capacity Bar over Hatched Rail */}
                        <div className="relative flex h-5 w-full items-center gap-1 rounded-md px-0.5" style={hatchBg}>
                          <Tooltip.Root>
                            <Tooltip.Trigger asChild>
                              <motion.div
                                initial={false}
                                animate={{ width: `${capacitySplit.loggedPct}%` }}
                                transition={transitionFast}
                                className="h-2.5 cursor-pointer rounded-full bg-blue-500 shadow-2xs"
                              />
                            </Tooltip.Trigger>
                            <Tooltip.Portal>
                              <Tooltip.Content
                                side="top"
                                sideOffset={6}
                                style={resolvedThemeStyle}
                                className={cn(portalSurfaceClass, 'z-50 px-2.5 py-1 text-[11px] tabular-nums')}
                              >
                                Logged: {capacitySplit.loggedHrs}h ({capacitySplit.loggedPct}%)
                              </Tooltip.Content>
                            </Tooltip.Portal>
                          </Tooltip.Root>

                          <Tooltip.Root>
                            <Tooltip.Trigger asChild>
                              <motion.div
                                initial={false}
                                animate={{ width: `${capacitySplit.plannedPct}%` }}
                                transition={transitionFast}
                                className="h-2.5 cursor-pointer rounded-full bg-orange-500 shadow-2xs"
                              />
                            </Tooltip.Trigger>
                            <Tooltip.Portal>
                              <Tooltip.Content
                                side="top"
                                sideOffset={6}
                                style={resolvedThemeStyle}
                                className={cn(portalSurfaceClass, 'z-50 px-2.5 py-1 text-[11px] tabular-nums')}
                              >
                                Planned: {capacitySplit.plannedHrs}h ({capacitySplit.plannedPct}%)
                              </Tooltip.Content>
                            </Tooltip.Portal>
                          </Tooltip.Root>

                          <Tooltip.Root>
                            <Tooltip.Trigger asChild>
                              <div className="h-2.5 flex-1 cursor-pointer rounded-full" />
                            </Tooltip.Trigger>
                            <Tooltip.Portal>
                              <Tooltip.Content
                                side="top"
                                sideOffset={6}
                                style={resolvedThemeStyle}
                                className={cn(portalSurfaceClass, 'z-50 px-2.5 py-1 text-[11px] tabular-nums')}
                              >
                                Free capacity: {capacitySplit.freeHrs}h ({capacitySplit.freePct}%)
                              </Tooltip.Content>
                            </Tooltip.Portal>
                          </Tooltip.Root>
                        </div>

                        {/* Legend */}
                        <div className="mt-3.5 flex items-center gap-4 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-blue-500" />
                            <span>Logged</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-orange-500" />
                            <span>Planned</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-border" />
                            <span>Free</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Team Performance Card */}
                    <div
                      style={{ boxShadow: 'var(--dash-card-shadow)' }}
                      className="flex flex-col justify-between rounded-xl border border-border bg-card p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-[13px] font-semibold text-foreground">Team performance</h3>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">Items completed vs. assigned</p>
                        </div>

                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <button
                              type="button"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span>{perfProject}</span>
                              <ChevronDown className="h-3 w-3 text-muted-foreground" />
                            </button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content
                              align="end"
                              sideOffset={6}
                              style={resolvedThemeStyle}
                              className={cn(portalSurfaceClass, 'z-50 min-w-[150px] p-1')}
                            >
                              {Object.keys(TEAM_PERFORMANCE_BY_PROJECT).map((name) => (
                                <DropdownMenu.Item
                                  key={name}
                                  onSelect={() => setPerfProject(name)}
                                  className="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-xs outline-none hover:bg-muted focus:bg-muted"
                                >
                                  <span>{name}</span>
                                  {perfProject === name && <Check className="h-3.5 w-3.5 text-foreground" />}
                                </DropdownMenu.Item>
                              ))}
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                      </div>

                      {/* Vertical Bar Chart */}
                      <div className="mt-5">
                        <div className="relative h-44">
                          {/* Target 70% dashed line */}
                          <div
                            className="pointer-events-none absolute inset-x-0 z-10 flex items-center justify-end border-t border-dashed border-muted-foreground opacity-65"
                            style={{ bottom: '70%' }}
                          >
                            <span className="-mt-3 mr-1 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground shadow-2xs">
                              Target 70%
                            </span>
                          </div>

                          <div className="grid h-full grid-cols-4 gap-2.5">
                            {perfMembers.map((member) => {
                              const tone = barToneStyles[member.barTone];
                              const showBadge =
                                hoveredMemberId === member.id || (hoveredMemberId === null && member.id === 'priya');

                              return (
                                <Tooltip.Root key={member.id}>
                                  <Tooltip.Trigger asChild>
                                    <div
                                      onMouseEnter={() => setHoveredMemberId(member.id)}
                                      onMouseLeave={() => setHoveredMemberId(null)}
                                      className="relative flex h-full w-full cursor-pointer items-end overflow-visible rounded-[10px]"
                                      style={hatchBg}
                                    >
                                      <motion.div
                                        initial={false}
                                        animate={{ height: `${member.percentage}%` }}
                                        transition={transitionFast}
                                        style={{ background: tone.background, color: tone.color }}
                                        className="relative flex w-full items-end rounded-[10px] px-2.5 py-2 shadow-2xs"
                                      >
                                        {showBadge && member.delta && (
                                          <span className="absolute -top-8 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
                                            <span className="whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground shadow-sm tabular-nums">
                                              {member.delta}
                                            </span>
                                            <span className="-mt-1 h-1.5 w-1.5 rotate-45 bg-primary" />
                                          </span>
                                        )}
                                        <span className="text-[11px] font-semibold tabular-nums">
                                          {member.percentage}%
                                        </span>
                                      </motion.div>
                                    </div>
                                  </Tooltip.Trigger>
                                  <Tooltip.Portal>
                                    <Tooltip.Content
                                      side="bottom"
                                      sideOffset={6}
                                      style={resolvedThemeStyle}
                                      className={cn(portalSurfaceClass, 'z-50 px-2.5 py-1.5 text-[11px] tabular-nums')}
                                    >
                                      <div className="font-semibold text-foreground">{member.name}</div>
                                      <div className="text-muted-foreground">
                                        {member.completed} / {member.assigned} completed ({member.percentage}%)
                                      </div>
                                    </Tooltip.Content>
                                  </Tooltip.Portal>
                                </Tooltip.Root>
                              );
                            })}
                          </div>
                        </div>

                        <div className="mt-2.5 grid grid-cols-4 gap-2.5">
                          {perfMembers.map((member) => (
                            <div key={`${member.id}-label`} className="flex items-center justify-center gap-1.5">
                              <RichAvatar initials={member.initial} tone={member.avatarTone} size="xs" theme={theme} />
                              <span className="truncate text-[11px] font-medium text-muted-foreground">
                                {member.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Recent Activity */}
                  <section aria-labelledby={`activity-heading-${uid}`}>
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <h2 id={`activity-heading-${uid}`} className="text-[13px] font-semibold text-foreground">
                        Recent activity
                      </h2>

                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center rounded-lg bg-muted p-0.5 text-[11px]">
                          {(
                            [
                              { id: 'all', label: 'All' },
                              { id: 'mentions', label: 'Mentions' },
                              { id: 'comments', label: 'Comments' },
                            ] as const
                          ).map((filter) => {
                            const active = activityFilter === filter.id;
                            return (
                              <button
                                key={filter.id}
                                type="button"
                                onClick={() => setActivityFilter(filter.id)}
                                className={cn(
                                  'relative rounded-md px-2.5 py-1 font-medium focus-visible:outline-none',
                                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                                )}
                              >
                                {active && (
                                  <motion.span
                                    layoutId={`activity-pill-${uid}`}
                                    transition={transitionFast}
                                    className="absolute inset-0 rounded-md bg-card shadow-2xs"
                                  />
                                )}
                                <span className="relative z-10">{filter.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => setShowAllActivities((v) => !v)}
                          className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                        >
                          {showAllActivities ? 'Show less' : 'View all'}
                        </button>
                      </div>
                    </div>

                    <div
                      style={{ boxShadow: 'var(--dash-card-shadow)' }}
                      className="divide-y divide-border rounded-xl border border-border bg-card"
                    >
                      {visibleActivities.length === 0 ? (
                        <div className="flex items-center justify-between px-4 py-6 text-xs text-muted-foreground">
                          <span>No matching activity found.</span>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setActivityFilter('all');
                              setActiveTab('summary');
                            }}
                            className="font-medium text-foreground underline"
                          >
                            Reset filters
                          </button>
                        </div>
                      ) : (
                        visibleActivities.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-muted"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <RichAvatar
                                initials={item.actorInitials}
                                src={item.avatarUrl}
                                alt={item.actor}
                                tone={item.avatarTone}
                                size="md"
                                theme={theme}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs text-foreground">
                                  <span className="font-semibold">{item.actor}</span>{' '}
                                  <span className="text-muted-foreground">{item.actionText}</span>{' '}
                                  {item.targetHighlight && (
                                    <span className="font-semibold">{item.targetHighlight}</span>
                                  )}
                                  {item.targetHighlight && item.issueKey ? (
                                    <span className="text-muted-foreground"> to </span>
                                  ) : (
                                    ' '
                                  )}
                                  {item.issueKey && <span className="font-semibold">{item.issueKey}</span>}{' '}
                                  <span>{item.issueTitle}</span>
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                  {item.timestamp} · {item.project}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                                  badgeToneClasses[item.badgeTone]
                                )}
                              >
                                <span className={cn('h-1.5 w-1.5 rounded-full', badgeDotClasses[item.badgeTone])} />
                                <span>{item.badgeLabel}</span>
                              </span>

                              <DropdownMenu.Root>
                                <DropdownMenu.Trigger asChild>
                                  <button
                                    type="button"
                                    aria-label="Activity actions"
                                    className="rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  >
                                    <MoreHorizontal className="h-3.5 w-3.5" />
                                  </button>
                                </DropdownMenu.Trigger>
                                <DropdownMenu.Portal>
                                  <DropdownMenu.Content
                                    align="end"
                                    sideOffset={4}
                                    style={resolvedThemeStyle}
                                    className={cn(portalSurfaceClass, 'z-50 min-w-[155px] p-1')}
                                  >
                                    <DropdownMenu.Item
                                      onSelect={() => triggerToast(`Opened ${item.issueKey ?? item.issueTitle}`)}
                                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs outline-none hover:bg-muted focus:bg-muted"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                                      <span>Open item</span>
                                    </DropdownMenu.Item>
                                    <DropdownMenu.Item
                                      onSelect={async () => {
                                        await safeCopyToClipboard(item.issueKey ?? item.issueTitle);
                                        triggerToast(`Copied ${item.issueKey ?? 'reference'}`);
                                      }}
                                      className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-xs outline-none hover:bg-muted focus:bg-muted"
                                    >
                                      <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                                      <span>Copy key</span>
                                    </DropdownMenu.Item>
                                  </DropdownMenu.Content>
                                </DropdownMenu.Portal>
                              </DropdownMenu.Root>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                </div>
              </main>

              {/* Right Profile & Schedule Panel */}
              {showRightPanel && (
                <aside
                  aria-label="Member profile and upcoming schedule"
                  className="flex w-full shrink-0 flex-col justify-between gap-4 border-t border-border bg-background p-4 lg:w-[290px] lg:border-l lg:border-t-0"
                >
                  <div className="space-y-4">
                    {/* Profile Banner + Avatar */}
                    <div>
                      <div
                        className="relative z-0 h-[108px] w-full overflow-hidden rounded-2xl"
                        style={{
                          background:
                            'radial-gradient(circle at 15% 18%, #FDBA74 0%, transparent 48%), radial-gradient(circle at 46% 32%, #93C5FD 0%, transparent 56%), radial-gradient(circle at 82% 24%, #F9A8D4 0%, transparent 52%), radial-gradient(circle at 30% 78%, #DDD6FE 0%, transparent 55%), linear-gradient(135deg, #FCE7F3 0%, #E0E7FF 54%, #FEF3C7 100%)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => triggerToast('Edit profile banner')}
                          aria-label="Edit profile"
                          className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg bg-card text-foreground shadow-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="relative z-10 -mt-9 px-2">
                        <div className="inline-flex rounded-full bg-background p-1 shadow-sm">
                          <RichAvatar
                            initials={userInitials}
                            src={userAvatarUrl}
                            alt={userName}
                            tone="blue"
                            size="lg"
                            theme={theme}
                          />
                        </div>
                      </div>

                      <div className="mt-2 px-1">
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">{userName}</h2>
                          <BadgeCheck className="h-4 w-4 shrink-0 fill-blue-500 text-white" aria-label="Verified" />
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs">
                          <span className="text-muted-foreground">{userHandle}</span>
                          <span
                            className={cn(
                              'rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                              themed(
                                theme,
                                'bg-emerald-50 text-emerald-700',
                                'bg-emerald-950 text-emerald-300',
                                'dark:bg-emerald-950 dark:text-emerald-300'
                              )
                            )}
                          >
                            Online
                          </span>
                        </div>
                      </div>

                      {/* Profile Quick Actions */}
                      <div className="mt-3.5 grid grid-cols-3 gap-1.5">
                        <Popover.Root open={dmOpen} onOpenChange={setDmOpen}>
                          <Popover.Trigger asChild>
                            <button
                              type="button"
                              style={{ boxShadow: 'var(--dash-card-shadow)' }}
                              className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                            >
                              <MessageSquare className="h-3 w-3 text-muted-foreground" />
                              <span>Message</span>
                            </button>
                          </Popover.Trigger>
                          <Popover.Portal>
                            <Popover.Content
                              align="start"
                              sideOffset={8}
                              style={resolvedThemeStyle}
                              className={cn(portalSurfaceClass, 'z-50 w-64 p-3')}
                            >
                              <form onSubmit={handleSendDm} className="space-y-2">
                                <div className="text-xs font-semibold text-foreground">Message {userHandle}</div>
                                <input
                                  type="text"
                                  value={dmText}
                                  onChange={(e) => setDmText(e.target.value)}
                                  placeholder="Write a quick note..."
                                  className="h-8 w-full rounded-lg border border-border bg-muted px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                                <div className="flex justify-end">
                                  <button
                                    type="submit"
                                    className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
                                  >
                                    <Send className="h-3 w-3" />
                                    <span>Send</span>
                                  </button>
                                </div>
                              </form>
                            </Popover.Content>
                          </Popover.Portal>
                        </Popover.Root>

                        <button
                          type="button"
                          onClick={() => {
                            setComposerOpen(true);
                            triggerToast(`Assigning to ${userHandle}`);
                          }}
                          style={{ boxShadow: 'var(--dash-card-shadow)' }}
                          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                        >
                          <PlusCircle className="h-3 w-3 text-muted-foreground" />
                          <span>Assign</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShare('Profile')}
                          style={{ boxShadow: 'var(--dash-card-shadow)' }}
                          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                        >
                          <Share2 className="h-3 w-3 text-muted-foreground" />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>

                    {/* Joined & Timezone */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div
                        style={{ backgroundColor: 'var(--dash-surface-subtle)' }}
                        className="rounded-xl border border-border p-3"
                      >
                        <div className="text-[11px] text-muted-foreground">Joined</div>
                        <div className="mt-1 text-xs font-semibold text-foreground">{userJoined}</div>
                      </div>
                      <div
                        style={{ backgroundColor: 'var(--dash-surface-subtle)' }}
                        className="rounded-xl border border-border p-3"
                      >
                        <div className="text-[11px] text-muted-foreground">Timezone</div>
                        <div className="mt-1 text-xs font-semibold text-foreground tabular-nums">{userTimezone}</div>
                      </div>
                    </div>

                    {/* Sprint Progress Card */}
                    <div
                      style={{ backgroundColor: 'var(--dash-surface-subtle)' }}
                      className="rounded-xl border border-border p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{sprintLabel} progress</span>
                        <span className="font-semibold text-foreground tabular-nums">{clampedProgress}%</span>
                      </div>
                      <div className="relative mt-2.5 flex h-4 items-center">
                        <div className="h-2.5 w-full rounded-full" style={tickTrackBg} />
                        <motion.div
                          initial={false}
                          animate={{ width: `${clampedProgress}%` }}
                          transition={transitionFast}
                          className="absolute left-0 h-2 rounded-full"
                          style={{
                            background: 'linear-gradient(90deg, #FB7185 0%, #C084FC 48%, #38BDF8 100%)',
                          }}
                        />
                        <motion.span
                          initial={false}
                          animate={{ left: `${clampedProgress}%` }}
                          transition={transitionFast}
                          className="absolute flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-card shadow-sm ring-1 ring-border"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                        </motion.span>
                      </div>
                    </div>

                    {/* Upcoming Events */}
                    <div>
                      <h3 className="mb-3 text-[13px] font-semibold text-foreground">Upcoming</h3>
                      <ul className="space-y-3">
                        {UPCOMING_EVENTS.map((ev) => (
                          <li key={ev.id} className="flex items-center gap-3">
                            <span
                              style={{ boxShadow: 'var(--dash-card-shadow)' }}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card"
                            >
                              {ev.icon === 'clock' && <Clock className="h-4 w-4 text-blue-600" />}
                              {ev.icon === 'calendar' && <Calendar className="h-4 w-4 text-amber-500" />}
                              {ev.icon === 'users' && <Users className="h-4 w-4 text-emerald-600" />}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-foreground">{ev.title}</div>
                              <div className="truncate text-[11px] text-muted-foreground">{ev.schedule}</div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* AI Weekly Recap Card */}
                  {recapState === 'dismissed' ? (
                    <button
                      type="button"
                      onClick={() => setRecapState('idle')}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Show weekly recap</span>
                    </button>
                  ) : (
                    <div
                      className="relative overflow-hidden rounded-2xl border border-border p-4"
                      style={{
                        background:
                          theme === 'dark'
                            ? 'radial-gradient(circle at 92% 14%, rgba(99, 102, 241, 0.38) 0%, transparent 60%), hsl(var(--muted))'
                            : 'radial-gradient(circle at 92% 14%, rgba(99, 102, 241, 0.45) 0%, rgba(165, 180, 252, 0.28) 38%, rgba(244, 244, 249, 0.94) 76%)',
                      }}
                    >
                      <svg
                        aria-hidden="true"
                        className="pointer-events-none absolute right-0 top-0 h-28 w-32"
                        style={{
                          maskImage: 'radial-gradient(circle at 86% 18%, black 0%, transparent 74%)',
                          WebkitMaskImage: 'radial-gradient(circle at 86% 18%, black 0%, transparent 74%)',
                        }}
                      >
                        <defs>
                          <pattern id={`recap-dots-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
                            <circle cx="2" cy="2" r="1.2" fill="rgba(255,255,255,0.72)" />
                          </pattern>
                        </defs>
                        <rect width="100%" height="100%" fill={`url(#recap-dots-${uid})`} />
                      </svg>

                      <div className="relative flex items-center justify-between">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-xs">
                          <Sparkles className="h-4 w-4" />
                        </span>
                        {recapState === 'generated' && (
                          <button
                            type="button"
                            onClick={() => setRecapState('idle')}
                            aria-label="Reset recap"
                            className="rounded p-1 text-muted-foreground hover:text-foreground"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <h3 className="relative mt-3.5 text-[13px] font-semibold text-foreground">
                        Your week, summarized
                      </h3>
                      <p className="relative mt-1 text-[11px] leading-relaxed text-muted-foreground">
                        6 items closed and 2 due today. Get a quick recap before standup.
                      </p>

                      {recapState === 'generated' ? (
                        <motion.ul
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="relative mt-3 space-y-1.5 rounded-xl border border-border bg-card p-3 text-[11px] text-foreground shadow-2xs"
                        >
                          <li>• KST-27 & 5 sprint tasks closed ahead of schedule.</li>
                          <li>• Priya leads cycle velocity at 87% (+12%).</li>
                          <li>• Follow up on OKRs Q4 retention risk before 3:00 PM.</li>
                        </motion.ul>
                      ) : (
                        <div className="relative mt-3.5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setRecapState('generated')}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[11px] font-medium text-primary-foreground shadow-xs hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>Generate recap</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRecapState('dismissed')}
                            className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-3 text-[11px] font-medium text-foreground hover:bg-muted"
                          >
                            Later
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </aside>
              )}
            </div>
          </div>

          {/* Command Palette Dialog (⌘K) */}
          <Dialog.Root open={commandOpen} onOpenChange={setCommandOpen}>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px]" />
              <Dialog.Content
                style={resolvedThemeStyle}
                className={cn(
                  portalSurfaceClass,
                  'fixed left-1/2 top-[18%] z-50 w-[92vw] max-w-md -translate-x-1/2 overflow-hidden p-0'
                )}
              >
                <Dialog.Title className="sr-only">Workspace command palette</Dialog.Title>
                <div className="flex items-center border-b border-border px-3.5">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tasks, docs, or jump to a view..."
                    className="h-11 w-full bg-transparent px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                    autoFocus
                  />
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close command palette"
                      className="rounded p-1 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </Dialog.Close>
                </div>
                <div className="p-2 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Quick actions
                  </div>
                  {[
                    {
                      label: 'Create new work item',
                      action: () => {
                        setCommandOpen(false);
                        setSidebarOpen(true);
                        setComposerOpen(true);
                      },
                    },
                    {
                      label: 'Generate weekly AI recap',
                      action: () => {
                        setCommandOpen(false);
                        setRecapState('generated');
                      },
                    },
                    {
                      label: 'Switch to Previous Cycle metrics',
                      action: () => {
                        setCommandOpen(false);
                        setCycleMode((m) => (m === 'current' ? 'previous' : 'current'));
                      },
                    },
                  ].map((cmd) => (
                    <button
                      key={cmd.label}
                      type="button"
                      onClick={cmd.action}
                      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-foreground hover:bg-muted"
                    >
                      <span>{cmd.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          {/* Non-intrusive Action Toast */}
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
                className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-medium text-primary-foreground shadow-md"
              >
                {toastMessage}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Tooltip.Provider>
    );
  }
);

WorkspaceSprintDashboard.displayName = 'WorkspaceSprintDashboard';

export const component = WorkspaceSprintDashboard;
export const Component = WorkspaceSprintDashboard;
export default WorkspaceSprintDashboard;
