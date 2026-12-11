'use client';

import React, { forwardRef, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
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
  Download,
  Edit3,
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
  Share2,
  Sparkles,
  TrendingUp,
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

const LIGHT_VARS: React.CSSProperties = {
  ['--background' as string]: '0 0% 100%',
  ['--foreground' as string]: '240 10% 3.9%',
  ['--card' as string]: '0 0% 100%',
  ['--card-foreground' as string]: '240 10% 3.9%',
  ['--popover' as string]: '0 0% 100%',
  ['--popover-foreground' as string]: '240 10% 3.9%',
  ['--primary' as string]: '240 5.9% 10%',
  ['--primary-foreground' as string]: '0 0% 98%',
  ['--secondary' as string]: '240 4.8% 95.9%',
  ['--secondary-foreground' as string]: '240 5.9% 10%',
  ['--muted' as string]: '240 4.8% 95.9%',
  ['--muted-foreground' as string]: '240 3.8% 46.1%',
  ['--accent' as string]: '240 4.8% 95.9%',
  ['--accent-foreground' as string]: '240 5.9% 10%',
  ['--border' as string]: '240 5.9% 90%',
  ['--input' as string]: '240 5.9% 90%',
  ['--ring' as string]: '240 5.9% 10%',
  ['--dash-rail-bg' as string]: '#FAFAFA',
  ['--dash-hatch' as string]: 'rgba(15, 23, 42, 0.075)',
  ['--dash-dot' as string]: 'rgba(15, 23, 42, 0.08)',
  ['--dash-tick' as string]: 'rgba(15, 23, 42, 0.16)',
  ['--dash-bar-muted' as string]: '#E4E4E7',
  ['--dash-bar-muted-text' as string]: '#18181B',
};

const DARK_VARS: React.CSSProperties = {
  ['--background' as string]: '240 10% 5.5%',
  ['--foreground' as string]: '0 0% 98%',
  ['--card' as string]: '240 10% 7%',
  ['--card-foreground' as string]: '0 0% 98%',
  ['--popover' as string]: '240 10% 7%',
  ['--popover-foreground' as string]: '0 0% 98%',
  ['--primary' as string]: '0 0% 98%',
  ['--primary-foreground' as string]: '240 5.9% 10%',
  ['--secondary' as string]: '240 3.7% 14%',
  ['--secondary-foreground' as string]: '0 0% 98%',
  ['--muted' as string]: '240 3.7% 13%',
  ['--muted-foreground' as string]: '240 5% 64.9%',
  ['--accent' as string]: '240 3.7% 15.9%',
  ['--accent-foreground' as string]: '0 0% 98%',
  ['--border' as string]: '240 3.7% 18%',
  ['--input' as string]: '240 3.7% 18%',
  ['--ring' as string]: '240 4.9% 83.9%',
  ['--dash-rail-bg' as string]: '#0C0C0F',
  ['--dash-hatch' as string]: 'rgba(255, 255, 255, 0.08)',
  ['--dash-dot' as string]: 'rgba(255, 255, 255, 0.1)',
  ['--dash-tick' as string]: 'rgba(255, 255, 255, 0.22)',
  ['--dash-bar-muted' as string]: '#27272A',
  ['--dash-bar-muted-text' as string]: '#F4F4F5',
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
  progress: number;
  ringColor: string;
  members: Array<{ initial: string; tone: 'emerald' | 'violet' | 'blue' }>;
}> = [
  {
    key: 'backlog',
    label: 'Backlog',
    due: 'Due 12 Nov',
    count: 2,
    progress: 0.35,
    ringColor: '#52525B',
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
    progress: 0.28,
    ringColor: '#F97316',
    members: [{ initial: 'J', tone: 'violet' }],
  },
  {
    key: 'working_on',
    label: 'Working on',
    due: 'Due 12 Nov',
    count: 3,
    progress: 0.62,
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
    progress: 0.85,
    ringColor: '#16A34A',
    members: [
      { initial: 'P', tone: 'blue' },
      { initial: 'J', tone: 'violet' },
    ],
  },
];

const TEAM_PERFORMANCE_BY_PROJECT: Record<string, TeamPerformanceMember[]> = {
  'Kestrel Core': [
    { id: 'maya', name: 'Maya', initial: 'M', percentage: 19, delta: '↑ 4%', barTone: 'green', avatarTone: 'emerald' },
    { id: 'jon', name: 'Jon', initial: 'J', percentage: 65, delta: '↑ 8%', barTone: 'orange', avatarTone: 'violet' },
    { id: 'priya', name: 'Priya', initial: 'P', percentage: 87, delta: '↑ 12%', barTone: 'blue', avatarTone: 'blue' },
    { id: 'alex', name: 'Alex', initial: 'A', percentage: 34, delta: '↑ 5%', barTone: 'muted', avatarTone: 'amber' },
  ],
  'Design System': [
    { id: 'maya', name: 'Maya', initial: 'M', percentage: 48, delta: '↑ 9%', barTone: 'green', avatarTone: 'emerald' },
    { id: 'jon', name: 'Jon', initial: 'J', percentage: 78, delta: '↑ 14%', barTone: 'orange', avatarTone: 'violet' },
    { id: 'priya', name: 'Priya', initial: 'P', percentage: 72, delta: '↑ 6%', barTone: 'blue', avatarTone: 'blue' },
    { id: 'alex', name: 'Alex', initial: 'A', percentage: 56, delta: '↑ 11%', barTone: 'muted', avatarTone: 'amber' },
  ],
  'Platform Ops': [
    { id: 'maya', name: 'Maya', initial: 'M', percentage: 62, delta: '↑ 7%', barTone: 'green', avatarTone: 'emerald' },
    { id: 'jon', name: 'Jon', initial: 'J', percentage: 54, delta: '↑ 3%', barTone: 'orange', avatarTone: 'violet' },
    { id: 'priya', name: 'Priya', initial: 'P', percentage: 91, delta: '↑ 15%', barTone: 'blue', avatarTone: 'blue' },
    { id: 'alex', name: 'Alex', initial: 'A', percentage: 44, delta: '↑ 6%', barTone: 'muted', avatarTone: 'amber' },
  ],
};

const INITIAL_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act-1',
    actor: 'You',
    actorInitials: 'RZ',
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
      className="flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-sm"
      style={{
        background: 'linear-gradient(145deg, #3898FF 0%, #1677FF 60%, #0958D9 100%)',
      }}
      aria-hidden="true"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="5.5" r="2.2" fill="currentColor" />
        <circle cx="17.6" cy="8.75" r="2.2" fill="currentColor" />
        <circle cx="17.6" cy="15.25" r="2.2" fill="currentColor" />
        <circle cx="12" cy="18.5" r="2.2" fill="currentColor" />
        <circle cx="6.4" cy="15.25" r="2.2" fill="currentColor" />
        <circle cx="6.4" cy="8.75" r="2.2" fill="currentColor" />
      </svg>
    </div>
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

function StylizedAvatar({
  initials,
  tone = 'slate',
  size = 'sm',
  theme = 'auto',
}: {
  initials: string;
  tone?: 'slate' | 'emerald' | 'amber' | 'violet' | 'blue';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  theme?: DashboardTheme;
}) {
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
    md: 'h-7 w-7 text-xs',
    lg: 'h-16 w-16 text-lg',
  };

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
  progress,
  color,
}: {
  value: number;
  progress: number;
  color: string;
}) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const filled = Math.max(0.15, Math.min(1, progress)) * circumference;

  return (
    <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
      <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-border"
          strokeWidth="3"
          strokeDasharray="16 4"
        />
        <circle
          cx="18"
          cy="18"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
        />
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
    const searchInputRef = useRef<HTMLInputElement>(null);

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
    const [perfMenuOpen, setPerfMenuOpen] = useState(false);
    const [hoveredMemberId, setHoveredMemberId] = useState<string | null>(null);
    const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
    const [showAllActivities, setShowAllActivities] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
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
          searchInputRef.current?.focus();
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

    const handleShare = async (label: string) => {
      const ok = await safeCopyToClipboard(`https://${workspaceName.toLowerCase()}.app/dashboard`);
      triggerToast(ok ? `${label} link copied` : `${label} ready to share`);
    };

    const handleExport = async () => {
      const summary = `${workspaceName} · ${sprintLabel} (${clampedProgress}% complete, ${safeCapacity}h capacity)`;
      await safeCopyToClipboard(summary);
      triggerToast('Sprint summary copied for export');
    };

    const cycleTimeframe = () => {
      setTimeframe((prev) => (prev === '7d' ? '14d' : prev === '14d' ? '30d' : '7d'));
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
            ['--dash-hatch' as string]: 'rgba(128, 128, 140, 0.14)',
            ['--dash-dot' as string]: 'rgba(128, 128, 140, 0.14)',
            ['--dash-tick' as string]: 'rgba(128, 128, 140, 0.25)',
            ['--dash-bar-muted' as string]: 'hsl(var(--secondary))',
            ['--dash-bar-muted-text' as string]: 'hsl(var(--secondary-foreground))',
            ...style,
          };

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

    const barToneClasses: Record<TeamPerformanceMember['barTone'], { bg: string; text: string }> = {
      green: { bg: '#16A34A', text: '#FFFFFF' },
      orange: { bg: '#F59E0B', text: '#FFFFFF' },
      blue: { bg: '#2563EB', text: '#FFFFFF' },
      muted: { bg: 'var(--dash-bar-muted)', text: 'var(--dash-bar-muted-text)' },
    };

    const transitionFast = prefersReducedMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 420, damping: 34 };

    return (
      <div
        ref={ref}
        data-theme={theme}
        style={resolvedThemeStyle}
        className={cn(
          'relative flex w-full overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-sm font-sans antialiased',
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
            className="hidden sm:flex w-12 shrink-0 flex-col items-center justify-between border-r border-border py-3"
          >
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveNav('Your work');
                  setActiveTab('summary');
                }}
                aria-label={`${workspaceName} Home`}
                className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BrandMark />
              </button>

              <button
                type="button"
                onClick={() => setActiveRail('projects')}
                aria-label="Projects"
                aria-pressed={activeRail === 'projects'}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  activeRail === 'projects'
                    ? 'bg-card text-blue-600 shadow-sm border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Folder className="h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={() => triggerToast(`Signed in as ${userName}`)}
                aria-label={`Profile ${userName}`}
                className="rounded-full ring-1 ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <StylizedAvatar initials={userInitials} tone="blue" size="sm" theme={theme} />
              </button>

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
                <button
                  key={id}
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
                      ? 'bg-card text-foreground shadow-sm border border-border'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>

            <div className="flex flex-col items-center gap-2.5 pt-4">
              <button
                type="button"
                onClick={() => triggerToast('Help center opened')}
                aria-label="Help"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => triggerToast('2 unread notifications')}
                aria-label="Notifications"
                className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500" />
              </button>
              <button
                type="button"
                onClick={() => triggerToast('Quick launch ready')}
                aria-label="Releases"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Rocket className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => triggerToast('Workspace switcher')}
                aria-label="Switch workspace"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CircleDot className="h-4 w-4" />
              </button>
            </div>
          </aside>
        )}

        {/* Right Shell (Header + 3 Columns) */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Global Top Bar */}
          <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4">
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label="Toggle sidebar"
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
              <span className="text-muted-foreground">{workspaceName}</span>
              <span className="text-muted-foreground">/</span>
              <span className="font-semibold text-foreground">Dashboard</span>
            </div>

            <div className="relative hidden max-w-sm flex-1 md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks, docs, people"
                aria-label="Search tasks, docs, people"
                className="h-8 w-full rounded-lg border border-border bg-muted pl-8 pr-11 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                ⌘K
              </kbd>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Download className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="hidden sm:inline">Export</span>
              </button>
              <button
                type="button"
                onClick={() => handleShare('Dashboard')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="hidden sm:inline">Share</span>
              </button>
              <button
                type="button"
                onClick={() => triggerToast('Invite dialog ready')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Invite</span>
              </button>
            </div>
          </header>

          {/* Main 3-Column Body */}
          <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
            {/* Secondary Project Sidebar */}
            {sidebarOpen && (
              <nav
                aria-label="Project navigation"
                className="flex w-full shrink-0 flex-col justify-between border-b border-border bg-background p-3 lg:w-52 lg:border-b-0 lg:border-r"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-foreground">Projects</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => triggerToast('Filter projects')}
                        aria-label="Filter projects"
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Filter className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Collapse sidebar"
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <PanelLeft className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setComposerOpen((v) => !v)}
                      className="flex h-8 w-full items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground shadow-2xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                              className="w-full rounded bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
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
                              'flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              active
                                ? 'bg-muted font-semibold text-foreground'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <Icon className="h-3.5 w-3.5" />
                              <span>{label}</span>
                            </span>
                            {typeof count === 'number' && (
                              <span className="text-[11px] tabular-nums text-muted-foreground">{count}</span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {/* WORKSPACE Group */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setWorkspaceExpanded((v) => !v)}
                      className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
                    >
                      <span>Workspace</span>
                      <ChevronDown
                        className={cn('h-3.5 w-3.5 transition-transform', !workspaceExpanded && '-rotate-90')}
                      />
                    </button>
                    {workspaceExpanded && (
                      <ul className="mt-0.5 space-y-0.5">
                        {[
                          { label: 'Projects', icon: Folder },
                          { label: 'More', icon: MoreHorizontal },
                        ].map(({ label, icon: Icon }) => (
                          <li key={label}>
                            <button
                              type="button"
                              onClick={() => setActiveNav(label)}
                              className={cn(
                                'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs',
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
                    )}
                  </div>

                  {/* PROJECTS Tree */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setProjectsExpanded((v) => !v)}
                      className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
                    >
                      <span>Projects</span>
                      <ChevronDown
                        className={cn('h-3.5 w-3.5 transition-transform', !projectsExpanded && '-rotate-90')}
                      />
                    </button>
                    {projectsExpanded && (
                      <div className="mt-1">
                        <div className="flex items-center justify-between px-2 py-1 text-xs font-semibold text-foreground">
                          <span className="flex items-center gap-2">
                            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-foreground text-[9px] text-background">
                              ▲
                            </span>
                            <span>{projectName}</span>
                          </span>
                          <span className="text-[11px] font-normal tabular-nums text-muted-foreground">3</span>
                        </div>
                        <ul className="ml-3.5 mt-0.5 space-y-0.5 border-l border-border pl-2.5">
                          {projectChildren.map(({ label, icon: Icon, color, count }) => (
                            <li key={label}>
                              <button
                                type="button"
                                onClick={() => setActiveNav(label)}
                                className={cn(
                                  'flex w-full items-center justify-between rounded-md px-2 py-1 text-xs',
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
                    )}
                  </div>
                </div>

                {/* Bottom TRY & Trial Card */}
                <div className="mt-5 space-y-3">
                  <div>
                    <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Try
                    </div>
                    <ul className="space-y-0.5">
                      <li>
                        <button
                          type="button"
                          onClick={() => triggerToast('GitHub integration settings')}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-foreground hover:bg-muted"
                        >
                          <GitHubIcon className="h-3.5 w-3.5 text-foreground" />
                          <span>Connect GitHub</span>
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => triggerToast('Slack integration settings')}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-foreground hover:bg-muted"
                        >
                          <ChatChannelsIcon className="h-3.5 w-3.5" />
                          <span>Connect Slack</span>
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          onClick={() => setRecapState('generated')}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-foreground hover:bg-muted"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Try {workspaceName} AI</span>
                        </button>
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-border bg-muted p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                        <Zap className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                        <span>Ends in 7 days</span>
                      </span>
                      <span className="rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        Free
                      </span>
                    </div>
                    <div className="my-2 h-1.5 w-full overflow-hidden rounded-full bg-border">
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
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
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
                  <h1 className="text-sm font-semibold text-foreground">{activeNav}</h1>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  <span className="hidden items-center gap-1 text-muted-foreground sm:inline-flex">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Updated just now</span>
                  </span>
                  <div className="flex -space-x-1.5">
                    <span className="rounded-full ring-2 ring-background">
                      <StylizedAvatar initials="M" tone="emerald" size="xs" theme={theme} />
                    </span>
                    <span className="rounded-full ring-2 ring-background">
                      <StylizedAvatar initials="J" tone="violet" size="xs" theme={theme} />
                    </span>
                    <span className="rounded-full ring-2 ring-background">
                      <StylizedAvatar initials="P" tone="blue" size="xs" theme={theme} />
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    <span>Live</span>
                  </span>
                </div>
              </div>

              {/* Tabs Bar */}
              <div
                role="tablist"
                aria-label="Work views"
                className="flex items-center gap-5 overflow-x-auto border-b border-border px-4"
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
                          className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-foreground"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 space-y-5 p-4">
                {/* Overview KPI Row */}
                <section aria-labelledby={`overview-heading-${uid}`}>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h2 id={`overview-heading-${uid}`} className="text-xs font-semibold text-foreground">
                      Overview
                    </h2>
                    <button
                      type="button"
                      onClick={cycleTimeframe}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span>{currentTimeframe.label}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      {
                        label: 'Work items created',
                        value: currentTimeframe.created + extraCreatedCount,
                        delta: currentTimeframe.createdDelta,
                        suffix: 'this week',
                        icon: FileText,
                        iconColor: 'text-blue-600',
                      },
                      {
                        label: 'Work items assigned',
                        value: currentTimeframe.assigned,
                        delta: currentTimeframe.assignedDelta,
                        suffix: 'due today',
                        icon: Briefcase,
                        iconColor: 'text-rose-500',
                      },
                      {
                        label: 'Work items subscribed',
                        value: currentTimeframe.subscribed,
                        delta: currentTimeframe.subscribedDelta,
                        suffix: 'new',
                        icon: Users,
                        iconColor: 'text-violet-500',
                      },
                    ].map((kpi) => {
                      const KpiIcon = kpi.icon;
                      const dotId = `dot-${uid}-${kpi.label.replace(/\s+/g, '')}`;
                      return (
                        <div
                          key={kpi.label}
                          className="relative overflow-hidden rounded-xl border border-border bg-card p-3.5"
                        >
                          <svg
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 right-0 h-full w-28"
                            style={{
                              maskImage: 'radial-gradient(circle at 80% 45%, black 0%, transparent 75%)',
                              WebkitMaskImage: 'radial-gradient(circle at 80% 45%, black 0%, transparent 75%)',
                            }}
                          >
                            <defs>
                              <pattern id={dotId} width="7" height="7" patternUnits="userSpaceOnUse">
                                <circle cx="1.5" cy="1.5" r="1" fill="var(--dash-dot)" />
                              </pattern>
                            </defs>
                            <rect width="100%" height="100%" fill={`url(#${dotId})`} />
                          </svg>

                          <div className="relative flex items-start justify-between">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                              <span>{kpi.label}</span>
                              <Info className="h-3 w-3 opacity-70" />
                            </span>
                            <KpiIcon className={cn('h-4 w-4 shrink-0', kpi.iconColor)} />
                          </div>

                          <div className="relative mt-2.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                            {kpi.value}
                          </div>

                          <div className="relative mt-2 flex items-center gap-1.5 text-[11px]">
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
                              <TrendingUp className="h-2.5 w-2.5" />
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
                  <div className="mb-2 flex items-center justify-between">
                    <h2 id={`workload-heading-${uid}`} className="text-xs font-semibold text-foreground">
                      Workload
                    </h2>
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                      <Cloud className="h-3.5 w-3.5" />
                      <span>{12 + extraCreatedCount} open items</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
                    {WORKLOAD_STAGES.map((stage) => {
                      const isSelected = selectedStage === stage.key;
                      return (
                        <button
                          key={stage.key}
                          type="button"
                          onClick={() => setSelectedStage((prev) => (prev === stage.key ? null : stage.key))}
                          className={cn(
                            'flex items-center justify-between gap-2 px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                            isSelected ? 'bg-muted' : 'hover:bg-muted'
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <SegmentedRing value={stage.count} progress={stage.progress} color={stage.ringColor} />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-foreground">{stage.label}</div>
                              <div className="truncate text-[10px] text-muted-foreground">{stage.due}</div>
                            </div>
                          </div>
                          <div className="flex shrink-0 -space-x-1">
                            {stage.members.map((m, idx) => (
                              <span key={`${stage.key}-${idx}`} className="rounded-full ring-2 ring-card">
                                <StylizedAvatar initials={m.initial} tone={m.tone} size="xs" theme={theme} />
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
                  <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-foreground">Cycle capacity</h3>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{capacitySplit.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCycleMode((m) => (m === 'current' ? 'previous' : 'current'))}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span>{cycleMode === 'current' ? 'This cycle' : 'Last cycle'}</span>
                      </button>
                    </div>

                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                        {capacitySplit.total}h
                      </span>
                      <span className="text-xs text-muted-foreground">Team capacity</span>
                    </div>

                    <div className="mt-5">
                      {/* Proportional Guide Labels */}
                      <div className="flex w-full text-[11px] tabular-nums">
                        <div style={{ width: `${capacitySplit.loggedPct}%` }} className="border-l border-border pl-1.5 pb-14">
                          <span className="font-semibold text-foreground">{capacitySplit.loggedPct}%</span>{' '}
                          <span className="text-muted-foreground">{capacitySplit.loggedHrs}h</span>
                        </div>
                        <div style={{ width: `${capacitySplit.plannedPct}%` }} className="border-l border-border pl-1.5 pb-14">
                          <span className="font-semibold text-foreground">{capacitySplit.plannedPct}%</span>{' '}
                          <span className="text-muted-foreground">{capacitySplit.plannedHrs}h</span>
                        </div>
                        <div style={{ width: `${capacitySplit.freePct}%` }} className="border-l border-border pl-1.5 pb-14">
                          <span className="font-semibold text-foreground">{capacitySplit.freePct}%</span>{' '}
                          <span className="text-muted-foreground">{capacitySplit.freeHrs}h</span>
                        </div>
                      </div>

                      {/* Segmented Capacity Bar */}
                      <div className="relative flex h-3.5 w-full items-center gap-1 rounded-full p-0.5" style={hatchBg}>
                        <motion.div
                          initial={false}
                          animate={{ width: `${capacitySplit.loggedPct}%` }}
                          transition={transitionFast}
                          className="h-2 rounded-full bg-blue-500"
                        />
                        <motion.div
                          initial={false}
                          animate={{ width: `${capacitySplit.plannedPct}%` }}
                          transition={transitionFast}
                          className="h-2 rounded-full bg-orange-500"
                        />
                        <div className="h-2 flex-1 rounded-full" />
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
                  <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-semibold text-foreground">Team performance</h3>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">Items completed vs. assigned</p>
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setPerfMenuOpen((o) => !o)}
                          aria-expanded={perfMenuOpen}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span>{perfProject}</span>
                          <ChevronDown className="h-3 w-3 text-muted-foreground" />
                        </button>
                        {perfMenuOpen && (
                          <div className="absolute right-0 z-20 mt-1 w-36 rounded-lg border border-border bg-popover p-1 shadow-md">
                            {Object.keys(TEAM_PERFORMANCE_BY_PROJECT).map((name) => (
                              <button
                                key={name}
                                type="button"
                                onClick={() => {
                                  setPerfProject(name);
                                  setPerfMenuOpen(false);
                                }}
                                className={cn(
                                  'flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-[11px]',
                                  perfProject === name
                                    ? 'bg-muted font-medium text-foreground'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                )}
                              >
                                <span>{name}</span>
                                {perfProject === name && <Check className="h-3 w-3" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Vertical Bar Chart */}
                    <div className="mt-5">
                      <div className="relative h-36">
                        {/* Target 70% dashed line */}
                        <div
                          className="pointer-events-none absolute inset-x-0 z-10 flex items-center justify-end border-t border-dashed border-muted-foreground opacity-60"
                          style={{ bottom: '70%' }}
                        >
                          <span className="-mt-2.5 mr-1 rounded bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            Target 70%
                          </span>
                        </div>

                        <div className="grid h-full grid-cols-4 gap-2.5">
                          {perfMembers.map((member) => {
                            const tone = barToneClasses[member.barTone];
                            const showBadge =
                              hoveredMemberId === member.id || (hoveredMemberId === null && member.id === 'priya');

                            return (
                              <div
                                key={member.id}
                                onMouseEnter={() => setHoveredMemberId(member.id)}
                                onMouseLeave={() => setHoveredMemberId(null)}
                                className="relative flex h-full w-full items-end overflow-visible rounded-lg"
                                style={hatchBg}
                              >
                                <motion.div
                                  initial={false}
                                  animate={{ height: `${member.percentage}%` }}
                                  transition={transitionFast}
                                  style={{ backgroundColor: tone.bg, color: tone.text }}
                                  className="relative flex w-full items-end rounded-lg px-2 py-1.5"
                                >
                                  {showBadge && member.delta && (
                                    <span className="absolute -top-8 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
                                      <span className="whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground shadow-sm tabular-nums">
                                        {member.delta}
                                      </span>
                                      <span className="-mt-1 h-1.5 w-1.5 rotate-45 bg-primary" />
                                    </span>
                                  )}
                                  <span className="text-[11px] font-semibold tabular-nums">{member.percentage}%</span>
                                </motion.div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-2 grid grid-cols-4 gap-2.5">
                        {perfMembers.map((member) => (
                          <div key={`${member.id}-label`} className="flex items-center justify-center gap-1.5">
                            <StylizedAvatar initials={member.initial} tone={member.avatarTone} size="xs" theme={theme} />
                            <span className="truncate text-[11px] font-medium text-muted-foreground">{member.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Recent Activity */}
                <section aria-labelledby={`activity-heading-${uid}`}>
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <h2 id={`activity-heading-${uid}`} className="text-xs font-semibold text-foreground">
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

                  <div className="divide-y divide-border rounded-xl border border-border bg-card">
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
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-muted"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <StylizedAvatar initials={item.actorInitials} tone={item.avatarTone} size="md" theme={theme} />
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
                            <button
                              type="button"
                              onClick={() => triggerToast(`Options for ${item.issueKey ?? item.actor}`)}
                              aria-label="Activity actions"
                              className="rounded p-1 text-muted-foreground hover:bg-background hover:text-foreground"
                            >
                              <MoreHorizontal className="h-3.5 w-3.5" />
                            </button>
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
                className="flex w-full shrink-0 flex-col justify-between gap-4 border-t border-border bg-background p-4 lg:w-72 lg:border-l lg:border-t-0"
              >
                <div className="space-y-4">
                  {/* Profile Banner + Avatar */}
                  <div>
                    <div
                      className="relative h-24 w-full overflow-hidden rounded-xl"
                      style={{
                        background:
                          'radial-gradient(circle at 18% 22%, #F472B6 0%, transparent 52%), radial-gradient(circle at 55% 35%, #93C5FD 0%, transparent 55%), radial-gradient(circle at 86% 18%, #FDBA74 0%, transparent 48%), linear-gradient(135deg, #FDE2E4 0%, #E0E7FF 52%, #FCE7F3 100%)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => triggerToast('Edit profile banner')}
                        aria-label="Edit profile"
                        className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg bg-card text-foreground shadow-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="-mt-8 px-1">
                      <div className="inline-flex rounded-full bg-background p-1 shadow-sm">
                        <StylizedAvatar initials={userInitials} tone="blue" size="lg" theme={theme} />
                      </div>
                    </div>

                    <div className="mt-2 px-1">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-semibold text-foreground">{userName}</h2>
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
                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => triggerToast(`Direct message to ${userHandle}`)}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                      >
                        <MessageSquare className="h-3 w-3 text-muted-foreground" />
                        <span>Message</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setComposerOpen(true);
                          triggerToast(`Assigning to ${userHandle}`);
                        }}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                      >
                        <PlusCircle className="h-3 w-3 text-muted-foreground" />
                        <span>Assign</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare('Profile')}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                      >
                        <Share2 className="h-3 w-3 text-muted-foreground" />
                        <span>Share</span>
                      </button>
                    </div>
                  </div>

                  {/* Joined & Timezone */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-muted p-2.5">
                      <div className="text-[11px] text-muted-foreground">Joined</div>
                      <div className="mt-1 text-xs font-semibold text-foreground">{userJoined}</div>
                    </div>
                    <div className="rounded-xl bg-muted p-2.5">
                      <div className="text-[11px] text-muted-foreground">Timezone</div>
                      <div className="mt-1 text-xs font-semibold text-foreground tabular-nums">{userTimezone}</div>
                    </div>
                  </div>

                  {/* Sprint Progress Card */}
                  <div className="rounded-xl bg-muted p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{sprintLabel} progress</span>
                      <span className="font-semibold text-foreground tabular-nums">{clampedProgress}%</span>
                    </div>
                    <div className="relative mt-2.5 flex h-3.5 items-center">
                      <div className="h-2 w-full rounded-full" style={tickTrackBg} />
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
                    <h3 className="mb-2.5 text-xs font-semibold text-foreground">Upcoming</h3>
                    <ul className="space-y-2.5">
                      {UPCOMING_EVENTS.map((ev) => (
                        <li key={ev.id} className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card shadow-2xs">
                            {ev.icon === 'clock' && <Clock className="h-4 w-4 text-blue-500" />}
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
                    className="relative overflow-hidden rounded-xl border border-border p-3.5"
                    style={{
                      background:
                        theme === 'dark'
                          ? 'radial-gradient(circle at 92% 14%, rgba(99, 102, 241, 0.35) 0%, transparent 58%), hsl(var(--muted))'
                          : 'radial-gradient(circle at 92% 14%, rgba(129, 140, 248, 0.42) 0%, rgba(199, 210, 254, 0.25) 38%, rgba(244, 244, 248, 0.9) 75%)',
                    }}
                  >
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute right-0 top-0 h-24 w-28"
                      style={{
                        maskImage: 'radial-gradient(circle at 85% 18%, black 0%, transparent 72%)',
                        WebkitMaskImage: 'radial-gradient(circle at 85% 18%, black 0%, transparent 72%)',
                      }}
                    >
                      <defs>
                        <pattern id={`recap-dots-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
                          <circle cx="2" cy="2" r="1.1" fill="rgba(255,255,255,0.65)" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill={`url(#recap-dots-${uid})`} />
                    </svg>

                    <div className="relative flex items-center justify-between">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-foreground shadow-2xs">
                        <Sparkles className="h-3.5 w-3.5" />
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

                    <h3 className="relative mt-3 text-xs font-semibold text-foreground">Your week, summarized</h3>
                    <p className="relative mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      6 items closed and 2 due today. Get a quick recap before standup.
                    </p>

                    {recapState === 'generated' ? (
                      <ul className="relative mt-2.5 space-y-1 rounded-lg border border-border bg-card p-2.5 text-[11px] text-foreground">
                        <li>• KST-27 & 5 sprint tasks closed ahead of schedule.</li>
                        <li>• Priya leads cycle velocity at 87% (+12%).</li>
                        <li>• Follow up on OKRs Q4 retention risk before 3:00 PM.</li>
                      </ul>
                    ) : (
                      <div className="relative mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setRecapState('generated')}
                          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-[11px] font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Generate recap</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRecapState('dismissed')}
                          className="inline-flex h-7 items-center rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:bg-muted"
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

        {/* Non-intrusive Action Toast */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8 }}
              className="pointer-events-none absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-full bg-primary px-3 py-1.5 text-[11px] font-medium text-primary-foreground shadow-md"
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

WorkspaceSprintDashboard.displayName = 'WorkspaceSprintDashboard';

export const component = WorkspaceSprintDashboard;
export const Component = WorkspaceSprintDashboard;
export default WorkspaceSprintDashboard;