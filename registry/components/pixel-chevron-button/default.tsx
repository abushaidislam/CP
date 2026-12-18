'use client';

import React from 'react';
import { PixelChevronButton } from '@/components/ui/component';

const settings = {
  label: 'CREATE',
  accentPreset: 'electric-indigo',
  size: 'lg',
  radius: 'sharp',
};

export default function Demo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  return (
    <div className="flex min-h-[240px] w-full items-center justify-center p-6">
      <PixelChevronButton
        label={config.label}
        accentPreset={
          config.accentPreset as
            | 'electric-indigo'
            | 'cobalt-cyan'
            | 'obsidian-lime'
            | 'crimson-pulse'
        }
        size={config.size as 'sm' | 'md' | 'lg'}
        radius={config.radius as 'sharp' | 'subtle' | 'rounded'}
      />
    </div>
  );
}

export const demo = Demo;