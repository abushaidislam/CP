'use client'

import * as React from 'react'
import {
  FlutedAuraEditorialCard,
  type FlutedAuraEditorialCardProps,
  type FlutedAuraPalette,
  type FlutedAuraTheme,
} from '@/components/ui/component'

const settings = {
  headline: 'Small honest pages\nthat quietly change\nhow you feel',
  palette: 'meadow',
  flutes: 2,
  interactive: true,
  theme: 'auto',
}

const VALID_PALETTES = new Set<FlutedAuraPalette>([
  'meadow',
  'amber',
  'cobalt',
  'rose',
])
const VALID_THEMES = new Set<FlutedAuraTheme>(['auto', 'light', 'dark'])

export function Demo(props: Partial<FlutedAuraEditorialCardProps>) {
  const merged = { ...settings, ...props }
  const palette: FlutedAuraPalette = VALID_PALETTES.has(
    merged.palette as FlutedAuraPalette
  )
    ? (merged.palette as FlutedAuraPalette)
    : 'meadow'
  const theme: FlutedAuraTheme = VALID_THEMES.has(
    merged.theme as FlutedAuraTheme
  )
    ? (merged.theme as FlutedAuraTheme)
    : 'auto'

  return (
    <div className="flex w-full items-center justify-center p-4 sm:p-8">
      <FlutedAuraEditorialCard
        headline={
          typeof merged.headline === 'string'
            ? merged.headline
            : settings.headline
        }
        palette={palette}
        flutes={
          typeof merged.flutes === 'number' ? merged.flutes : settings.flutes
        }
        interactive={
          typeof merged.interactive === 'boolean'
            ? merged.interactive
            : settings.interactive
        }
        theme={theme}
        stats={merged.stats}
      />
    </div>
  )
}

export const demo = Demo
export default Demo