'use client'

import * as React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

export type FlutedAuraPalette = 'meadow' | 'amber' | 'cobalt' | 'rose'
export type FlutedAuraTheme = 'auto' | 'light' | 'dark'

export interface FlutedAuraStat {
  /** Primary metric figure (e.g. "84%", "94K+") */
  value: string
  /** Editorial serif label displayed beneath the figure */
  label: string
  /** Concise supporting description */
  description: string
}

export interface FlutedAuraEditorialCardProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** Multi-line editorial headline (use \n for intentional line breaks) */
  headline?: string
  /** Metric items rendered along the bottom-left editorial baseline */
  stats?: FlutedAuraStat[]
  /** Optical fluted-glass color harmony */
  palette?: FlutedAuraPalette
  /** Number of right-side stepped vertical refraction panes (1–5) */
  flutes?: number
  /** Enable pointer-reactive optical refraction across the glass panes */
  interactive?: boolean
  /** Color theme override; defaults to "auto" to follow the host light/dark mode */
  theme?: FlutedAuraTheme
}

const DEFAULT_HEADLINE = 'Small honest pages\nthat quietly change\nhow you feel'

const DEFAULT_STATS: FlutedAuraStat[] = [
  {
    value: '84%',
    label: 'Calmer This Week',
    description:
      "Most entries end on a softer note than they began, as users write through the day's heaviness.",
  },
  {
    value: '94K+',
    label: 'Words This Year',
    description:
      'Every word is a thought that finally found a place to land, instead of staying stuck inside.',
  },
]

interface PaletteStops {
  light: [string, string, string, string, string, string]
  dark: [string, string, string, string, string, string]
}

const PALETTES: Record<FlutedAuraPalette, PaletteStops> = {
  meadow: {
    // Calibrated stops: warm ivory -> sunlit butter -> pale gold -> chartreuse -> botanical leaf -> deep viridian
    light: ['#FCF7E4', '#FDE7B6', '#F4E191', '#C4D371', '#5D9859', '#146D51'],
    dark: ['#0C110E', '#172219', '#2A3F26', '#4E7B42', '#7BA85D', '#C9D87A'],
  },
  amber: {
    light: ['#FDF7EB', '#FDE6C1', '#F8CE88', '#EA9D52', '#C45E2E', '#7A2A1B'],
    dark: ['#120E0B', '#241912', '#472B19', '#8A4924', '#C97837', '#F2BE72'],
  },
  cobalt: {
    light: ['#F5F7FC', '#DCE8FA', '#B4D0F5', '#74A4E5', '#3268BE', '#143678'],
    dark: ['#0A0E15', '#121D2E', '#1D3354', '#2F5791', '#5386CC', '#9EC2F2'],
  },
  rose: {
    light: ['#FDF6F4', '#FCE0D8', '#F5BCBE', '#DE8493', '#A84763', '#5F1D37'],
    dark: ['#130C0F', '#25151C', '#462231', '#7A3852', '#B55B7A', '#E6A0B4'],
  },
}

function hexToRgbVec(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ]
}

const VERTEX_SHADER = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 vUv;

uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uFlutes;
uniform float uDark;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uC4;
uniform vec3 uC5;

