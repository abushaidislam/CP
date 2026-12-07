'use client';

import * as React from 'react';
import { ArchitecturalScrollHero } from '@/components/ui/component';

const settings = {
  brandName: 'FORMERA',
  headline: 'Shaping Places\nTogether',
  autoPlay: false,
  showHeader: true,
  scrollHeightVh: 280,
};

export interface ArchitecturalScrollHeroDemoProps {
  brandName?: string;
  headline?: string;
  autoPlay?: boolean;
  showHeader?: boolean;
  scrollHeightVh?: number;
}

export default function Demo(props: ArchitecturalScrollHeroDemoProps = {}) {
  const merged = { ...settings, ...props };
  const safeScrollHeight =
    typeof merged.scrollHeightVh === 'number' &&
    Number.isFinite(merged.scrollHeightVh)
      ? Math.min(400, Math.max(180, merged.scrollHeightVh))
      : 280;

  return (
    <div className="w-full">
      <ArchitecturalScrollHero
        brandName={
          typeof merged.brandName === 'string' && merged.brandName.trim()
            ? merged.brandName
            : settings.brandName
        }
        headline={
          typeof merged.headline === 'string' && merged.headline.trim()
            ? merged.headline
            : settings.headline
        }
        autoPlay={Boolean(merged.autoPlay)}
        showHeader={Boolean(merged.showHeader)}
        scrollHeightVh={safeScrollHeight}
      />
    </div>
  );
}

export { Demo, Demo as demo };