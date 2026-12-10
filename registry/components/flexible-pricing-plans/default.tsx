'use client';

import * as React from 'react';
import {
  FlexiblePricingPlans,
  type BillingCycle,
  type PricingTheme,
} from '@/components/ui/component';

const settings = {
  eyebrow: 'OUR PRICING',
  headingPrimary: 'Simple,',
  headingMuted: 'Flexible Plans.',
  subtitle: 'Explore the key features that drive our partners growth.',
  defaultBillingCycle: 'monthly',
  yearlyDiscountPercent: 20,
  showGuideLines: true,
  theme: 'auto',
};

export interface DemoProps {
  eyebrow?: string;
  headingPrimary?: string;
  headingMuted?: string;
  subtitle?: string;
  defaultBillingCycle?: string;
  yearlyDiscountPercent?: number;
  showGuideLines?: boolean;
  theme?: string;
}

export function Demo(props: DemoProps = {}) {
  const merged = { ...settings, ...props };

  const validCycle: BillingCycle =
    merged.defaultBillingCycle === 'yearly' ? 'yearly' : 'monthly';
  const validTheme: PricingTheme =
    merged.theme === 'light' || merged.theme === 'dark' ? merged.theme : 'auto';
  const validDiscount =
    typeof merged.yearlyDiscountPercent === 'number' &&
    Number.isFinite(merged.yearlyDiscountPercent)
      ? Math.min(Math.max(merged.yearlyDiscountPercent, 0), 90)
      : 20;

  return (
    <div className="w-full">
      <FlexiblePricingPlans
        eyebrow={merged.eyebrow}
        headingPrimary={merged.headingPrimary}
        headingMuted={merged.headingMuted}
        subtitle={merged.subtitle}
        defaultBillingCycle={validCycle}
        yearlyDiscountPercent={validDiscount}
        showGuideLines={Boolean(merged.showGuideLines)}
        theme={validTheme}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;