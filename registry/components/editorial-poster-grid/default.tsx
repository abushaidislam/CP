'use client';

import * as React from 'react';
import {
  EditorialPosterGrid,
  type EditorialPosterGridProps,
  type PosterGridTheme,
} from '@/components/ui/component';

const settings = {
  brandTag: '#formacraft',
  copyright: '©2022',
  accentColor: '#FD601D',
  theme: 'auto',
  interactive: true,
};

function resolveTheme(value: unknown): PosterGridTheme {
  if (value === 'light' || value === 'dark' || value === 'auto') {
    return value;
  }
  return 'auto';
}

export function Demo(props: Partial<EditorialPosterGridProps>) {
  const merged = { ...settings, ...props };

  return (
    <div className="w-full flex items-center justify-center py-6 px-4">
      <EditorialPosterGrid
        brandTag={typeof merged.brandTag === 'string' ? merged.brandTag : settings.brandTag}
        copyright={typeof merged.copyright === 'string' ? merged.copyright : settings.copyright}
        accentColor={
          typeof merged.accentColor === 'string' ? merged.accentColor : settings.accentColor
        }
        theme={resolveTheme(merged.theme)}
        interactive={
          typeof merged.interactive === 'boolean' ? merged.interactive : settings.interactive
        }
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;