'use client';

import { MembershipFeatureGrid } from '@/components/ui/component';

const settings = {
  brandName: 'looply',
  paymentAmount: '$99.59',
  theme: 'auto',
  interactive: true,
};

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };
  const safeTheme =
    merged.theme === 'light' || merged.theme === 'dark' ? merged.theme : 'auto';

  return (
    <div className="mx-auto flex min-h-96 w-full max-w-6xl items-center justify-center p-4 sm:p-6">
      <MembershipFeatureGrid
        brandName={merged.brandName}
        paymentAmount={merged.paymentAmount}
        theme={safeTheme}
        interactive={Boolean(merged.interactive)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;