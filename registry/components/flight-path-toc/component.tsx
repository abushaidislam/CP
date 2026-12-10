'use client';

import * as React from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface TocItem {
  /** Unique identifier matching the target section id */
  id: string;
  /** Visible heading label */
  label: string;
  /** Nesting depth (0 = top-level, 1 = sub-section, 2 = nested sub-section) */
  depth?: number;
  /** Optional anchor href (defaults to `#${id}`) */
  href?: string;
}

export interface FlightPathTocProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** Ordered list of table-of-contents headings */
  items?: TocItem[];
  /** Controlled active heading id */
  activeId?: string;
  /** Initial active heading id in uncontrolled mode */
  defaultActiveId?: string;
  /** Callback fired when a heading is selected */
  onSelect?: (id: string, item: TocItem) => void;
  /** Heading title displayed above the flight path */
  title?: string;
  /** Show the header icon and title */
  showHeader?: boolean;
  /** Show the luminous fading contrail directly behind the airplane */
  showContrail?: boolean;
  /** Rotate the airplane to follow diagonal path bends (false matches reference vertical flight) */
  rotateAlongPath?: boolean;
  /** Automatically track document headings with matching DOM ids on scroll */
  enableScrollSpy?: boolean;
  /** Color theme override ('auto' follows Tailwind dark class) */
  theme?: 'auto' | 'light' | 'dark';
}

export const DEFAULT_TOC_ITEMS: TocItem[] = [
  { id: 'installation', label: 'Installation', depth: 0 },
  { id: 'prerequisites', label: 'Prerequisites', depth: 1 },
  { id: 'installation-steps', label: 'Installation Steps', depth: 1 },
  { id: 'configuration', label: 'Configuration', depth: 1 },
  { id: 'usage', label: 'Usage', depth: 0 },
  { id: 'customizing-content', label: 'Customizing Content', depth: 1 },
  { id: 'submenu-content', label: 'Submenu Content', depth: 2 },
  { id: 'features', label: 'Features', depth: 0 },
];

// Measured proportional geometry (scaled 1:1 from 720x560 reference)
const ROW_PITCH = 40;
const TOP_STUB = 14;
const RAIL_BASE_X = 14;
const INDENT_STEP = 16;
const BEND_VERTICAL_PAD = 11;
const NODE_RADIUS = 4.2;
const CONTRAIL_SPAN = 56;

// Damped spring matching observed ~0.35s adjacent hop & subtle ~1.5px settle
const SPRING_STIFFNESS = 235;
const SPRING_DAMPING = 25;

const SCOPED_THEME_CSS = `
[data-flight-toc-root] {
  --toc-header: #71717a;
  --toc-text-inactive: #71717a;
  --toc-text-hover: #27272a;
  --toc-text-active: #09090b;
  --toc-line-visited: #a1a1aa;
  --toc-line-future: #d4d4d8;
  --toc-contrail: #18181b;
  --toc-node-visited: #71717a;
  --toc-node-future: #a1a1aa;
  --toc-plane: #09090b;
}

.dark [data-flight-toc-root][data-theme="auto"],
[data-flight-toc-root][data-theme="dark"] {
  --toc-header: #909090;
  --toc-text-inactive: #939393;
  --toc-text-hover: #d4d4d4;
  --toc-text-active: #ffffff;
  --toc-line-visited: #434343;
  --toc-line-future: #434343;
  --toc-contrail: #e5e5e5;
  --toc-node-visited: #444444;
  --toc-node-future: #454545;
  --toc-plane: #ffffff;
}
`;

interface ComputedNode {
  id: string;
  depth: number;
  x: number;
  y: number;
  arcLength: number;
}

interface FlightGeometry {
  nodes: ComputedNode[];
  pathD: string;
  totalLength: number;
  svgWidth: number;
  svgHeight: number;
}