vec3 sampleRamp(float t) {
  float x = clamp(t, 0.0, 1.0);
  if (x < 0.20) return mix(uC0, uC1, smoothstep(0.00, 0.20, x));
  if (x < 0.40) return mix(uC1, uC2, smoothstep(0.20, 0.40, x));
  if (x < 0.62) return mix(uC2, uC3, smoothstep(0.40, 0.62, x));
  if (x < 0.82) return mix(uC3, uC4, smoothstep(0.62, 0.82, x));
  return mix(uC4, uC5, smoothstep(0.82, 1.00, x));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float flutes = max(1.0, floor(uFlutes + 0.5));

  // Primary vertical seam sits at x = 0.6893 (measured from 618x348 reference card)
  float seamStart = 0.6893;
  float rightSpan = 1.0 - seamStart;

  // Pointer-driven subtle optical orb drift (0.0 at rest)
  float px = uPointer.x * 0.055;
  float py = uPointer.y * 0.085;

  float t = 0.0;
  float edgeSpec = 0.0;

  if (uv.x < seamStart) {
    // Pane 0: wide ivory canvas opening into the calibrated emerald radial bloom
    vec2 center = vec2(1.0471 + px, 0.50 + py);
    vec2 delta = vec2((uv.x - center.x) * 1.4491, (uv.y - center.y) * 1.1186);
    float d = length(delta);
    t = clamp(pow(clamp(1.0 - d, 0.0, 1.0), 1.695) * 3.2197, 0.0, 1.0);
  } else {
    // Stepped vertical fluted glass panes across the right 31.07%
    float localRight = (uv.x - seamStart) / rightSpan;
    float paneIdx = 0.0;
    float paneU = 0.0;

    if (abs(flutes - 2.0) < 0.1) {
      // Exact measured 2-pane split: Pane 1 (0.6893..0.8592) and Pane 2 (0.8592..1.0000)
      float split = 0.5468;
      if (localRight < split) {
        paneIdx = 0.0;
        paneU = localRight / split;
      } else {
        paneIdx = 1.0;
        paneU = (localRight - split) / (1.0 - split);
      }
    } else {
      float scaled = localRight * flutes;
      paneIdx = min(flutes - 1.0, floor(scaled));
      paneU = fract(scaled);
      if (localRight >= 0.9999) {
        paneIdx = flutes - 1.0;
        paneU = 1.0;
      }
    }

    float paneNorm = flutes > 1.0 ? paneIdx / (flutes - 1.0) : 1.0;

    // Calibrated optical refraction per vertical glass flute
    float centerU = 1.2003 + px * 1.75;
    float centerY = 0.50 + py;
    float ax = mix(0.5755, 0.4524, paneNorm);

    float dx = (paneU - centerU) * ax;
    float dy = (uv.y - centerY) * 1.4898;
    float d = length(vec2(dx, dy));

    float baseIntensity = clamp(1.0 - d, 0.0, 1.0);
    float depthBoost = mix(0.0965, 0.1374, paneNorm);
    t = clamp(
      pow(baseIntensity, 0.8711) + depthBoost * smoothstep(0.05, 0.85, baseIntensity),
      0.0,
      1.0
    );

    // Subtle 1px optical specular bevel along each fluted glass seam
    float pxWidth = 1.5 / max(uResolution.x * (rightSpan / flutes), 1.0);
    edgeSpec = smoothstep(pxWidth * 2.2, 0.0, paneU) * (1.0 - uDark * 0.55) * 0.035;
  }

  vec3 color = sampleRamp(t) + vec3(edgeSpec);

  // Subtle perceptual dithering to prevent 8-bit gradient banding
  float grain = (hash12(gl_FragCoord.xy) - 0.5) * (1.2 / 255.0);
  color = clamp(color + grain, 0.0, 1.0);

  gl_FragColor = vec4(color, 1.0);
}
`

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

interface FlutedCanvasProps {
  palette: FlutedAuraPalette
  flutes: number
  isDark: boolean
  interactive: boolean
  reducedMotion: boolean
  pointerTargetRef: React.MutableRefObject<{ x: number; y: number }>
}

function FlutedGlassCanvas({
  palette,
  flutes,
  isDark,
  interactive,
  reducedMotion,
  pointerTargetRef,
}: FlutedCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    })
    if (!gl) return

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER)
    if (!vs || !fs) return

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      return
    }

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    )

    const aPosition = gl.getAttribLocation(program, 'aPosition')
    gl.enableVertexAttribArray(aPosition)
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0)

    gl.useProgram(program)

    const uResolution = gl.getUniformLocation(program, 'uResolution')
    const uPointer = gl.getUniformLocation(program, 'uPointer')
    const uFlutes = gl.getUniformLocation(program, 'uFlutes')
    const uDark = gl.getUniformLocation(program, 'uDark')
    const uColors = [
      gl.getUniformLocation(program, 'uC0'),
      gl.getUniformLocation(program, 'uC1'),
      gl.getUniformLocation(program, 'uC2'),
      gl.getUniformLocation(program, 'uC3'),
      gl.getUniformLocation(program, 'uC4'),
      gl.getUniformLocation(program, 'uC5'),
    ]

    const stops = isDark ? PALETTES[palette].dark : PALETTES[palette].light
    stops.forEach((hex, idx) => {
      const [r, g, b] = hexToRgbVec(hex)
      gl.uniform3f(uColors[idx], r, g, b)
    })
    gl.uniform1f(uFlutes, flutes)
    gl.uniform1f(uDark, isDark ? 1.0 : 0.0)

    const currentPointer = { x: 0, y: 0 }
    let rafId = 0
    let disposed = false

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.round(rect.width * dpr))
      const height = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, width, height)
      gl.uniform2f(uResolution, width, height)
    }

    const draw = () => {
      if (disposed) return
      const target =
        interactive && !reducedMotion
          ? pointerTargetRef.current
          : { x: 0, y: 0 }

      currentPointer.x += (target.x - currentPointer.x) * 0.09
      currentPointer.y += (target.y - currentPointer.y) * 0.09

      gl.uniform2f(uPointer, currentPointer.x, currentPointer.y)
      gl.drawArrays(gl.TRIANGLES, 0, 6)

      const settled =
        Math.abs(target.x - currentPointer.x) < 0.0005 &&
        Math.abs(target.y - currentPointer.y) < 0.0005

      if (interactive && !reducedMotion && !settled) {
        rafId = window.requestAnimationFrame(draw)
      } else {
        rafId = 0
      }
    }

    const kick = () => {
      if (!disposed && rafId === 0) {
        rafId = window.requestAnimationFrame(draw)
      }
    }

    resize()
    draw()

    const observer = new ResizeObserver(() => {
      resize()
      draw()
    })
    observer.observe(canvas)

    const parent = canvas.parentElement
    const handleMove = () => kick()
    parent?.addEventListener('pointermove', handleMove, { passive: true })
    parent?.addEventListener('pointerleave', handleMove, { passive: true })

    return () => {
      disposed = true
      if (rafId) window.cancelAnimationFrame(rafId)
      observer.disconnect()
      parent?.removeEventListener('pointermove', handleMove)
      parent?.removeEventListener('pointerleave', handleMove)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [palette, flutes, isDark, interactive, reducedMotion, pointerTargetRef])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 block h-full w-full"
    />
  )
}

function useResolvedDarkMode(theme: FlutedAuraTheme): boolean {
  const [isDark, setIsDark] = React.useState(theme === 'dark')

  React.useEffect(() => {
    if (theme === 'light') {
      setIsDark(false)
      return
    }
    if (theme === 'dark') {
      setIsDark(true)
      return
    }

    const compute = () => {
      const root = document.documentElement
      if (root.classList.contains('dark') || root.dataset.theme === 'dark') {
        return true
      }
      if (root.classList.contains('light') || root.dataset.theme === 'light') {
        return false
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }

    setIsDark(compute())

    const observer = new MutationObserver(() => {
      setIsDark(compute())
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'style'],
    })

    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onMediaChange = () => setIsDark(compute())
    mql.addEventListener('change', onMediaChange)

    return () => {
      observer.disconnect()
      mql.removeEventListener('change', onMediaChange)
    }
  }, [theme])

  return isDark
}

export const FlutedAuraEditorialCard = React.forwardRef<
  HTMLElement,
  FlutedAuraEditorialCardProps
>(function FlutedAuraEditorialCard(
  {
    headline = DEFAULT_HEADLINE,
    stats = DEFAULT_STATS,
    palette = 'meadow',
    flutes = 2,
    interactive = true,
    theme = 'auto',
    className,
    onPointerMove,
    onPointerLeave,
    ...rest
  },
  ref
) {
  const headingId = React.useId().replace(/:/g, '')
  const reducedMotion = Boolean(useReducedMotion())
  const isDark = useResolvedDarkMode(theme)
  const clampedFlutes = Math.max(1, Math.min(5, Math.round(flutes)))
  const safePalette: FlutedAuraPalette =
    palette in PALETTES ? palette : 'meadow'

  const pointerTargetRef = React.useRef({ x: 0, y: 0 })

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (interactive && !reducedMotion) {
        const rect = e.currentTarget.getBoundingClientRect()
        const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1
        const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1
        pointerTargetRef.current = { x: nx, y: ny }
      }
      onPointerMove?.(e)
    },
    [interactive, reducedMotion, onPointerMove]
  )

  const handlePointerLeave = React.useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      pointerTargetRef.current = { x: 0, y: 0 }
      onPointerLeave?.(e)
    },
    [onPointerLeave]
  )

  const stops = isDark ? PALETTES[safePalette].dark : PALETTES[safePalette].light
  const headlineLines = React.useMemo(() => headline.split('\n'), [headline])

  // Pure CSS multi-pane fallback rendered immediately before WebGL mounts
  const fallbackPaneZeroBg = `radial-gradient(ellipse 36% 70% at 73.5% 50%, ${stops[4]} 0%, ${stops[3]} 34%, ${stops[2]} 62%, ${stops[1]} 82%, ${stops[0]} 100%)`
  const fallbackFluteBg = (idx: number) => {
    const deep = idx === clampedFlutes - 1 ? stops[5] : stops[4]
    return `radial-gradient(ellipse 140% 72% at 106% 50%, ${deep} 0%, ${stops[3]} 46%, ${stops[2]} 78%, ${stops[1]} 100%)`
  }

  return (
    <section
      ref={ref}
      aria-labelledby={headingId}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      data-theme-mode={isDark ? 'dark' : 'light'}
      className={cn(
        'relative w-full max-w-[960px] overflow-hidden select-none',
        'min-h-[420px] sm:min-h-0 sm:aspect-[16/9]',
        'border border-border',
        className
      )}
      style={{
        backgroundColor: stops[0],
        color: isDark ? '#F4F1E6' : '#0B1A12',
      }}
      {...rest}
    >
      {/* Pure CSS multi-pane fallback rendered immediately before WebGL mounts */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: fallbackPaneZeroBg }}
      >
        <div
          className="absolute inset-y-0 right-0 flex"
          style={{ width: '31.07%' }}
        >
          {Array.from({ length: clampedFlutes }).map((_, idx) => (
            <div
              key={idx}
              className="h-full"
              style={{
                width:
                  clampedFlutes === 2
                    ? idx === 0
                      ? '54.68%'
                      : '45.32%'
                    : `${100 / clampedFlutes}%`,
                background: fallbackFluteBg(idx),
              }}
            />
          ))}
        </div>
      </div>

      {/* Native WebGL GLSL fluted-glass optical refraction shader */}
      <FlutedGlassCanvas
        palette={safePalette}
        flutes={clampedFlutes}
        isDark={isDark}
        interactive={interactive}
        reducedMotion={reducedMotion}
        pointerTargetRef={pointerTargetRef}
      />

      {/* Editorial Foreground Content */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-7 sm:px-8 sm:py-8 md:px-10 md:py-9">
        {/* Top-left display serif headline */}
        <h2
          id={headingId}
          className="max-w-[78%] sm:max-w-[54%] font-normal tracking-[-0.025em]"
          style={{
            fontFamily:
              "'Cormorant Garamond', 'Instrument Serif', 'Playfair Display', Georgia, serif",
            fontSize: 'clamp(2.1rem, 4.9vw, 3.65rem)',
            lineHeight: 0.98,
          }}
        >
          {headlineLines.map((line, idx) => (
            <motion.span
              key={`${idx}-${line}`}
              className="block"
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.55,
                delay: idx * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {line}
            </motion.span>
          ))}
        </h2>

        {/* Bottom-left editorial metrics row */}
        {stats.length > 0 && (
          <dl className="mt-14 grid max-w-[92%] grid-cols-2 gap-x-6 gap-y-6 sm:mt-0 sm:max-w-[56%] sm:gap-x-10 md:gap-x-12">
            {stats.map((stat, idx) => (
              <motion.div
                key={`${stat.value}-${stat.label}-${idx}`}
                className="flex flex-col"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: 0.22 + idx * 0.09,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <dd
                  className="order-1 tabular-nums tracking-[-0.03em]"
                  style={{
                    fontFamily:
                      "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, sans-serif",
                    fontWeight: 300,
                    fontSize: 'clamp(1.75rem, 3.3vw, 2.55rem)',
                    lineHeight: 1.05,
                  }}
                >
                  {stat.value}
                </dd>
                <dt
                  className="order-2 mt-1.5 font-medium tracking-[-0.01em]"
                  style={{
                    fontFamily:
                      "'Cormorant Garamond', 'Instrument Serif', 'Playfair Display', Georgia, serif",
                    fontSize: 'clamp(0.9rem, 1.35vw, 1.08rem)',
                    lineHeight: 1.2,
                  }}
                >
                  {stat.label}
                </dt>
                <dd
                  className="order-3 mt-1.5 max-w-[24ch]"
                  style={{
                    fontFamily:
                      "'Plus Jakarta Sans', 'Inter', ui-sans-serif, system-ui, sans-serif",
                    fontSize: 'clamp(0.68rem, 0.92vw, 0.78rem)',
                    lineHeight: 1.42,
                    opacity: 0.78,
                  }}
                >
                  {stat.description}
                </dd>
              </motion.div>
            ))}
          </dl>
        )}
      </div>
    </section>
  )
})

FlutedAuraEditorialCard.displayName = 'FlutedAuraEditorialCard'

export const component = FlutedAuraEditorialCard
export const Component = FlutedAuraEditorialCard
export default FlutedAuraEditorialCard