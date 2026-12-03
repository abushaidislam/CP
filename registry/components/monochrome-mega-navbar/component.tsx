'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export type NavbarTheme = 'auto' | 'light' | 'dark';

export interface MegaMenuLinkItem {
  id: string;
  label: string;
  href?: string;
  external?: boolean;
}

export interface MegaMenuColumn {
  id: string;
  heading: string;
  items: MegaMenuLinkItem[];
}

export interface MegaNavItem {
  id: string;
  label: string;
  href?: string;
  columns?: MegaMenuColumn[];
}

export interface NavbarAction {
  id: string;
  label: string;
  href?: string;
  variant: 'secondary' | 'primary';
}

export interface MonochromeMegaNavbarProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** Color theme mode. Defaults to 'auto' to follow the host dark/light class. */
  theme?: NavbarTheme;
  /** Accessible brand name used for aria-labels and default logo title. */
  brandName?: string;
  /** Custom brand logo node. Replaces the default geometric Vektor mark. */
  brandLogo?: React.ReactNode;
  /** Brand link href. */
  brandHref?: string;
  /** Primary navigation items (with optional mega-menu columns). */
  navItems?: MegaNavItem[];
  /** Right-aligned CTA buttons. */
  actions?: NavbarAction[];
  /** Controlled active mega-menu ID. */
  activeMenuId?: string | null;
  /** Initial uncontrolled active mega-menu ID. */
  defaultActiveMenuId?: string | null;
  /** Callback fired when active mega-menu changes. */
  onActiveMenuChange?: (menuId: string | null) => void;
  /** Whether hovering a dropdown trigger opens the mega-menu on desktop. */
  openOnHover?: boolean;
  /** Whether the navbar sticks to the top of its scroll container. */
  sticky?: boolean;
  /** Callback fired when any nav item, mega-menu link, logo, or action is clicked. */
  onNavigate?: (payload: {
    id: string;
    label: string;
    href?: string;
    source: 'brand' | 'nav' | 'menu-item' | 'action';
  }) => void;
}

export const DEFAULT_NAV_ITEMS: MegaNavItem[] = [
  {
    id: 'products',
    label: 'Products',
    columns: [
      {
        id: 'agent-stack',
        heading: 'Agent Stack',
        items: [
          { id: 'ai-sdk', label: 'AI SDK', href: '#ai-sdk' },
          { id: 'ai-gateway', label: 'AI Gateway', href: '#ai-gateway' },
          { id: 'sandbox', label: 'Sandbox', href: '#sandbox' },
          { id: 'passport', label: 'Passport', href: '#passport' },
          { id: 'connect', label: 'Connect', href: '#connect' },
          { id: 'pulse', label: 'Pulse', href: '#pulse' },
        ],
      },
      {
        id: 'core-platform',
        heading: 'Core Platform',
        items: [
          { id: 'build-and-deploy', label: 'Build and deploy', href: '#build-and-deploy' },
          { id: 'vektor-ci', label: 'Vektor CI', href: '#vektor-ci' },
          { id: 'fluid-compute', label: 'Fluid Compute', href: '#fluid-compute' },
          { id: 'content-delivery', label: 'Content Delivery', href: '#content-delivery' },
          { id: 'observability', label: 'Observability', href: '#observability' },
          { id: 'workflows', label: 'Workflows', href: '#workflows' },
          { id: 'security', label: 'Security', href: '#security' },
        ],
      },
      {
        id: 'tools',
        heading: 'Tools',
        items: [
          { id: 'edgekit', label: 'EdgeKit', href: '#edgekit' },
          { id: 'vektor-agent', label: 'Vektor Agent', href: '#vektor-agent' },
          { id: 'vektor-plugin', label: 'Vektor Plugin', href: '#vektor-plugin' },
          { id: 'open-source', label: 'Open Source', href: '#open-source' },
          { id: 'domains', label: 'Domains', href: '#domains', external: true },
          { id: 'studio', label: 'Studio', href: '#studio', external: true },
        ],
      },
    ],
  },
  {
    id: 'resources',
    label: 'Resources',
    columns: [
      {
        id: 'learn',
        heading: 'Learn',
        items: [
          { id: 'docs', label: 'Docs', href: '#docs' },
          { id: 'about', label: 'About', href: '#about' },
          { id: 'blog', label: 'Blog', href: '#blog' },
          { id: 'changelog', label: 'Changelog', href: '#changelog' },
          { id: 'knowledge-base', label: 'Knowledge Base', href: '#knowledge-base' },
        ],
      },
      {
        id: 'build',
        heading: 'Build',
        items: [
          { id: 'ai-apps', label: 'AI Apps', href: '#ai-apps' },
          { id: 'web-apps', label: 'Web Apps', href: '#web-apps' },
          { id: 'marketing-sites', label: 'Marketing Sites', href: '#marketing-sites' },
          { id: 'platforms', label: 'Platforms', href: '#platforms' },
          { id: 'commerce', label: 'Commerce', href: '#commerce' },
        ],
      },
      {
        id: 'explore',
        heading: 'Explore',
        items: [
          { id: 'customers', label: 'Customers', href: '#customers' },
          { id: 'marketplace', label: 'Marketplace', href: '#marketplace' },
          { id: 'partner-finder', label: 'Partner Finder', href: '#partner-finder' },
          { id: 'cloud-partners', label: 'Cloud Partners', href: '#cloud-partners' },
          { id: 'community', label: 'Community', href: '#community', external: true },
        ],
      },
    ],
  },
  {
    id: 'enterprise',
    label: 'Enterprise',
    href: '#enterprise',
  },
  {
    id: 'pricing',
    label: 'Pricing',
    href: '#pricing',
  },
];

