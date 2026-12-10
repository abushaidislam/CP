'use client';

import * as React from 'react';
import {
  BaselinePhotoMarquee,
  type BaselineMarqueeDirection,
  type BaselinePhotoMarqueeProps,
  type BaselinePhotoRadius,
} from '@/components/ui/component';

const settings = {
  speed: 32,
  gap: 16,
  direction: 'left',
  pauseOnHover: true,
  edgeFade: true,
  showCaptions: true,
  radius: 'sm',
};

function isValidDirection(value: unknown): value is BaselineMarqueeDirection {
  return value === 'left' || value === 'right';
}

function isValidRadius(value: unknown): value is BaselinePhotoRadius {
  return value === 'none' || value === 'sm' || value === 'md' || value === 'lg';
}

export function Demo(props: Partial<BaselinePhotoMarqueeProps>) {
  const merged = { ...settings, ...props };
  const resolvedDirection: BaselineMarqueeDirection = isValidDirection(merged.direction)
    ? merged.direction
    : 'left';
  const resolvedRadius: BaselinePhotoRadius = isValidRadius(merged.radius)
    ? merged.radius
    : 'sm';

  return (
    <div className="flex min-h-[420px] w-full flex-col justify-end bg-background pb-8 pt-12">
      <BaselinePhotoMarquee
        speed={typeof merged.speed === 'number' ? merged.speed : 32}
        gap={typeof merged.gap === 'number' ? merged.gap : 16}
        direction={resolvedDirection}
        pauseOnHover={Boolean(merged.pauseOnHover)}
        edgeFade={Boolean(merged.edgeFade)}
        showCaptions={Boolean(merged.showCaptions)}
        radius={resolvedRadius}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;