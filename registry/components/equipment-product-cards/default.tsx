'use client';

import React from 'react';
import {
  EquipmentProductCards,
  type EquipmentProductCardsProps,
} from '@/components/ui/component';

const settings = {
  showHeader: true,
  eyebrow: 'OVER 300 MACHINES',
  heading: 'Our latest\ntechnology',
  openBadgeLabel: 'OPEN',
  closeButtonLabel: 'CLOSE',
};

export function Demo(props: Partial<EquipmentProductCardsProps>) {
  const merged = { ...settings, ...props };

  return (
    <div className="w-full">
      <EquipmentProductCards
        showHeader={Boolean(merged.showHeader)}
        eyebrow={String(merged.eyebrow)}
        heading={String(merged.heading)}
        openBadgeLabel={String(merged.openBadgeLabel)}
        closeButtonLabel={String(merged.closeButtonLabel)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;