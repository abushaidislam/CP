'use client';

import React from 'react';
import PerformanceAgencyBento, {
  type PerformanceAgencyBentoProps,
} from '@/components/ui/component';

const settings = {
  autoPlay: true,
  animationSpeed: 1,
  interactiveHover: true,
  theme: 'auto',
};

export default function Demo(props: Partial<PerformanceAgencyBentoProps>) {
  const merged = { ...settings, ...props };
  const resolvedTheme: 'auto' | 'light' | 'dark' =
    merged.theme === 'light' || merged.theme === 'dark' ? merged.theme : 'auto';
  const resolvedSpeed =
    typeof merged.animationSpeed === 'number' && Number.isFinite(merged.animationSpeed)
      ? merged.animationSpeed
      : 1;

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-2 sm:p-4">
      <PerformanceAgencyBento
        autoPlay={Boolean(merged.autoPlay)}
        animationSpeed={resolvedSpeed}
        interactiveHover={Boolean(merged.interactiveHover)}
        theme={resolvedTheme}
      />
    </div>
  );
}

export const demo = Demo;
export { Demo };