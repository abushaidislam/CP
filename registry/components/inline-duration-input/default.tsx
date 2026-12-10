'use client';

import * as React from 'react';
import {
  InlineDurationInput,
  type DurationValue,
  type InlineDurationInputProps,
  type InlineDurationInputSize,
} from '@/components/ui/component';

const settings = {
  defaultHours: 2,
  defaultMinutes: 30,
  hoursLabel: 'Hr.',
  minutesLabel: 'Min.',
  size: 'md',
  disabled: false,
};

function isValidSize(value: unknown): value is InlineDurationInputSize {
  return value === 'sm' || value === 'md' || value === 'lg';
}

export function Demo(props: Partial<InlineDurationInputProps>) {
  const merged = { ...settings, ...props };
  const resolvedSize: InlineDurationInputSize = isValidSize(merged.size) ? merged.size : 'md';
  const resolvedHours = typeof merged.defaultHours === 'number' ? merged.defaultHours : 2;
  const resolvedMinutes = typeof merged.defaultMinutes === 'number' ? merged.defaultMinutes : 30;

  const [value, setValue] = React.useState<DurationValue>({
    hours: resolvedHours,
    minutes: resolvedMinutes,
  });

  React.useEffect(() => {
    setValue({ hours: resolvedHours, minutes: resolvedMinutes });
  }, [resolvedHours, resolvedMinutes]);

  return (
    <div className="flex min-h-[220px] w-full items-center justify-center p-6">
      <InlineDurationInput
        hours={value.hours}
        minutes={value.minutes}
        onChange={setValue}
        hoursLabel={typeof merged.hoursLabel === 'string' ? merged.hoursLabel : 'Hr.'}
        minutesLabel={typeof merged.minutesLabel === 'string' ? merged.minutesLabel : 'Min.'}
        size={resolvedSize}
        disabled={Boolean(merged.disabled)}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;