export const DEFAULT_ACTIONS: NavbarAction[] = [
  { id: 'get-a-demo', label: 'Get a Demo', href: '#demo', variant: 'secondary' },
  { id: 'log-in', label: 'Log In', href: '#login', variant: 'secondary' },
  { id: 'sign-up', label: 'Sign Up', href: '#signup', variant: 'primary' },
];

const THEME_TOKENS: Record<
  NavbarTheme,
  {
    surface: string;
    border: string;
    logo: string;
    navIdle: string;
    navActive: string;
    colHeading: string;
    menuLink: string;
    menuLinkDim: string;
    menuLinkHover: string;
    secondaryBtn: string;
    primaryBtn: string;
    mobileDivider: string;
    focusRing: string;
  }
> = {
  auto: {
    surface: 'bg-white dark:bg-black text-zinc-950 dark:text-zinc-100',
    border: 'border-zinc-200 dark:border-zinc-800',
    logo: 'text-zinc-950 dark:text-zinc-100',
    navIdle: 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white',
    navActive: 'text-zinc-950 dark:text-white',
    colHeading: 'text-zinc-500 dark:text-zinc-400',
    menuLink: 'text-zinc-900 dark:text-zinc-100',
    menuLinkDim: 'group-hover/col:text-zinc-400 dark:group-hover/col:text-zinc-500',
    menuLinkHover: 'hover:!text-zinc-950 dark:hover:!text-white',
    secondaryBtn:
      'bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900',
    primaryBtn:
      'bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-white',
    mobileDivider: 'border-zinc-200/80 dark:border-zinc-800/80',
    focusRing:
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-zinc-100/50',
  },
  light: {
    surface: 'bg-white text-zinc-950',
    border: 'border-zinc-200',
    logo: 'text-zinc-950',
    navIdle: 'text-zinc-500 hover:text-zinc-950',
    navActive: 'text-zinc-950',
    colHeading: 'text-zinc-500',
    menuLink: 'text-zinc-900',
    menuLinkDim: 'group-hover/col:text-zinc-400',
    menuLinkHover: 'hover:!text-zinc-950',
    secondaryBtn:
      'bg-white border border-zinc-200 text-zinc-900 hover:bg-zinc-100',
    primaryBtn: 'bg-zinc-950 text-white hover:bg-zinc-800',
    mobileDivider: 'border-zinc-200/80',
    focusRing: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40',
  },
  dark: {
    surface: 'bg-black text-zinc-100',
    border: 'border-zinc-800',
    logo: 'text-zinc-100',
    navIdle: 'text-zinc-400 hover:text-white',
    navActive: 'text-white',
    colHeading: 'text-zinc-400',
    menuLink: 'text-zinc-100',
    menuLinkDim: 'group-hover/col:text-zinc-500',
    menuLinkHover: 'hover:!text-white',
    secondaryBtn:
      'bg-zinc-950 border border-zinc-800 text-zinc-100 hover:bg-zinc-900',
    primaryBtn: 'bg-zinc-100 text-zinc-950 hover:bg-white',
    mobileDivider: 'border-zinc-800/80',
    focusRing: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-100/50',
  },
};

function DefaultBrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 22"
      fill="none"
      aria-hidden="true"
      className={cn('h-[19px] w-[22px] shrink-0', className)}
    >
      <path
        d="M12 1.2L22.8 20.2H15.8L12 13.4L8.2 20.2H1.2L12 1.2Z"
        fill="currentColor"
      />
    </svg>
  );
}

const EASE_SNAPPY: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const MonochromeMegaNavbar = React.forwardRef<HTMLElement, MonochromeMegaNavbarProps>(
  function MonochromeMegaNavbar(
    {
      theme = 'auto',
      brandName = 'Vektor',
      brandLogo,
      brandHref = '#home',
      navItems = DEFAULT_NAV_ITEMS,
      actions = DEFAULT_ACTIONS,
      activeMenuId: controlledActiveMenuId,
      defaultActiveMenuId = null,
      onActiveMenuChange,
      openOnHover = true,
      sticky = false,
      onNavigate,
      className,
      ...rest
    },
    ref
  ) {
    const prefersReducedMotion = useReducedMotion();
    const rawId = useId();
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

    const isControlled = controlledActiveMenuId !== undefined;
    const [uncontrolledActiveId, setUncontrolledActiveId] = useState<string | null>(
      defaultActiveMenuId
    );
    const activeMenuId = isControlled ? controlledActiveMenuId : uncontrolledActiveId;

    const [mobileOpen, setMobileOpen] = useState(false);
    const [mobileExpandedId, setMobileExpandedId] = useState<string | null>(null);
    const [slideDirection, setSlideDirection] = useState<number>(0);

    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const headerWrapperRef = useRef<HTMLDivElement | null>(null);
    const triggerRefs = useRef(new Map<string, HTMLButtonElement | null>());
    const prevMenuIndexRef = useRef<number>(-1);

    const tokens = THEME_TOKENS[theme] ?? THEME_TOKENS.auto;

    const clearCloseTimer = useCallback(() => {
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    }, []);

    const setActiveMenu = useCallback(
      (nextId: string | null) => {
        clearCloseTimer();
        if (nextId !== null) {
          const nextIdx = navItems.findIndex((item) => item.id === nextId);
          if (prevMenuIndexRef.current !== -1 && nextIdx !== -1 && nextIdx !== prevMenuIndexRef.current) {
            setSlideDirection(nextIdx > prevMenuIndexRef.current ? 1 : -1);
          } else {
            setSlideDirection(0);
          }
          prevMenuIndexRef.current = nextIdx;
        } else {
          prevMenuIndexRef.current = -1;
          setSlideDirection(0);
        }

        if (!isControlled) {
          setUncontrolledActiveId(nextId);
        }
        onActiveMenuChange?.(nextId);
      },
      [clearCloseTimer, isControlled, navItems, onActiveMenuChange]
    );

    const scheduleClose = useCallback(() => {
      clearCloseTimer();
      closeTimerRef.current = setTimeout(() => {
        setActiveMenu(null);
      }, 90);
    }, [clearCloseTimer, setActiveMenu]);

    useEffect(() => {
      return () => {
        clearCloseTimer();
      };
    }, [clearCloseTimer]);

    useEffect(() => {
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          if (activeMenuId) {
            const trigger = triggerRefs.current.get(activeMenuId);
            setActiveMenu(null);
            trigger?.focus();
          } else if (mobileOpen) {
            setMobileOpen(false);
          }
        }
      };

      const handlePointerDown = (event: MouseEvent) => {
        if (
          activeMenuId &&
          headerWrapperRef.current &&
          !headerWrapperRef.current.contains(event.target as Node)
        ) {
          setActiveMenu(null);
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('mousedown', handlePointerDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('mousedown', handlePointerDown);
      };
    }, [activeMenuId, mobileOpen, setActiveMenu]);

    const activeNavItem =
      navItems.find((item) => item.id === activeMenuId && item.columns && item.columns.length > 0) ??
      null;
    const isMegaOpen = activeNavItem !== null;

    const handleLinkActivation = (
      event: React.MouseEvent<HTMLAnchorElement>,
      payload: {
        id: string;
        label: string;
        href?: string;
        source: 'brand' | 'nav' | 'menu-item' | 'action';
      }
    ) => {
      if (onNavigate) {
        event.preventDefault();
        onNavigate(payload);
      }
      if (payload.source === 'menu-item' || payload.source === 'nav') {
        setActiveMenu(null);
        setMobileOpen(false);
      }
    };

    const motionDuration = prefersReducedMotion ? 0 : 0.17;
    const contentDuration = prefersReducedMotion ? 0 : 0.12;

    return (
      <header
        ref={ref}
        className={cn(
          'relative z-40 w-full font-sans antialiased',
          sticky && 'sticky top-0 z-50',
          tokens.surface,
          className
        )}
        {...rest}
      >
        <div
          ref={headerWrapperRef}
          onMouseEnter={clearCloseTimer}
          onMouseLeave={() => {
            if (openOnHover && isMegaOpen) {
              scheduleClose();
            }
          }}
          className="relative w-full"
        >
          {/* Top Navigation Bar */}
          <div
            className={cn(
              'relative z-20 w-full border-b',
              tokens.surface,
              isMegaOpen ? 'md:border-transparent' : '',
              tokens.border
            )}
          >
            <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between px-6 sm:px-10 lg:px-14">
              {/* Left Group: Brand Logo + Primary Navigation */}
              <div className="flex items-center gap-8 lg:gap-9">
                <a
                  href={brandHref}
                  aria-label={`${brandName} Home`}
                  onClick={(e) =>
                    handleLinkActivation(e, {
                      id: 'brand',
                      label: brandName,
                      href: brandHref,
                      source: 'brand',
                    })
                  }
                  className={cn(
                    'inline-flex items-center rounded-sm py-1',
                    tokens.logo,
                    tokens.focusRing
                  )}
                >
                  {brandLogo ?? <DefaultBrandMark />}
                </a>

                <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6 lg:gap-7">
                  {navItems.map((item) => {
                    const hasMenu = Boolean(item.columns && item.columns.length > 0);
                    const isActive = activeMenuId === item.id;

                    if (hasMenu) {
                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            triggerRefs.current.set(item.id, el);
                          }}
                          type="button"
                          aria-expanded={isActive}
                          aria-controls={`${safeId}-panel-${item.id}`}
                          onMouseEnter={() => {
                            if (openOnHover) {
                              setActiveMenu(item.id);
                            }
                          }}
                          onClick={() => {
                            setActiveMenu(isActive ? null : item.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowDown' && !isActive) {
                              e.preventDefault();
                              setActiveMenu(item.id);
                            }
                          }}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-sm py-2 text-[14px] leading-none font-normal tracking-[-0.01em] cursor-pointer select-none',
                            isActive ? tokens.navActive : tokens.navIdle,
                            tokens.focusRing
                          )}
                        >
                          <span>{item.label}</span>
                          <ChevronDown
                            aria-hidden="true"
                            strokeWidth={1.75}
                            className={cn(
                              'h-3.5 w-3.5 transition-transform duration-200 ease-out',
                              isActive && 'rotate-180'
                            )}
                          />
                        </button>
                      );
                    }

                    return (
                      <a
                        key={item.id}
                        href={item.href ?? '#'}
                        onMouseEnter={() => {
                          if (openOnHover && isMegaOpen) {
                            setActiveMenu(null);
                          }
                        }}
                        onClick={(e) =>
                          handleLinkActivation(e, {
                            id: item.id,
                            label: item.label,
                            href: item.href,
                            source: 'nav',
                          })
                        }
                        className={cn(
                          'inline-flex items-center rounded-sm py-2 text-[14px] leading-none font-normal tracking-[-0.01em]',
                          tokens.navIdle,
                          tokens.focusRing
                        )}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </nav>
              </div>

              {/* Right Group: Action Buttons + Mobile Toggle */}
              <div className="flex items-center gap-2.5">
                <div className="hidden sm:flex items-center gap-2.5">
                  {actions.map((action) => (
                    <a
                      key={action.id}
                      href={action.href ?? '#'}
                      onMouseEnter={() => {
                        if (openOnHover && isMegaOpen) {
                          setActiveMenu(null);
                        }
                      }}
                      onClick={(e) =>
                        handleLinkActivation(e, {
                          id: action.id,
                          label: action.label,
                          href: action.href,
                          source: 'action',
                        })
                      }
                      className={cn(
                        'inline-flex h-8 items-center justify-center rounded-md px-3 text-[13px] leading-none font-medium tracking-[-0.01em] whitespace-nowrap',
                        action.variant === 'primary' ? tokens.primaryBtn : tokens.secondaryBtn,
                        tokens.focusRing
                      )}
                    >
                      {action.label}
                    </a>
                  ))}
                </div>

                <button
                  type="button"
                  aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={mobileOpen}
                  aria-controls={`${safeId}-mobile-drawer`}
                  onClick={() => setMobileOpen((prev) => !prev)}
                  className={cn(
                    'inline-flex h-8 w-8 items-center justify-center rounded-md md:hidden',
                    tokens.secondaryBtn,
                    tokens.focusRing
                  )}
                >
                  {mobileOpen ? (
                    <X aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <Menu aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Desktop Unified Mega-Menu Overlay (zero layout shift, unified bottom hairline) */}
          <AnimatePresence initial={false}>
            {isMegaOpen && activeNavItem?.columns && (
              <motion.div
                key="mega-menu-drawer"
                id={`${safeId}-panel-${activeNavItem.id}`}
                role="region"
                aria-label={`${activeNavItem.label} menu`}
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }
                }
                animate={{ height: 'auto', opacity: 1 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                }
                transition={{ duration: motionDuration, ease: EASE_SNAPPY }}
                className={cn(
                  'absolute left-0 right-0 top-full z-30 hidden overflow-hidden border-b md:block',
                  tokens.surface,
                  tokens.border
                )}
              >
                <div className="mx-auto w-full max-w-[1440px] px-6 pt-2.5 pb-11 sm:px-10 lg:px-14">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeNavItem.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, x: slideDirection * 8 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: slideDirection * -6 }
                      }
                      transition={{ duration: contentDuration, ease: EASE_SNAPPY }}
                      className="grid max-w-[820px] grid-cols-3 gap-x-12 lg:gap-x-16"
                    >
                      {activeNavItem.columns.map((column) => (
                        <div key={column.id} className="min-w-0">
                          <h3
                            className={cn(
                              'mb-3.5 text-[13px] leading-tight font-normal tracking-[-0.01em]',
                              tokens.colHeading
                            )}
                          >
                            {column.heading}
                          </h3>
                          <ul className="group/col flex flex-col gap-2.5">
                            {column.items.map((link) => (
                              <li key={link.id}>
                                <a
                                  href={link.href ?? '#'}
                                  target={link.external && !onNavigate ? '_blank' : undefined}
                                  rel={
                                    link.external && !onNavigate
                                      ? 'noopener noreferrer'
                                      : undefined
                                  }
                                  onClick={(e) =>
                                    handleLinkActivation(e, {
                                      id: link.id,
                                      label: link.label,
                                      href: link.href,
                                      source: 'menu-item',
                                    })
                                  }
                                  className={cn(
                                    'group/item inline-flex items-center gap-1.5 rounded-sm text-[18px] leading-[1.3] font-medium tracking-[-0.02em]',
                                    tokens.menuLink,
                                    tokens.menuLinkDim,
                                    tokens.menuLinkHover,
                                    tokens.focusRing
                                  )}
                                >
                                  <span>{link.label}</span>
                                  {link.external && (
                                    <ArrowUpRight
                                      aria-hidden="true"
                                      strokeWidth={2}
                                      className="h-3.5 w-3.5 shrink-0 opacity-80 transition-transform duration-150 group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 group-hover/item:opacity-100"
                                    />
                                  )}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile Navigation Drawer */}
          <AnimatePresence initial={false}>
            {mobileOpen && (
              <motion.div
                key="mobile-drawer"
                id={`${safeId}-mobile-drawer`}
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }
                }
                animate={{ height: 'auto', opacity: 1 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
                }
                transition={{ duration: motionDuration, ease: EASE_SNAPPY }}
                className={cn(
                  'overflow-hidden border-b md:hidden',
                  tokens.surface,
                  tokens.border
                )}
              >
                <div className="space-y-2 px-6 py-4">
                  {navItems.map((item) => {
                    const hasMenu = Boolean(item.columns && item.columns.length > 0);
                    const expanded = mobileExpandedId === item.id;

                    if (hasMenu) {
                      return (
                        <div
                          key={item.id}
                          className={cn('border-b pb-2 last:border-b-0', tokens.mobileDivider)}
                        >
                          <button
                            type="button"
                            aria-expanded={expanded}
                            onClick={() => setMobileExpandedId(expanded ? null : item.id)}
                            className={cn(
                              'flex w-full items-center justify-between py-2 text-left text-[15px] font-medium',
                              expanded ? tokens.navActive : tokens.navIdle,
                              tokens.focusRing
                            )}
                          >
                            <span>{item.label}</span>
                            <ChevronDown
                              aria-hidden="true"
                              className={cn(
                                'h-4 w-4 transition-transform duration-200',
                                expanded && 'rotate-180'
                              )}
                            />
                          </button>

                          {expanded && item.columns && (
                            <div className="mt-2 grid grid-cols-1 gap-5 pb-3 sm:grid-cols-3">
                              {item.columns.map((col) => (
                                <div key={col.id}>
                                  <div
                                    className={cn(
                                      'mb-2 text-[12px] font-normal',
                                      tokens.colHeading
                                    )}
                                  >
                                    {col.heading}
                                  </div>
                                  <ul className="space-y-1.5">
                                    {col.items.map((link) => (
                                      <li key={link.id}>
                                        <a
                                          href={link.href ?? '#'}
                                          onClick={(e) =>
                                            handleLinkActivation(e, {
                                              id: link.id,
                                              label: link.label,
                                              href: link.href,
                                              source: 'menu-item',
                                            })
                                          }
                                          className={cn(
                                            'inline-flex items-center gap-1 text-[15px] font-medium',
                                            tokens.menuLink,
                                            tokens.focusRing
                                          )}
                                        >
                                          <span>{link.label}</span>
                                          {link.external && (
                                            <ArrowUpRight
                                              aria-hidden="true"
                                              className="h-3.5 w-3.5 opacity-80"
                                            />
                                          )}
                                        </a>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <a
                        key={item.id}
                        href={item.href ?? '#'}
                        onClick={(e) =>
                          handleLinkActivation(e, {
                            id: item.id,
                            label: item.label,
                            href: item.href,
                            source: 'nav',
                          })
                        }
                        className={cn(
                          'block border-b py-2 text-[15px] font-medium last:border-b-0',
                          tokens.mobileDivider,
                          tokens.navIdle,
                          tokens.focusRing
                        )}
                      >
                        {item.label}
                      </a>
                    );
                  })}

                  <div className="flex flex-wrap items-center gap-2 pt-3 sm:hidden">
                    {actions.map((action) => (
                      <a
                        key={action.id}
                        href={action.href ?? '#'}
                        onClick={(e) =>
                          handleLinkActivation(e, {
                            id: action.id,
                            label: action.label,
                            href: action.href,
                            source: 'action',
                          })
                        }
                        className={cn(
                          'inline-flex h-9 flex-1 items-center justify-center rounded-md px-3 text-[13px] font-medium whitespace-nowrap',
                          action.variant === 'primary' ? tokens.primaryBtn : tokens.secondaryBtn,
                          tokens.focusRing
                        )}
                      >
                        {action.label}
                      </a>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>
    );
  }
);

MonochromeMegaNavbar.displayName = 'MonochromeMegaNavbar';

export const component = MonochromeMegaNavbar;
export const Component = MonochromeMegaNavbar;
export default MonochromeMegaNavbar;