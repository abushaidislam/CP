'use client';

import * as React from 'react';
import { LuminousWallet3D } from '@/components/ui/component';

const settings = {
  size: 420,
  accentColor: '#29adfa',
  glowIntensity: 1.0,
  grainAmount: 0.11,
  reflectionOpacity: 0.85,
  interactive: true,
  tiltStrength: 1.0,
  showBackdrop: true,
};

export default function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };

  const size = typeof merged.size === 'number' && Number.isFinite(merged.size) ? merged.size : 420;
  const accentColor =
    typeof merged.accentColor === 'string' && merged.accentColor.trim().length > 0
      ? merged.accentColor
      : '#29adfa';
  const glowIntensity =
    typeof merged.glowIntensity === 'number' && Number.isFinite(merged.glowIntensity)
      ? merged.glowIntensity
      : 1.0;
  const grainAmount =
    typeof merged.grainAmount === 'number' && Number.isFinite(merged.grainAmount)
      ? merged.grainAmount
      : 0.11;
  const reflectionOpacity =
    typeof merged.reflectionOpacity === 'number' && Number.isFinite(merged.reflectionOpacity)
      ? merged.reflectionOpacity
      : 0.85;
  const interactive = typeof merged.interactive === 'boolean' ? merged.interactive : true;
  const tiltStrength =
    typeof merged.tiltStrength === 'number' && Number.isFinite(merged.tiltStrength)
      ? merged.tiltStrength
      : 1.0;
  const showBackdrop = typeof merged.showBackdrop === 'boolean' ? merged.showBackdrop : true;

  return (
    <div className="flex min-h-[480px] w-full items-center justify-center p-6">
      <LuminousWallet3D
        size={size}
        accentColor={accentColor}
        glowIntensity={glowIntensity}
        grainAmount={grainAmount}
        reflectionOpacity={reflectionOpacity}
        interactive={interactive}
        tiltStrength={tiltStrength}
        showBackdrop={showBackdrop}
      />
    </div>
  );
}

export const demo = Demo;
export { Demo };