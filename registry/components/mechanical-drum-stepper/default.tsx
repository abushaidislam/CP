'use client';

import * as React from 'react';
import { MechanicalDrumStepper } from '@/components/ui/component';

const settings = {
  initialQuantity: 1,
  min: 1,
  max: 9,
  showActionLabel: true,
  theme: 'light',
};

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };
  const safeMin = Number.isFinite(merged.min) ? merged.min : 1;
  const safeMax = Number.isFinite(merged.max) ? merged.max : 9;
  const safeTheme =
    merged.theme === 'dark' || merged.theme === 'auto' ? merged.theme : 'light';

  const [quantity, setQuantity] = React.useState(merged.initialQuantity);

  React.useEffect(() => {
    setQuantity(merged.initialQuantity);
  }, [merged.initialQuantity]);

  return (
    <div className="flex min-h-[380px] w-full items-center justify-center p-8">
      <MechanicalDrumStepper
        value={quantity}
        min={safeMin}
        max={safeMax}
        showActionLabel={Boolean(merged.showActionLabel)}
        theme={safeTheme}
        onValueChange={setQuantity}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;