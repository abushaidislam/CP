'use client';

import * as React from 'react';
import {
  ShipOrderButton,
  type ShipOrderSize,
  type ShipOrderSpeed,
} from '@/components/ui/component';

const settings = {
  size: 'md',
  speed: 'normal',
  cabColor: '#2563EB',
  allowReplay: true,
};

const VALID_SIZES: ShipOrderSize[] = ['sm', 'md', 'lg'];
const VALID_SPEEDS: ShipOrderSpeed[] = ['slow', 'normal', 'fast'];

export interface ShipOrderButtonDemoProps {
  size?: string;
  speed?: string;
  cabColor?: string;
  allowReplay?: boolean;
}

export function Demo(props: ShipOrderButtonDemoProps) {
  const merged = { ...settings, ...props };
  const resolvedSize: ShipOrderSize = VALID_SIZES.includes(merged.size as ShipOrderSize)
    ? (merged.size as ShipOrderSize)
    : 'md';
  const resolvedSpeed: ShipOrderSpeed = VALID_SPEEDS.includes(merged.speed as ShipOrderSpeed)
    ? (merged.speed as ShipOrderSpeed)
    : 'normal';

  return (
    <div className="flex min-h-[220px] w-full items-center justify-center p-8">
      <ShipOrderButton
        size={resolvedSize}
        speed={resolvedSpeed}
        cabColor={typeof merged.cabColor === 'string' ? merged.cabColor : '#2563EB'}
        allowReplay={Boolean(merged.allowReplay)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;