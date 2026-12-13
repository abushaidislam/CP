'use client';

import * as React from 'react';
import { ParallaxTestimonialShowcase } from '@/components/ui/component';

const settings = {
  cardParallax: 220,
  imageParallax: 8,
  bannerHeight: 580,
  bannerRadius: 24,
  cardRadius: 20,
  theme: 'auto',
};

export interface DemoProps {
  cardParallax?: number;
  imageParallax?: number;
  bannerHeight?: number;
  bannerRadius?: number;
  cardRadius?: number;
  theme?: 'auto' | 'light' | 'dark';
}

export function Demo(props: DemoProps) {
  const merged = { ...settings, ...props };
  const theme =
    merged.theme === 'light' || merged.theme === 'dark' || merged.theme === 'auto'
      ? merged.theme
      : 'auto';

  const cardParallax = Number.isFinite(Number(merged.cardParallax))
    ? Number(merged.cardParallax)
    : settings.cardParallax;
  const imageParallax = Number.isFinite(Number(merged.imageParallax))
    ? Number(merged.imageParallax)
    : settings.imageParallax;
  const bannerHeight = Number.isFinite(Number(merged.bannerHeight))
    ? Number(merged.bannerHeight)
    : settings.bannerHeight;
  const bannerRadius = Number.isFinite(Number(merged.bannerRadius))
    ? Number(merged.bannerRadius)
    : settings.bannerRadius;
  const cardRadius = Number.isFinite(Number(merged.cardRadius))
    ? Number(merged.cardRadius)
    : settings.cardRadius;

  return (
    <div className="w-full">
      <ParallaxTestimonialShowcase
        cardParallax={cardParallax}
        imageParallax={imageParallax}
        bannerHeight={bannerHeight}
        bannerRadius={bannerRadius}
        cardRadius={cardRadius}
        theme={theme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;