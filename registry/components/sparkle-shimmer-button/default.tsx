'use client';

import * as React from 'react';
import {
  SparkleShimmerButton,
  type SparkleShimmerTheme,
  type SparkleShimmerTrigger,
} from '@/components/ui/component';

const settings = {
  theme: 'auto',
  shimmerTrigger: 'hover',
  showSparkles: true,
  sweepDuration: 0.72,
  borderWidth: 1,
};

export interface SparkleShimmerDemoProps {
  theme?: SparkleShimmerTheme;
  shimmerTrigger?: SparkleShimmerTrigger;
  showSparkles?: boolean;
  sweepDuration?: number;
  borderWidth?: number;
}

export default function SparkleShimmerButtonDemo(props: SparkleShimmerDemoProps) {
  const merged = { ...settings, ...props };
  const theme: SparkleShimmerTheme =
    merged.theme === 'light' || merged.theme === 'dark' || merged.theme === 'auto'
      ? merged.theme
      : 'auto';
  const shimmerTrigger: SparkleShimmerTrigger =
    merged.shimmerTrigger === 'hover' ||
    merged.shimmerTrigger === 'loop' ||
    merged.shimmerTrigger === 'press'
      ? merged.shimmerTrigger
      : 'hover';
  const showSparkles = Boolean(merged.showSparkles);
  const sweepDuration = Number.isFinite(Number(merged.sweepDuration))
    ? Number(merged.sweepDuration)
    : 0.72;
  const borderWidth = Number.isFinite(Number(merged.borderWidth))
    ? Number(merged.borderWidth)
    : 1;

  return (
    <div className="flex min-h-[220px] w-full items-center justify-center p-8">
      <SparkleShimmerButton
        theme={theme}
        shimmerTrigger={shimmerTrigger}
        showSparkles={showSparkles}
        sweepDuration={sweepDuration}
        borderWidth={borderWidth}
      />
    </div>
  );
}

export const Demo = SparkleShimmerButtonDemo;
export const demo = SparkleShimmerButtonDemo;