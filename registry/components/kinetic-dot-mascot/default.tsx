'use client';

import * as React from 'react';
import {
  KineticDotMascot,
  type KineticDotMascotProps,
  type MascotPose,
  type MascotTheme,
} from '@/components/ui/component';

const settings = {
  size: 180,
  speed: 1,
  loop: true,
  playing: true,
  pose: 'sequence',
  dotRadius: 7.75,
  showBackdrop: true,
  theme: 'auto',
};

const VALID_POSES: readonly MascotPose[] = ['sequence', 'ring', 'stand', 'wave', 'crouch', 'leap'];
const VALID_THEMES: readonly MascotTheme[] = ['auto', 'light', 'dark'];

export function Demo(props: Partial<KineticDotMascotProps>) {
  const merged = { ...settings, ...props };
  const pose: MascotPose = VALID_POSES.includes(merged.pose as MascotPose)
    ? (merged.pose as MascotPose)
    : 'sequence';
  const theme: MascotTheme = VALID_THEMES.includes(merged.theme as MascotTheme)
    ? (merged.theme as MascotTheme)
    : 'auto';

  return (
    <div className="flex min-h-[460px] w-full items-center justify-center p-6">
      <KineticDotMascot
        size={Number(merged.size)}
        speed={Number(merged.speed)}
        loop={Boolean(merged.loop)}
        playing={Boolean(merged.playing)}
        pose={pose}
        dotRadius={Number(merged.dotRadius)}
        showBackdrop={Boolean(merged.showBackdrop)}
        theme={theme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;