function buildFlightGeometry(items: TocItem[]): FlightGeometry {
  if (items.length === 0) {
    return {
      nodes: [],
      pathD: '',
      totalLength: 0,
      svgWidth: 48,
      svgHeight: 40,
    };
  }

  let maxDepth = 0;
  const rawPoints = items.map((item, idx) => {
    const depth = Math.max(0, Math.min(4, item.depth ?? 0));
    if (depth > maxDepth) maxDepth = depth;
    return {
      id: item.id,
      depth,
      x: RAIL_BASE_X + depth * INDENT_STEP,
      y: TOP_STUB + idx * ROW_PITCH + ROW_PITCH / 2,
    };
  });

  // Construct exact polyline path with vertical stems and crisp diagonal bends
  const startX = rawPoints[0].x;
  const startY = Math.max(2, rawPoints[0].y - TOP_STUB - 6);
  const commands: string[] = [`M ${startX} ${startY}`];
  let cumulativeLen = 0;
  let prevX = startX;
  let prevY = startY;

  const pushLine = (nx: number, ny: number) => {
    const dx = nx - prevX;
    const dy = ny - prevY;
    cumulativeLen += Math.hypot(dx, dy);
    commands.push(`L ${nx} ${ny}`);
    prevX = nx;
    prevY = ny;
  };

  const nodes: ComputedNode[] = [];

  rawPoints.forEach((pt, idx) => {
    if (idx === 0) {
      pushLine(pt.x, pt.y);
      nodes.push({ ...pt, arcLength: cumulativeLen });
      return;
    }

    const prev = rawPoints[idx - 1];
    if (pt.x === prev.x) {
      pushLine(pt.x, pt.y);
    } else {
      pushLine(prev.x, prev.y + BEND_VERTICAL_PAD);
      pushLine(pt.x, pt.y - BEND_VERTICAL_PAD);
      pushLine(pt.x, pt.y);
    }

    nodes.push({ ...pt, arcLength: cumulativeLen });
  });

  const lastY = rawPoints[rawPoints.length - 1].y;
  const svgWidth = RAIL_BASE_X + maxDepth * INDENT_STEP + 20;
  const svgHeight = lastY + ROW_PITCH / 2 + 6;

  return {
    nodes,
    pathD: commands.join(' '),
    totalLength: cumulativeLen,
    svgWidth,
    svgHeight,
  };
}

function TocHeaderIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M2 4H11.5M2 8H14M2 12H8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const FlightPathToc = React.forwardRef<HTMLElement, FlightPathTocProps>(
  (
    {
      items = DEFAULT_TOC_ITEMS,
      activeId,
      defaultActiveId = 'prerequisites',
      onSelect,
      title = 'On This Page',
      showHeader = true,
      showContrail = true,
      rotateAlongPath = false,
      enableScrollSpy = false,
      theme = 'auto',
      className,
      style,
      ...rest
    },
    ref
  ) => {
    const rawId = React.useId();
    const uid = rawId.replace(/:/g, '');
    const prefersReducedMotion = Boolean(useReducedMotion());

    const safeItems = items.length > 0 ? items : DEFAULT_TOC_ITEMS;
    const initialActive =
      defaultActiveId && safeItems.some((item) => item.id === defaultActiveId)
        ? defaultActiveId
        : safeItems[0].id;

    const [internalActiveId, setInternalActiveId] =
      React.useState<string>(initialActive);
    const currentActiveId = activeId ?? internalActiveId;

    const geometry = React.useMemo(
      () => buildFlightGeometry(safeItems),
      [safeItems]
    );

    const activeIndex = React.useMemo(() => {
      const found = safeItems.findIndex((item) => item.id === currentActiveId);
      return found >= 0 ? found : 0;
    }, [safeItems, currentActiveId]);

    const targetNode = geometry.nodes[activeIndex] ?? geometry.nodes[0];
    const targetArcLen = targetNode?.arcLength ?? 0;

    // SVG imperative refs for 60fps zero-rerender flight tracking
    const measurePathRef = React.useRef<SVGPathElement | null>(null);
    const visitedPathRef = React.useRef<SVGPathElement | null>(null);
    const contrailPathRef = React.useRef<SVGPathElement | null>(null);
    const contrailGradRef = React.useRef<SVGLinearGradientElement | null>(null);
    const futureCutoutRef = React.useRef<SVGPathElement | null>(null);
    const planeGroupRef = React.useRef<SVGGElement | null>(null);
    const planeCutoutRef = React.useRef<SVGCircleElement | null>(null);
    const nodeCircleRefs = React.useRef<Array<SVGCircleElement | null>>([]);
    const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

    const currentLenRef = React.useRef<number>(targetArcLen);
    const velocityRef = React.useRef<number>(0);
    const rafIdRef = React.useRef<number | null>(null);
    const hasInitializedRef = React.useRef<boolean>(false);

    const applyFlightFrame = React.useCallback(
      (len: number) => {
        const pathEl = measurePathRef.current;
        if (!pathEl) return;

        const total = pathEl.getTotalLength();
        if (total <= 0) return;

        const clamped = Math.max(0, Math.min(total, len));
        const pt = pathEl.getPointAtLength(clamped);

        let angleDeg = 0;
        if (rotateAlongPath) {
          const ahead = pathEl.getPointAtLength(Math.min(total, clamped + 1.5));
          const behind = pathEl.getPointAtLength(Math.max(0, clamped - 1.5));
          const dx = ahead.x - behind.x;
          const dy = ahead.y - behind.y;
          if (Math.hypot(dx, dy) > 0.001) {
            // Airplane base nose points down (+Y = 90deg)
            angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
          }
        }

        if (planeGroupRef.current) {
          planeGroupRef.current.setAttribute(
            'transform',
            rotateAlongPath
              ? `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) rotate(${angleDeg.toFixed(2)})`
              : `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`
          );
        }

        if (planeCutoutRef.current) {
          planeCutoutRef.current.setAttribute('cx', pt.x.toFixed(2));
          planeCutoutRef.current.setAttribute('cy', pt.y.toFixed(2));
        }

        const dashOffset = Math.max(0, total - clamped).toFixed(2);
        const totalStr = total.toFixed(2);

        if (visitedPathRef.current) {
          visitedPathRef.current.setAttribute('stroke-dasharray', totalStr);
          visitedPathRef.current.setAttribute('stroke-dashoffset', dashOffset);
        }

        if (futureCutoutRef.current) {
          futureCutoutRef.current.setAttribute('stroke-dasharray', totalStr);
          futureCutoutRef.current.setAttribute('stroke-dashoffset', dashOffset);
        }

        if (contrailPathRef.current && contrailGradRef.current) {
          contrailPathRef.current.setAttribute('stroke-dasharray', totalStr);
          contrailPathRef.current.setAttribute('stroke-dashoffset', dashOffset);
          contrailGradRef.current.setAttribute(
            'y1',
            (pt.y - CONTRAIL_SPAN).toFixed(2)
          );
          contrailGradRef.current.setAttribute('y2', pt.y.toFixed(2));
        }

        // Synchronize waypoint dot states (filled behind, hidden under plane, hollow ahead)
        geometry.nodes.forEach((node, idx) => {
          const circleEl = nodeCircleRefs.current[idx];
          if (!circleEl) return;
          const dist = node.arcLength - clamped;
          if (Math.abs(dist) < 7.5) {
            circleEl.style.opacity = '0';
          } else if (dist < 0) {
            circleEl.style.opacity = '1';
            circleEl.setAttribute('fill', 'var(--toc-node-visited)');
            circleEl.setAttribute('stroke', 'none');
            circleEl.setAttribute('r', String(NODE_RADIUS));
          } else {
            circleEl.style.opacity = '1';
            circleEl.setAttribute('fill', 'none');
            circleEl.setAttribute('stroke', 'var(--toc-node-future)');
            circleEl.setAttribute('stroke-width', '1.5');
            circleEl.setAttribute('r', String(NODE_RADIUS));
          }
        });
      },
      [geometry.nodes, rotateAlongPath]
    );

    // Animate plane along the SVG path whenever targetArcLen changes
    React.useEffect(() => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }

      if (!hasInitializedRef.current || prefersReducedMotion) {
        hasInitializedRef.current = true;
        currentLenRef.current = targetArcLen;
        velocityRef.current = 0;
        applyFlightFrame(targetArcLen);
        return;
      }

      let lastTime = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.032, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const displacement = currentLenRef.current - targetArcLen;
        const springForce = -SPRING_STIFFNESS * displacement;
        const dampingForce = -SPRING_DAMPING * velocityRef.current;
        const accel = springForce + dampingForce;

        velocityRef.current += accel * dt;
        currentLenRef.current += velocityRef.current * dt;

        applyFlightFrame(currentLenRef.current);

        if (
          Math.abs(currentLenRef.current - targetArcLen) < 0.15 &&
          Math.abs(velocityRef.current) < 0.5
        ) {
          currentLenRef.current = targetArcLen;
          velocityRef.current = 0;
          applyFlightFrame(targetArcLen);
          rafIdRef.current = null;
          return;
        }

        rafIdRef.current = requestAnimationFrame(tick);
      };

      rafIdRef.current = requestAnimationFrame(tick);

      return () => {
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
      };
    }, [targetArcLen, prefersReducedMotion, applyFlightFrame]);

    // Optional scroll-spy when matching heading ids exist in the document
    React.useEffect(() => {
      if (!enableScrollSpy || typeof window === 'undefined') return;
      const elements = safeItems
        .map((item) => document.getElementById(item.id))
        .filter((el): el is HTMLElement => el !== null);
      if (elements.length === 0) return;

      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort(
              (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
            );
          if (visible[0]?.target.id) {
            const matched = safeItems.find(
              (item) => item.id === visible[0].target.id
            );
            if (matched) {
              if (activeId === undefined) {
                setInternalActiveId(matched.id);
              }
              onSelect?.(matched.id, matched);
            }
          }
        },
        { rootMargin: '-15% 0px -70% 0px', threshold: 0 }
      );

      elements.forEach((el) => observer.observe(el));
      return () => observer.disconnect();
    }, [enableScrollSpy, safeItems, activeId, onSelect]);

    const handleSelect = React.useCallback(
      (item: TocItem) => {
        if (activeId === undefined) {
          setInternalActiveId(item.id);
        }
        onSelect?.(item.id, item);

        if (enableScrollSpy && typeof document !== 'undefined') {
          const targetEl = document.getElementById(item.id);
          if (targetEl) {
            targetEl.scrollIntoView({
              behavior: prefersReducedMotion ? 'auto' : 'smooth',
              block: 'start',
            });
          }
        }
      },
      [activeId, enableScrollSpy, onSelect, prefersReducedMotion]
    );

    const handleKeyDown = React.useCallback(
      (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
        const count = safeItems.length;
        let nextIndex: number | null = null;

        if (e.key === 'ArrowDown') {
          nextIndex = (index + 1) % count;
        } else if (e.key === 'ArrowUp') {
          nextIndex = (index - 1 + count) % count;
        } else if (e.key === 'Home') {
          nextIndex = 0;
        } else if (e.key === 'End') {
          nextIndex = count - 1;
        }

        if (nextIndex !== null) {
          e.preventDefault();
          buttonRefs.current[nextIndex]?.focus();
          handleSelect(safeItems[nextIndex]);
        }
      },
      [safeItems, handleSelect]
    );

    const futureMaskId = `toc-future-mask-${uid}`;
    const visitedMaskId = `toc-visited-mask-${uid}`;
    const contrailGradId = `toc-contrail-grad-${uid}`;
    const initialX = targetNode?.x ?? RAIL_BASE_X;
    const initialY = targetNode?.y ?? TOP_STUB + ROW_PITCH / 2;

    return (
      <nav
        ref={ref}
        data-flight-toc-root=""
        data-theme={theme}
        aria-label={title || 'Table of contents'}
        style={style}
        className={cn(
          'inline-flex w-full max-w-[300px] flex-col font-sans tabular-nums select-none',
          className
        )}
        {...rest}
      >
        <style>{SCOPED_THEME_CSS}</style>

        {showHeader && (
          <div
            style={{ color: 'var(--toc-header)' }}
            className="mb-3 flex items-center gap-2.5 pl-[6px] text-[14px] font-normal tracking-[-0.01em]"
          >
            <TocHeaderIcon />
            <span>{title}</span>
          </div>
        )}

        <div
          className="relative"
          style={{
            minHeight: geometry.svgHeight,
          }}
        >
          {/* SVG Flight Path, Contrail, Waypoint Nodes & Airplane */}
          <svg
            aria-hidden="true"
            width={geometry.svgWidth}
            height={geometry.svgHeight}
            viewBox={`0 0 ${geometry.svgWidth} ${geometry.svgHeight}`}
            className="pointer-events-none absolute left-0 top-0 overflow-visible"
          >
            <defs>
              {/* Luminous contrail gradient trailing directly behind the plane */}
              <linearGradient
                ref={contrailGradRef}
                id={contrailGradId}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1={initialY - CONTRAIL_SPAN}
                x2="0"
                y2={initialY}
              >
                <stop
                  offset="0%"
                  stopColor="var(--toc-contrail)"
                  stopOpacity="0"
                />
                <stop
                  offset="100%"
                  stopColor="var(--toc-contrail)"
                  stopOpacity="1"
                />
              </linearGradient>

              {/* Mask for future dashed route: hides already-flown portion & hollow node interiors */}
              <mask id={futureMaskId}>
                <rect
                  x="-20"
                  y="-20"
                  width={geometry.svgWidth + 40}
                  height={geometry.svgHeight + 40}
                  fill="white"
                />
                <path
                  ref={futureCutoutRef}
                  d={geometry.pathD}
                  fill="none"
                  stroke="black"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={geometry.totalLength}
                  strokeDashoffset={Math.max(
                    0,
                    geometry.totalLength - targetArcLen
                  )}
                />
                {geometry.nodes.map((node) => (
                  <circle
                    key={`fm-${node.id}`}
                    cx={node.x}
                    cy={node.y}
                    r={NODE_RADIUS + 0.5}
                    fill="black"
                  />
                ))}
                <circle
                  ref={planeCutoutRef}
                  cx={initialX}
                  cy={initialY}
                  r="10.5"
                  fill="black"
                />
              </mask>

              {/* Mask for solid visited route: clears interior directly under waypoint dots */}
              <mask id={visitedMaskId}>
                <rect
                  x="-20"
                  y="-20"
                  width={geometry.svgWidth + 40}
                  height={geometry.svgHeight + 40}
                  fill="white"
                />
                {geometry.nodes.map((node) => (
                  <circle
                    key={`vm-${node.id}`}
                    cx={node.x}
                    cy={node.y}
                    r={NODE_RADIUS - 0.4}
                    fill="black"
                  />
                ))}
              </mask>
            </defs>

            {/* Hidden geometry path used strictly for accurate getTotalLength / getPointAtLength */}
            <path
              ref={measurePathRef}
              d={geometry.pathD}
              fill="none"
              stroke="none"
            />

            {/* Layer 1: Future dashed flight path */}
            <path
              d={geometry.pathD}
              fill="none"
              stroke="var(--toc-line-future)"
              strokeWidth="1.5"
              strokeDasharray="4 4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              mask={`url(#${futureMaskId})`}
            />

            {/* Layer 2: Flown solid flight path */}
            <path
              ref={visitedPathRef}
              d={geometry.pathD}
              fill="none"
              stroke="var(--toc-line-visited)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={geometry.totalLength}
              strokeDashoffset={Math.max(
                0,
                geometry.totalLength - targetArcLen
              )}
              mask={`url(#${visitedMaskId})`}
            />

            {/* Layer 3: Luminous contrail immediately behind the airplane */}
            {showContrail && (
              <path
                ref={contrailPathRef}
                d={geometry.pathD}
                fill="none"
                stroke={`url(#${contrailGradId})`}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={geometry.totalLength}
                strokeDashoffset={Math.max(
                  0,
                  geometry.totalLength - targetArcLen
                )}
              />
            )}

            {/* Layer 4: Waypoint circles at each heading */}
            {geometry.nodes.map((node, idx) => {
              const isVisited = idx < activeIndex;
              const isActive = idx === activeIndex;
              return (
                <circle
                  key={`node-${node.id}`}
                  ref={(el) => {
                    nodeCircleRefs.current[idx] = el;
                  }}
                  cx={node.x}
                  cy={node.y}
                  r={NODE_RADIUS}
                  fill={isVisited ? 'var(--toc-node-visited)' : 'none'}
                  stroke={isVisited ? 'none' : 'var(--toc-node-future)'}
                  strokeWidth={isVisited ? 0 : 1.5}
                  style={{ opacity: isActive ? 0 : 1 }}
                />
              );
            })}

            {/* Layer 5: Top-down commercial airplane indicator */}
            <g
              ref={planeGroupRef}
              transform={`translate(${initialX}, ${initialY})`}
            >
              <path
                d="M 0 11.2 C -1.1 11.2 -1.75 10.1 -1.75 8.4 L -1.75 2.6 L -9.9 -0.9 C -10.6 -1.22 -10.85 -1.95 -10.55 -2.62 C -10.3 -3.18 -9.75 -3.4 -9.1 -3.18 L -1.75 -1.0 L -1.75 -6.3 L -4.5 -8.1 C -4.9 -8.35 -5.0 -8.82 -4.78 -9.22 C -4.58 -9.58 -4.18 -9.7 -3.78 -9.55 L 0 -8.5 L 3.78 -9.55 C 4.18 -9.7 4.58 -9.58 4.78 -9.22 C 5.0 -8.82 4.9 -8.35 4.5 -8.1 L 1.75 -6.3 L 1.75 -1.0 L 9.1 -3.18 C 9.75 -3.4 10.3 -3.18 10.55 -2.62 C 10.85 -1.95 10.6 -1.22 9.9 -0.9 L 1.75 2.6 L 1.75 8.4 C 1.75 10.1 1.1 11.2 0 11.2 Z"
                fill="var(--toc-plane)"
              />
            </g>
          </svg>

          {/* Interactive Semantic Heading List */}
          <ul
            role="list"
            className="relative m-0 list-none p-0"
            style={{ paddingTop: TOP_STUB }}
          >
            {safeItems.map((item, idx) => {
              const depth = Math.max(0, Math.min(4, item.depth ?? 0));
              const isActive = item.id === currentActiveId;
              const paddingLeft = RAIL_BASE_X + depth * INDENT_STEP + 20;

              return (
                <li
                  key={item.id}
                  style={{ height: ROW_PITCH }}
                  className="flex items-center"
                >
                  <button
                    ref={(el) => {
                      buttonRefs.current[idx] = el;
                    }}
                    type="button"
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => handleSelect(item)}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                    style={{
                      paddingLeft,
                      color: isActive
                        ? 'var(--toc-text-active)'
                        : 'var(--toc-text-inactive)',
                    }}
                    className={cn(
                      'group flex h-full w-full cursor-pointer items-center rounded-md pr-2 text-left text-[15px] leading-snug tracking-[-0.012em] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                      isActive ? 'font-semibold' : 'font-normal hover:opacity-90'
                    )}
                  >
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    );
  }
);

FlightPathToc.displayName = 'FlightPathToc';

export {
  FlightPathToc,
  FlightPathToc as component,
  FlightPathToc as Component,
};
export default FlightPathToc;