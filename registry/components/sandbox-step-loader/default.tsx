'use client';

import * as React from 'react';
import {
  SandboxStepLoader,
  type SandboxStepLoaderSize,
  type SandboxStepLoaderVariant,
} from '@/components/ui/component';

const settings = {
  intervalMs: 2200,
  size: 'md',
  variant: 'minimal',
  showProgress: true,
  loop: true,
};

interface DemoProps {
  intervalMs?: number;
  size?: string;
  variant?: string;
  showProgress?: boolean;
  loop?: boolean;
}

const VALID_SIZES: SandboxStepLoaderSize[] = ['sm', 'md', 'lg'];
const VALID_VARIANTS: SandboxStepLoaderVariant[] = ['minimal', 'card'];

export function Demo(props: DemoProps) {
  const merged = { ...settings, ...props };
  const safeSize: SandboxStepLoaderSize = VALID_SIZES.includes(
    merged.size as SandboxStepLoaderSize,
  )
    ? (merged.size as SandboxStepLoaderSize)
    : 'md';
  const safeVariant: SandboxStepLoaderVariant = VALID_VARIANTS.includes(
    merged.variant as SandboxStepLoaderVariant,
  )
    ? (merged.variant as SandboxStepLoaderVariant)
    : 'minimal';

  return (
    <div className="flex min-h-[260px] w-full items-center justify-center p-6">
      <SandboxStepLoader
        intervalMs={merged.intervalMs}
        size={safeSize}
        variant={safeVariant}
        showProgress={merged.showProgress}
        loop={merged.loop}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;