'use client';

import * as React from 'react';
import {
  SparkleShimmerButton,
  type SparkleShimmerPreset,
  type SparkleShimmerSize,
  type SparkleShimmerTrigger,
} from '@/components/ui/component';

const settings = {
  preset: 'obsidian',
  size: 'md',
  shimmerTrigger: 'hover',
  simulateAsync: true,
  magnetic: true,
};

export interface SparkleShimmerDemoProps {
  preset?: SparkleShimmerPreset;
  size?: SparkleShimmerSize;
  shimmerTrigger?: SparkleShimmerTrigger;
  simulateAsync?: boolean;
  magnetic?: boolean;
}

export default function SparkleShimmerButtonDemo(props: SparkleShimmerDemoProps) {
  const merged = { ...settings, ...props };
  const preset: SparkleShimmerPreset =
    merged.preset === 'obsidian' ||
    merged.preset === 'chrome' ||
    merged.preset === 'champagne' ||
    merged.preset === 'graphite-lime'
      ? merged.preset
      : 'obsidian';
  const size: SparkleShimmerSize =
    merged.size === 'sm' || merged.size === 'md' || merged.size === 'lg' ? merged.size : 'md';
  const shimmerTrigger: SparkleShimmerTrigger =
    merged.shimmerTrigger === 'hover' ||
    merged.shimmerTrigger === 'loop' ||
    merged.shimmerTrigger === 'press'
      ? merged.shimmerTrigger
      : 'hover';
  const simulateAsync = Boolean(merged.simulateAsync);
  const magnetic = Boolean(merged.magnetic);

  return (
    <div className="flex min-h-[220px] w-full items-center justify-center p-8">
      <SparkleShimmerButton
        preset={preset}
        size={size}
        shimmerTrigger={shimmerTrigger}
        simulateAsync={simulateAsync}
        magnetic={magnetic}
      />
    </div>
  );
}

export const Demo = SparkleShimmerButtonDemo;
export const demo = SparkleShimmerButtonDemo;
