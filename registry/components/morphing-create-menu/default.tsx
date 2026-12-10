'use client';

import * as React from 'react';
import {
  MorphingCreateMenu,
  type MorphingCreateMenuProps,
  type MorphingCreateMenuSize,
  type MorphingCreateMenuVariant,
} from '@/components/ui/component';

const settings = {
  triggerLabel: 'Create New',
  size: 'md',
  variant: 'obsidian',
  closeOnSelect: true,
  disabled: false,
};

function isValidSize(value: unknown): value is MorphingCreateMenuSize {
  return value === 'sm' || value === 'md' || value === 'lg';
}

function isValidVariant(value: unknown): value is MorphingCreateMenuVariant {
  return value === 'obsidian' || value === 'adaptive';
}

export function Demo(props: Partial<MorphingCreateMenuProps>) {
  const merged = { ...settings, ...props };
  const resolvedSize: MorphingCreateMenuSize = isValidSize(merged.size) ? merged.size : 'md';
  const resolvedVariant: MorphingCreateMenuVariant = isValidVariant(merged.variant)
    ? merged.variant
    : 'obsidian';

  return (
    <div className="flex min-h-[300px] w-full items-center justify-center p-6">
      <MorphingCreateMenu
        triggerLabel={typeof merged.triggerLabel === 'string' ? merged.triggerLabel : 'Create New'}
        size={resolvedSize}
        variant={resolvedVariant}
        closeOnSelect={Boolean(merged.closeOnSelect)}
        disabled={Boolean(merged.disabled)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;