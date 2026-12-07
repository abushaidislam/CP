'use client';

import React from 'react';
import {
  VoiceNoteRecorder,
  type VoiceNoteRecorderProps,
  type VoiceNoteRecorderSize,
  type VoiceNoteRecorderTheme,
} from '@/components/ui/component';

const settings = {
  maxDuration: 10,
  defaultDuration: 3,
  size: 'md',
  theme: 'auto',
  enableMicrophone: false,
  disabled: false,
};

function isValidSize(value: unknown): value is VoiceNoteRecorderSize {
  return value === 'sm' || value === 'md' || value === 'lg';
}

function isValidTheme(value: unknown): value is VoiceNoteRecorderTheme {
  return value === 'auto' || value === 'light' || value === 'dark';
}

export default function Demo(props: Partial<VoiceNoteRecorderProps>) {
  const merged = { ...settings, ...props };

  return (
    <div className="flex min-h-[240px] w-full items-center justify-center p-8">
      <VoiceNoteRecorder
        maxDuration={typeof merged.maxDuration === 'number' ? merged.maxDuration : 10}
        defaultDuration={typeof merged.defaultDuration === 'number' ? merged.defaultDuration : 3}
        size={isValidSize(merged.size) ? merged.size : 'md'}
        theme={isValidTheme(merged.theme) ? merged.theme : 'auto'}
        enableMicrophone={Boolean(merged.enableMicrophone)}
        disabled={Boolean(merged.disabled)}
      />
    </div>
  );
}

export const demo = Demo;
export { Demo };