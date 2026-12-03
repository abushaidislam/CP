'use client';

import React, { useEffect, useState } from 'react';
import {
  DEFAULT_ACTIONS,
  MonochromeMegaNavbar,
  type NavbarTheme,
} from '@/components/ui/component';

const settings = {
  theme: 'auto',
  brandName: 'Vektor',
  openOnHover: true,
  showDemoButton: true,
  defaultOpenMenu: 'none',
};

type DemoSettings = Partial<typeof settings>;

function resolveTheme(value: unknown): NavbarTheme {
  if (value === 'light' || value === 'dark' || value === 'auto') {
    return value;
  }
  return 'auto';
}

function resolveInitialMenu(value: unknown): string | null {
  if (value === 'products' || value === 'resources') {
    return value;
  }
  return null;
}

export function Demo(props: DemoSettings = {}) {
  const merged = { ...settings, ...props };
  const resolvedTheme = resolveTheme(merged.theme);
  const initialMenu = resolveInitialMenu(merged.defaultOpenMenu);

  const [activeMenuId, setActiveMenuId] = useState<string | null>(initialMenu);
  const [lastSelected, setLastSelected] = useState<string | null>(null);

  useEffect(() => {
    setActiveMenuId(initialMenu);
  }, [initialMenu]);

  const actions = merged.showDemoButton
    ? DEFAULT_ACTIONS
    : DEFAULT_ACTIONS.filter((action) => action.id !== 'get-a-demo');

  return (
    <div className="min-h-[420px] w-full">
      <MonochromeMegaNavbar
        theme={resolvedTheme}
        brandName={typeof merged.brandName === 'string' && merged.brandName.trim() ? merged.brandName : 'Vektor'}
        openOnHover={Boolean(merged.openOnHover)}
        actions={actions}
        activeMenuId={activeMenuId}
        onActiveMenuChange={setActiveMenuId}
        onNavigate={(payload) => {
          setLastSelected(`${payload.label} (${payload.href ?? '#'})`);
        }}
      />

      {lastSelected && (
        <div className="mx-auto max-w-[1440px] px-6 pt-6 sm:px-10 lg:px-14">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Navigated to <span className="font-medium text-zinc-900 dark:text-zinc-100">{lastSelected}</span>
          </p>
        </div>
      )}
    </div>
  );
}

export const demo = Demo;
export default Demo;