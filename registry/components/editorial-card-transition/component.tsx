'use client';

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type RitualArtworkKey = 'wake-up' | 'get-dressed' | 'walk-the-dog' | 'brew' | 'breakfast';

export interface RitualStep {
  number: string;
  text: string;
}

export interface RitualMetric {
  value: string;
  label: string;
}

export interface EditorialRitualItem {
  id: string;
  index: string;
  time: string;
  timeMinutes: number;
  title: string;
  shortDescription: string;
  lead: string;
  category: string;
  duration: string;
  surfaceColor: string;
  badgeColor: string;
  inkColor?: string;
  printSpec: string;
  artworkKey?: RitualArtworkKey;
  customArtwork?: React.ReactNode;
  steps: RitualStep[];
  metrics: RitualMetric[];
}

export interface EditorialCardTransitionProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Collection of editorial cards and their corresponding full-page views. */
  items?: EditorialRitualItem[];
  /** Controlled active card ID (opens the full-page view). */
  activeId?: string | null;
  /** Uncontrolled initial active card ID. */
  defaultActiveId?: string | null;
  /** Callback fired when a card is opened or closed. */
  onActiveChange?: (id: string | null) => void;
  /** Brand wordmark in the top-left header. */
  brandLabel?: string;
  /** First line of the hero display headline. */
  headlinePrimary?: string;
  /** Highlighted accent word on the second line. */
  headlineAccent?: string;
  /** Trailing text on the second line of the hero headline. */
  headlineSecondary?: string;
  /** Editorial introduction paragraph beside the headline. */
  introCopy?: string;
  /** Footer edition line on the bottom-left. */
  editionNote?: string;
  /** Footer studio credit on the bottom-right. */
  studioCredit?: string;
  /** Duration of the radial circle-wipe transition in seconds. */
  transitionDuration?: number;
  /** Whether to show the subtle risograph paper texture. */
  showPaperGrain?: boolean;
  /** Color theme mode for the gallery chrome. */
  theme?: 'auto' | 'light' | 'dark';
}

export const DEFAULT_RITUAL_ITEMS: EditorialRitualItem[] = [
  {
    id: 'wake-up',
    index: '01',
    time: '07:00',
    timeMinutes: 420,
    title: 'Wake up',
    shortDescription: 'The bell rings once. You let it ring twice more, out of principle.',
    lead: 'A twin-bell clock never negotiates. It announces the morning at full volume.',
    category: 'SOUND',
    duration: '3 MIN',
    surfaceColor: '#548FB9',
    badgeColor: '#669CC4',
    inkColor: '#171614',
    printSpec: 'Print 01 of 05 · Risograph, 3 colours: blue, vermilion, cream',
    artworkKey: 'wake-up',
    steps: [
      {
        number: '01',
        text: 'Place the clock across the room so reaching it requires both feet on cold floorboards.',
      },
      {
        number: '02',
        text: 'Let the brass hammer strike twice before shutting the pin down with your thumb.',
      },
      {
        number: '03',
        text: 'Crack the window two inches. Morning air resets the room faster than light.',
      },
      {
        number: '04',
        text: 'Leave the phone face-down until the first kettle or moka pot has finished.',
      },
    ],
    metrics: [
      { value: '07:00', label: 'ALARM' },
      { value: '2×', label: 'RING' },
      { value: 'Brass', label: 'BELL' },
    ],
  },
  {
    id: 'get-dressed',
    index: '02',
    time: '07:10',
    timeMinutes: 430,
    title: 'Get dressed',
    shortDescription: 'Same socks as yesterday. Different day, so it counts as an outfit.',
    lead: 'Good wool removes five decisions before the sun clears the rooftops.',
    category: 'WEAR',
    duration: '5 MIN',
    surfaceColor: '#DF78D8',
    badgeColor: '#D67BD0',
    inkColor: '#171614',
    printSpec: 'Print 02 of 05 · Risograph, 3 colours: lilac, olive, black',
    artworkKey: 'get-dressed',
    steps: [
      {
        number: '01',
        text: 'Start with heavy ribbed socks. Everything else in the closet follows their weight.',
      },
      {
        number: '02',
        text: 'Pick two layers that survive both a brisk block walk and a warm kitchen.',
      },
      {
        number: '03',
        text: 'Check pockets for keys and a spare coin before stepping toward the hallway.',
      },
      {
        number: '04',
        text: 'Do not look in the mirror twice. The first glance is the honest one.',
      },
    ],
    metrics: [
      { value: '100%', label: 'MERINO' },
      { value: '2', label: 'LAYERS' },
      { value: 'Moss', label: 'PALETTE' },
    ],
  },
  {
    id: 'walk-the-dog',
    index: '03',
    time: '07:20',
    timeMinutes: 440,
    title: 'Walk the dog',
    shortDescription: 'Twenty minutes, one block, four stops. He decides the route.',
    lead: 'The street belongs to bakers, sweepers, and terriers inspecting every corner tree.',
    category: 'OUTSIDE',
    duration: '20 MIN',
    surfaceColor: '#8C8212',
    badgeColor: '#8C8212',
    inkColor: '#171614',
    printSpec: 'Print 03 of 05 · Risograph, 3 colours: olive, vermilion, lilac',
    artworkKey: 'walk-the-dog',
    steps: [
      {
        number: '01',
        text: 'Clip the black canvas lead while he spins one impatient circle by the door.',
      },
      {
        number: '02',
        text: 'Turn left at the corner sycamore. Skipping it adds five minutes of negotiation.',
      },
      {
        number: '03',
        text: 'Keep the pace unhurried. Every lamppost carries overnight neighbourhood news.',
      },
      {
        number: '04',
        text: 'Loop back past the bakery vent just as the first tray leaves the oven.',
      },
    ],
    metrics: [
      { value: '20 min', label: 'LOOP' },
      { value: '4', label: 'STOPS' },
      { value: '1.2 km', label: 'PACE' },
    ],
  },
  {
    id: 'brew',
    index: '04',
    time: '07:45',
    timeMinutes: 465,
    title: 'Brew',
    shortDescription: 'Moka on the smallest flame. The gurgle is the actual alarm.',
    lead: "A moka pot doesn't make espresso. It makes the sound of a kitchen waking up.",
    category: 'KITCHEN',
    duration: '4 MIN',
    surfaceColor: '#548FB9',
    badgeColor: '#669CC4',
    inkColor: '#171614',
    printSpec: 'Print 04 of 05 · Risograph, 3 colours: blue, black, cream',
    artworkKey: 'brew',
    steps: [
      {
        number: '01',
        text: 'Fill the base with water that is already hot, up to just under the valve. Cold water cooks the grounds while it heats.',
      },
      {
        number: '02',
        text: 'Level the basket with a finger. Never tamp; the pressure has nowhere to go.',
      },
      {
        number: '03',
        text: 'Smallest flame, lid open, and watch. Coffee should arrive slowly and dark, then turn to honey.',
      },
      {
        number: '04',
        text: 'At the first gurgle take it off the heat and run the base under the tap to stop the extraction.',
      },
    ],
    metrics: [
      { value: '3 cups', label: 'CAPACITY' },
      { value: '1933', label: 'MOKA EXPRESS' },
      { value: 'Fine sand', label: 'GRIND' },
    ],
  },
  {
    id: 'breakfast',
    index: '05',
    time: '08:00',
    timeMinutes: 480,
    title: 'Breakfast',
    shortDescription: 'Two eggs, soft. The third one is for whoever shows up.',
    lead: 'Two eggs, soft. The third one is for whoever shows up.',
    category: 'EAT',
    duration: '6 MIN 30 S',
    surfaceColor: '#FB3A00',
    badgeColor: '#FB3A00',
    inkColor: '#171614',
    printSpec: 'Print 05 of 05 · Risograph, 3 colours: orange, blue, cream',
    artworkKey: 'breakfast',
    steps: [
      {
        number: '01',
        text: 'Room-temperature eggs go into water that is already boiling, on a spoon, one at a time.',
      },
      {
        number: '02',
        text: 'Six minutes and thirty seconds. Not seven. Seven is a different breakfast.',
      },
      {
        number: '03',
        text: 'A minute in cold water and the shell lets go on its own.',
      },
      {
        number: '04',
        text: "Flaky salt, black pepper, the end of yesterday's bread. Eat standing up if you must.",
      },
    ],
    metrics: [
      { value: '6:30', label: 'MINUTES' },
      { value: '2 + 1', label: 'EGGS' },
      { value: 'Flaky', label: 'SALT' },
    ],
  },
];

const NAV_TABS = ['RITUALS', 'PRINTS', 'SHOP', 'ABOUT'] as const;
type NavTab = (typeof NAV_TABS)[number];

interface TransitionOrigin {
  xPct: number;
  yPct: number;
  delayExit: boolean;
}

const EASE_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

function formatClock(totalMinutes: number): string {
  const clamped = Math.max(420, Math.min(540, Math.round(totalMinutes)));
  const hrs = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function RisographArtwork({
  artworkKey,
  grainId,
  className,
}: {
  artworkKey: RitualArtworkKey;
  grainId: string;
  className?: string;
}) {
  switch (artworkKey) {
    case 'brew':
      return (
        <svg
          viewBox="0 0 240 280"
          fill="none"
          aria-hidden="true"
          className={cn('h-full w-full select-none', className)}
        >
          <defs>
            <pattern id={`${grainId}-dots`} width="4" height="4" patternUnits="userSpaceOnUse">
              <circle cx="1.2" cy="1.2" r="0.7" fill="#171614" fillOpacity="0.45" />
            </pattern>
          </defs>
          <path d="M107 42L126 39L124 64L109 64L107 42Z" fill="#171614" />
          <path d="M72 82L116 61L166 78L158 88L76 89L72 82Z" fill="#F4ECDC" />
          <path d="M116 61L166 78L158 86L116 74V61Z" fill={`url(#${grainId}-dots)`} />
          <path
            d="M159 83L176 88L185 103L177 170L161 182L157 174L165 157L168 107L155 96L159 83Z"
            fill="#171614"
          />
          <path d="M71 84L89 156L146 156L160 85L71 84Z" fill="#F4ECDC" />
          <path d="M62 84L76 84L80 96L62 84Z" fill="#F4ECDC" />
          <path d="M63 85L79 94L76 84H63Z" fill="#171614" fillOpacity="0.65" />
          <path d="M75 86L157 86L153 96L79 96L75 86Z" fill="#171614" fillOpacity="0.82" />
          <path d="M106 94L114 156H122L116 94H106Z" fill={`url(#${grainId}-dots)`} />
          <path d="M109 94L115 156" stroke="#171614" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M137 94L133 156" stroke="#171614" strokeWidth="1.6" strokeOpacity="0.65" />
          <circle cx="117" cy="112" r="5" fill="#171614" fillOpacity="0.22" />
          <path d="M89 156L146 156L142 177L93 177L89 156Z" fill="#171614" />
          <path d="M93 177L86 190L77 244L118 250L158 243L149 189L142 177H93Z" fill="#F4ECDC" />
          <path d="M88 188L147 188L143 206L94 202L88 188Z" fill={`url(#${grainId}-dots)`} />
          <path d="M96 189L138 188L133 197L101 196L96 189Z" fill="#171614" fillOpacity="0.78" />
          <path d="M114 196L112 249" stroke="#171614" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M135 196L142 245" stroke="#171614" strokeWidth="1.4" strokeOpacity="0.55" />
          <path d="M92 200L87 244" stroke="#171614" strokeWidth="1.2" strokeOpacity="0.35" />
        </svg>
      );

    case 'breakfast':
      return (
        <svg
          viewBox="0 0 260 220"
          fill="none"
          aria-hidden="true"
          className={cn('h-full w-full select-none', className)}
        >
          <defs>
            <pattern id={`${grainId}-eggs`} width="4" height="4" patternUnits="userSpaceOnUse">
              <circle cx="1.3" cy="1.3" r="0.75" fill="#171614" fillOpacity="0.52" />
            </pattern>
          </defs>
          <ellipse cx="90" cy="96" rx="23" ry="27" fill="#F6C89F" />
          <ellipse cx="136" cy="93" rx="23" ry="28" fill="#F6C89F" />
          <ellipse cx="182" cy="96" rx="24" ry="29" fill="#F6C89F" />
          <path d="M164 102C172 114 192 114 204 102L198 124H162L164 102Z" fill={`url(#${grainId}-eggs)`} />
          <ellipse cx="70" cy="116" rx="24" ry="26" fill="#F4ECDC" />
          <ellipse cx="116" cy="114" rx="24" ry="28" fill="#F4ECDC" />
          <ellipse cx="161" cy="116" rx="25" ry="28" fill="#F4ECDC" />
          <path d="M91 105C94 114 94 123 89 130C97 128 100 116 97 105H91Z" fill="#171614" fillOpacity="0.7" />
          <path d="M137 104C140 114 140 124 135 132C143 129 146 116 143 104H137Z" fill="#171614" fillOpacity="0.7" />
          <path d="M182 106C185 115 184 124 180 130C188 127 190 117 187 106H182Z" fill="#171614" fillOpacity="0.7" />
          <path
            d="M36 126L70 111L94 124L117 110L140 124L163 109L186 125L201 112L218 119L212 135L200 135L194 164H166L158 150L150 164H116L108 150L100 164H62L55 150L48 164H45L36 126Z"
            fill="#548FB9"
          />
          <path
            d="M38 134L70 120L94 135L117 120L140 135L163 119L186 135L204 122L201 131L186 144L163 128L140 144L117 129L94 144L70 129L41 142L38 134Z"
            fill="#171614"
          />
          <path
            d="M46 144L70 131L94 146L117 131L140 146L163 130L186 146L195 162H49L46 144Z"
            fill={`url(#${grainId}-eggs)`}
          />
        </svg>
      );

    case 'wake-up':
      return (
        <svg
          viewBox="0 0 240 260"
          fill="none"
          aria-hidden="true"
          className={cn('h-full w-full select-none', className)}
        >
          <defs>
            <pattern id={`${grainId}-clock`} width="4" height="4" patternUnits="userSpaceOnUse">
              <circle cx="1.2" cy="1.2" r="0.75" fill="#171614" fillOpacity="0.55" />
            </pattern>
          </defs>
          <rect x="116" y="72" width="8" height="18" fill="#171614" />
          <path d="M56 96C52 74 74 58 96 68L102 88L68 106L56 96Z" fill="#FA3A00" />
          <path d="M58 94C58 76 74 63 94 69L90 83L64 98L58 94Z" fill={`url(#${grainId}-clock)`} />
          <path d="M72 64C81 60 91 62 97 68L92 75C85 71 78 70 72 72V64Z" fill="#171614" />
          <path d="M184 96C188 74 166 58 144 68L138 88L172 106L184 96Z" fill="#FA3A00" />
          <path d="M182 94C182 76 166 63 146 69L150 83L176 98L182 94Z" fill={`url(#${grainId}-clock)`} />
          <path d="M168 64C159 60 149 62 143 68L148 75C155 71 162 70 168 72V64Z" fill="#171614" />
          <path d="M84 198L72 222L86 226L98 205L84 198Z" fill="#171614" />
          <path d="M156 198L168 222L154 226L142 205L156 198Z" fill="#171614" />
          <circle cx="120" cy="148" r="64" fill="#FA3A00" />
          <circle cx="120" cy="148" r="51" fill="#F6DFBE" />
          <rect x="118" y="102" width="4" height="9" rx="1" fill="#171614" />
          <rect x="118" y="185" width="4" height="9" rx="1" fill="#171614" />
          <rect x="74" y="146" width="9" height="4" rx="1" fill="#171614" />
          <rect x="157" y="146" width="9" height="4" rx="1" fill="#171614" />
          <circle cx="143" cy="109" r="2.2" fill="#171614" />
          <circle cx="159" cy="126" r="2.2" fill="#171614" />
          <circle cx="159" cy="171" r="2.2" fill="#171614" />
          <circle cx="143" cy="187" r="2.2" fill="#171614" />
          <circle cx="97" cy="187" r="2.2" fill="#171614" />
          <circle cx="81" cy="171" r="2.2" fill="#171614" />
          <circle cx="81" cy="126" r="2.2" fill="#171614" />
          <circle cx="97" cy="109" r="2.2" fill="#171614" />
          <path d="M120 148V116" stroke="#171614" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M120 148L142 152" stroke="#171614" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="120" cy="148" r="5.5" fill="#FA3A00" stroke="#171614" strokeWidth="2.5" />
        </svg>
      );

    case 'get-dressed':
      return (
        <svg
          viewBox="0 0 260 240"
          fill="none"
          aria-hidden="true"
          className={cn('h-full w-full select-none', className)}
        >
          <defs>
            <pattern id={`${grainId}-socks`} width="4" height="4" patternUnits="userSpaceOnUse">
              <circle cx="1.2" cy="1.2" r="0.7" fill="#171614" fillOpacity="0.45" />
            </pattern>
          </defs>
          <g transform="translate(8 -12)">
            <path
              d="M54 88L72 64L142 108L188 94C204 90 214 102 208 114L154 146C140 153 128 151 116 142L54 88Z"
              fill="#7A6E18"
            />
            <path d="M188 94C204 90 214 102 208 114L192 124L180 97L188 94Z" fill="#171614" />
            <path d="M54 88L72 64L83 71L66 98L54 88Z" fill="#171614" fillOpacity="0.6" />
          </g>
          <g transform="translate(-4 18)">
            <path
              d="M44 102L65 74L138 124L189 109C206 104 218 118 210 132L152 164C138 172 122 170 109 158L44 102Z"
              fill="#8D7E1F"
            />
            <path
              d="M44 102L65 74L138 124L189 109C206 104 218 118 210 132L152 164C138 172 122 170 109 158L44 102Z"
              fill={`url(#${grainId}-socks)`}
            />
            <path d="M189 109C206 104 218 118 210 132L192 142L180 112L189 109Z" fill="#171614" />
            <path d="M111 159C123 170 136 171 146 167L131 144L111 159Z" fill="#171614" />
            <path d="M54 89L73 102" stroke="#171614" strokeWidth="2" strokeOpacity="0.55" />
            <path d="M62 81L81 94" stroke="#171614" strokeWidth="2" strokeOpacity="0.55" />
            <path d="M76 112L122 144" stroke="#171614" strokeWidth="1.5" strokeDasharray="3 4" strokeOpacity="0.5" />
          </g>
        </svg>
      );

    case 'walk-the-dog':
      return (
        <svg
          viewBox="0 0 240 280"
          fill="none"
          aria-hidden="true"
          className={cn('h-full w-full select-none', className)}
        >
          <path d="M148 22L210 22L204 270L142 270L148 22Z" fill="#FA3A00" />
          <path d="M72 0H240V46C210 56 184 36 164 46C140 58 106 38 72 0Z" fill="#DF78D8" />
          <path d="M147 92L120 74L112 88L147 116V92Z" fill="#FA3A00" />
          <circle cx="182" cy="76" r="11" fill="#DF78D8" />
          <path d="M22 36C36 24 58 26 66 44L78 82L40 94L22 52C19 45 19 39 22 36Z" fill="#DF78D8" />
          <path d="M26 52L64 40M32 67L70 55M38 81L74 70" stroke="#171614" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M46 92L42 216C42 238 66 238 72 218L84 186"
            stroke="#171614"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M66 154L96 142L108 164L168 168L178 214L172 268H152L148 222H106L96 268H76L84 202L62 184L66 154Z"
            fill="#F4ECDC"
          />
          <path d="M168 174L204 162L214 176L176 196L168 174Z" fill="#F4ECDC" />
          <path d="M160 166L170 138L182 146L172 172L160 166Z" fill="#171614" />
          <path d="M84 148L108 140L106 168L88 166L84 148Z" fill="#171614" />
          <path d="M118 182L138 178L134 200L116 196L118 182Z" fill="#171614" />
          <path d="M98 166L116 172L112 184L94 176L98 166Z" fill="#171614" />
          <circle cx="62" cy="170" r="5" fill="#171614" />
          <circle cx="77" cy="161" r="2.8" fill="#171614" />
          <path d="M62 184L74 188L70 198L58 192L62 184Z" fill="#FA3A00" />
        </svg>
      );
  }
}

export const EditorialCardTransition = forwardRef<HTMLDivElement, EditorialCardTransitionProps>(
  function EditorialCardTransition(
    {
      items = DEFAULT_RITUAL_ITEMS,
      activeId: controlledActiveId,
      defaultActiveId = null,
      onActiveChange,
      brandLabel = 'MORNING, MOSTLY',
      headlinePrimary = 'Five small rituals',
      headlineAccent = 'before',
      headlineSecondary = 'nine a.m.',
      introCopy = 'A print series about the hour that belongs to no one else. Scroll sideways to walk through the morning.',
      editionNote = 'Risograph, 3 colours per print · 240 × 300 mm · edition of 50',
      studioCredit = 'Printed at Morningside Press, mostly in the morning',
      transitionDuration = 0.62,
      showPaperGrain = true,
      theme = 'auto',
      className,
      ...rest
    },
    ref
  ) {
    const rawId = useId();
    const safeId = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);
    const prefersReducedMotion = useReducedMotion();

    const containerRef = useRef<HTMLDivElement | null>(null);
    const trackRef = useRef<HTMLDivElement | null>(null);
    const dragStateRef = useRef<{ isDown: boolean; startX: number; scrollLeft: number; moved: boolean }>({
      isDown: false,
      startX: 0,
      scrollLeft: 0,
      moved: false,
    });

    const isControlled = controlledActiveId !== undefined;
    const [uncontrolledActiveId, setUncontrolledActiveId] = useState<string | null>(defaultActiveId);
    const activeId = isControlled ? controlledActiveId : uncontrolledActiveId;

    const [origin, setOrigin] = useState<TransitionOrigin>({ xPct: 8, yPct: 10, delayExit: false });
    const [activeNav, setActiveNav] = useState<NavTab>('RITUALS');
    const [scrollProgress, setScrollProgress] = useState<number>(0);
    const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

    const activeIndex = useMemo(
      () => (activeId ? items.findIndex((item) => item.id === activeId) : -1),
      [activeId, items]
    );
    const activeItem = activeIndex >= 0 ? items[activeIndex] : null;
    const nextItem = activeIndex >= 0 ? items[(activeIndex + 1) % items.length] : null;

    const setContainerRefs = useCallback(
      (node: HTMLDivElement | null) => {
        containerRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    const setActive = useCallback(
      (nextId: string | null) => {
        if (!isControlled) {
          setUncontrolledActiveId(nextId);
        }
        onActiveChange?.(nextId);
      },
      [isControlled, onActiveChange]
    );

    const computeOriginFromEvent = useCallback(
      (event?: React.MouseEvent<HTMLElement>, fallback: { xPct: number; yPct: number } = { xPct: 8, yPct: 10 }) => {
        const host = containerRef.current;
        if (!host || !event || (event.clientX === 0 && event.clientY === 0)) {
          return fallback;
        }
        const rect = host.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return fallback;
        const xPct = Math.max(2, Math.min(98, ((event.clientX - rect.left) / rect.width) * 100));
        const yPct = Math.max(2, Math.min(98, ((event.clientY - rect.top) / rect.height) * 100));
        return { xPct, yPct };
      },
      []
    );

    const handleOpenCard = useCallback(
      (item: EditorialRitualItem, event?: React.MouseEvent<HTMLElement>) => {
        if (dragStateRef.current.moved) return;
        const clickOrigin = event
          ? computeOriginFromEvent(event, { xPct: 8, yPct: 10 })
          : { xPct: 8, yPct: 10 };
        setOrigin({
          xPct: Math.min(clickOrigin.xPct, 40),
          yPct: Math.min(clickOrigin.yPct, 34),
          delayExit: false,
        });
        setActive(item.id);
      },
      [computeOriginFromEvent, setActive]
    );

    const handleClosePage = useCallback(
      (fallbackOrigin: { xPct: number; yPct: number }, event?: React.MouseEvent<HTMLElement>) => {
        const exitOrigin = computeOriginFromEvent(event, fallbackOrigin);
        setOrigin({ ...exitOrigin, delayExit: true });
        setActive(null);
      },
      [computeOriginFromEvent, setActive]
    );

    const handleNextRitual = useCallback(
      (event?: React.MouseEvent<HTMLElement>) => {
        if (!nextItem) return;
        const nextOrigin = computeOriginFromEvent(event, { xPct: 92, yPct: 92 });
        setOrigin({ ...nextOrigin, delayExit: false });
        setActive(nextItem.id);
      },
      [computeOriginFromEvent, nextItem, setActive]
    );

    const syncScrollProgress = useCallback(() => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.max(0, Math.min(1, el.scrollLeft / maxScroll)));
    }, []);

    const handleWheel = useCallback(
      (event: React.WheelEvent<HTMLDivElement>) => {
        if (activeItem) return;
        const el = trackRef.current;
        if (!el) return;
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
          const maxScroll = el.scrollWidth - el.clientWidth;
          if (maxScroll > 0) {
            if ((event.deltaY > 0 && el.scrollLeft < maxScroll) || (event.deltaY < 0 && el.scrollLeft > 0)) {
              el.scrollLeft += event.deltaY;
            }
          }
        }
      },
      [activeItem]
    );

    const handlePointerDown = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
      const el = trackRef.current;
      if (!el) return;
      dragStateRef.current = {
        isDown: true,
        startX: event.pageX - el.offsetLeft,
        scrollLeft: el.scrollLeft,
        moved: false,
      };
    }, []);

    const handlePointerMove = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
      if (!dragStateRef.current.isDown) return;
      const el = trackRef.current;
      if (!el) return;
      const x = event.pageX - el.offsetLeft;
      const walk = x - dragStateRef.current.startX;
      if (Math.abs(walk) > 6) {
        dragStateRef.current.moved = true;
      }
      el.scrollLeft = dragStateRef.current.scrollLeft - walk * 1.15;
    }, []);

    const handlePointerUp = useCallback(() => {
      dragStateRef.current.isDown = false;
      window.setTimeout(() => {
        dragStateRef.current.moved = false;
      }, 40);
    }, []);

    const scrollToItemIndex = useCallback(
      (idx: number) => {
        const el = trackRef.current;
        if (!el) return;
        const maxScroll = el.scrollWidth - el.clientWidth;
        const ratio = items.length > 1 ? idx / (items.length - 1) : 0;
        el.scrollTo({
          left: maxScroll * ratio,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
      },
      [items.length, prefersReducedMotion]
    );

    useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && activeItem) {
          event.preventDefault();
          setOrigin({ xPct: 94, yPct: 8, delayExit: true });
          setActive(null);
        } else if (activeItem && event.key === 'ArrowRight' && nextItem) {
          event.preventDefault();
          setOrigin({ xPct: 92, yPct: 92, delayExit: false });
          setActive(nextItem.id);
        } else if (activeItem && event.key === 'ArrowLeft') {
          event.preventDefault();
          const prevIdx = (activeIndex - 1 + items.length) % items.length;
          setOrigin({ xPct: 8, yPct: 92, delayExit: false });
          setActive(items[prevIdx].id);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeIndex, activeItem, items, nextItem, setActive]);

    const liveMinutes = 420 + scrollProgress * 120;
    const liveClockText = formatClock(liveMinutes);
    const focusedIndex = useMemo(() => {
      if (items.length === 0) return 0;
      return Math.min(items.length - 1, Math.max(0, Math.round(scrollProgress * (items.length - 1))));
    }, [items.length, scrollProgress]);

    const liveRitualName = items[focusedIndex]?.title.toLowerCase() ?? 'morning';
    const effectiveDuration = prefersReducedMotion ? 0.16 : transitionDuration;

    const pageVariants = useMemo(
      () => ({
        initial: (customOrigin: TransitionOrigin) =>
          prefersReducedMotion
            ? { opacity: 0 }
            : { clipPath: `circle(0% at ${customOrigin.xPct}% ${customOrigin.yPct}%)` },
        animate: (customOrigin: TransitionOrigin) =>
          prefersReducedMotion
            ? { opacity: 1, transition: { duration: effectiveDuration, ease: EASE_EXPO } }
            : {
                clipPath: `circle(155% at ${customOrigin.xPct}% ${customOrigin.yPct}%)`,
                transition: { duration: effectiveDuration, ease: EASE_EXPO },
              },
        exit: (customOrigin: TransitionOrigin) =>
          prefersReducedMotion
            ? { opacity: 0, transition: { duration: 0.14 } }
            : {
                clipPath: `circle(0% at ${customOrigin.xPct}% ${customOrigin.yPct}%)`,
                transition: {
                  duration: effectiveDuration * 0.86,
                  ease: EASE_EXPO,
                  delay: customOrigin.delayExit ? 0.1 : 0,
                },
              },
      }),
      [effectiveDuration, prefersReducedMotion]
    );

    const themeClasses =
      theme === 'dark'
        ? 'bg-[#171614] text-[#F2EAE0]'
        : theme === 'light'
          ? 'bg-[#EBE1CF] text-[#171614]'
          : 'bg-[#EBE1CF] text-[#171614] dark:bg-[#171614] dark:text-[#F2EAE0]';

    const mutedTextClasses =
      theme === 'dark'
        ? 'text-[#A99F91]'
        : theme === 'light'
          ? 'text-[#5E584F]'
          : 'text-[#5E584F] dark:text-[#A99F91]';

    const subtleRuleClasses =
      theme === 'dark'
        ? 'bg-[#35322D]'
        : theme === 'light'
          ? 'bg-[#CFC5B2]'
          : 'bg-[#CFC5B2] dark:bg-[#35322D]';

    return (
      <section
        ref={setContainerRefs}
        aria-label={`${brandLabel} editorial card showcase`}
        className={cn(
          'relative w-full overflow-hidden select-none font-sans antialiased',
          'min-h-[580px] sm:min-h-[620px]',
          themeClasses,
          className
        )}
        onWheel={handleWheel}
        {...rest}
      >
        {showPaperGrain && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full opacity-[0.045] mix-blend-multiply"
          >
            <filter id={`${safeId}-paper-grain`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#${safeId}-paper-grain)`} />
          </svg>
        )}

        {/* GALLERY LAYER */}
        <div className="relative z-0 flex h-full min-h-[580px] sm:min-h-[620px] flex-col justify-between px-5 py-5 sm:px-8 sm:py-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveNav('RITUALS');
                scrollToItemIndex(0);
              }}
              className="inline-flex items-center gap-1.5 text-left text-[12px] font-black tracking-[0.04em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB3A00]"
            >
              <span>{brandLabel}</span>
              <span className="inline-block h-2 w-2 rounded-full bg-[#FB3A00]" aria-hidden="true" />
            </button>

            <nav aria-label="Editorial sections" className="hidden sm:flex items-center gap-5">
              {NAV_TABS.map((tab) => {
                const isSelected = activeNav === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveNav(tab)}
                    className={cn(
                      'font-mono text-[10px] tracking-[0.14em] uppercase transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB3A00]',
                      isSelected ? 'opacity-100 font-semibold underline underline-offset-4' : 'opacity-65 hover:opacity-100'
                    )}
                  >
                    {tab}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.04em] tabular-nums">
              <span className="font-semibold text-[#FB3A00]">{liveClockText}</span>
              <span className={cn('max-w-[100px] truncate', mutedTextClasses)}>{liveRitualName}</span>
            </div>
          </header>

          {/* Hero Editorial Header */}
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-6 lg:col-span-6">
              <h1 className="text-[36px] sm:text-[46px] lg:text-[54px] font-black leading-[0.94] tracking-[-0.04em]">
                <span className="block">{headlinePrimary}</span>
                <span className="block">
                  <span className="text-[#FB3A00]">{headlineAccent}</span> {headlineSecondary}
                </span>
              </h1>
            </div>

            <div className="flex flex-col gap-3 md:col-span-6 lg:col-span-6 md:flex-row md:items-end md:justify-between">
              <p className={cn('max-w-[270px] text-[12px] sm:text-[13px] leading-[1.45]', mutedTextClasses)}>
                {activeNav === 'PRINTS'
                  ? 'Three-colour risograph proofs on 240gsm Munken Lynx. Click any print to inspect full steps.'
                  : activeNav === 'SHOP'
                    ? 'Numbered edition of 50 prints per morning ritual. Ships flat in archival sleeves.'
                    : activeNav === 'ABOUT'
                      ? 'An independent print chronicle documenting the quietest two hours of the day.'
                      : introCopy}
              </p>

              <button
                type="button"
                onClick={() => scrollToItemIndex((focusedIndex + 1) % items.length)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 self-start md:self-end font-mono text-[10px] tracking-[0.14em] uppercase transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB3A00]',
                  mutedTextClasses
                )}
              >
                <span>SCROLL TO MOVE TIME</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Horizontal Scrollable Card Track */}
          <div
            ref={trackRef}
            onScroll={syncScrollProgress}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            className="mt-6 flex cursor-grab items-end gap-5 sm:gap-6 overflow-x-auto pb-3 pt-2 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((item, idx) => {
              const isHighlighted = hoveredCardId === item.id || (hoveredCardId === null && idx === focusedIndex);
              return (
                <article
                  key={item.id}
                  onMouseEnter={() => setHoveredCardId(item.id)}
                  onMouseLeave={() => setHoveredCardId(null)}
                  className="group w-[220px] sm:w-[244px] shrink-0"
                >
                  <button
                    type="button"
                    onClick={(e) => handleOpenCard(item, e)}
                    aria-label={`Open ${item.title} ritual (${item.time})`}
                    className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FB3A00] focus-visible:ring-offset-2"
                  >
                    <motion.div
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : {
                              y: isHighlighted ? -6 : 0,
                            }
                      }
                      transition={{ duration: 0.32, ease: EASE_EXPO }}
                      style={{ backgroundColor: item.surfaceColor }}
                      className={cn(
                        'relative aspect-[4/4.55] w-full overflow-hidden p-5 sm:p-6',
                        activeNav === 'PRINTS' && 'ring-1 ring-inset ring-[#171614]'
                      )}
                    >
                      {activeNav === 'PRINTS' && (
                        <span className="pointer-events-none absolute left-2.5 top-2 font-mono text-[9px] tracking-[0.12em] uppercase text-[#171614] opacity-60">
                          {item.index} · 240×300MM
                        </span>
                      )}
                      <div className="flex h-full w-full items-center justify-center transition-transform duration-300 ease-out group-hover:scale-[1.035]">
                        {item.customArtwork ? (
                          item.customArtwork
                        ) : item.artworkKey ? (
                          <RisographArtwork
                            artworkKey={item.artworkKey}
                            grainId={`${safeId}-card-${item.id}`}
                          />
                        ) : null}
                      </div>
                    </motion.div>

                    <div
                      className={cn(
                        'mt-3 transition-opacity duration-200',
                        isHighlighted ? 'opacity-100' : 'opacity-75 group-hover:opacity-100'
                      )}
                    >
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-[10px] font-medium tracking-[0.04em] text-[#FB3A00] tabular-nums">
                          {item.time}
                        </span>
                        <h2 className="text-[16px] sm:text-[17px] font-bold tracking-[-0.02em]">
                          {item.title}
                        </h2>
                      </div>

                      <p className={cn('mt-1 line-clamp-2 text-[11px] leading-[1.42]', mutedTextClasses)}>
                        {item.shortDescription}
                      </p>

                      <div className="mt-2.5">
                        <span
                          style={{ backgroundColor: item.badgeColor }}
                          className="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.1em] uppercase text-[#F4ECDC]"
                        >
                          {item.category}
                        </span>
                      </div>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>

          {/* Bottom Timeline Scrubber & Print Colophon */}
          <footer className="mt-4">
            <div className="relative flex items-center py-2">
              <div className={cn('relative h-[1px] w-full', subtleRuleClasses)}>
                <div
                  className="absolute left-0 top-0 h-[1.5px] bg-[#7A7265]"
                  style={{ width: `${Math.max(4, scrollProgress * 100)}%` }}
                />
                <div
                  className="pointer-events-none absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FB3A00]"
                  style={{ left: `${Math.max(1.5, Math.min(98.5, scrollProgress * 100))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.04em] tabular-nums">
              {items.map((item, idx) => {
                const isNearest = idx === focusedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToItemIndex(idx)}
                    className={cn(
                      'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FB3A00]',
                      isNearest ? 'font-semibold text-[#FB3A00]' : cn(mutedTextClasses, 'hover:opacity-100')
                    )}
                  >
                    {item.time}
                  </button>
                );
              })}
              <span className={mutedTextClasses}>09:00</span>
            </div>

            <div
              className={cn(
                'mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]',
                mutedTextClasses
              )}
            >
              <span>{editionNote}</span>
              <span>{studioCredit}</span>
            </div>
          </footer>
        </div>

        {/* FULL-PAGE RADIAL CLIP-PATH TRANSITION OVERLAY */}
        <AnimatePresence mode="wait" custom={origin}>
          {activeItem && (
            <motion.div
              key={activeItem.id}
              role="dialog"
              aria-modal="true"
              aria-label={`${activeItem.title} ritual detail page`}
              custom={origin}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              style={{
                backgroundColor: activeItem.surfaceColor,
                color: activeItem.inkColor ?? '#171614',
              }}
              className="absolute inset-0 z-30 flex flex-col justify-between overflow-y-auto px-5 py-5 sm:px-8 sm:py-6"
            >
              {/* Top Detail Bar */}
              <motion.div
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.14 } }}
                transition={{ duration: 0.32, delay: prefersReducedMotion ? 0 : 0.14, ease: EASE_EXPO }}
                className="flex items-center justify-between"
              >
                <button
                  type="button"
                  onClick={(e) => handleClosePage({ xPct: 8, yPct: 8 }, e)}
                  className="inline-flex items-center gap-2 font-mono text-[11px] font-medium tracking-[0.12em] uppercase transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171614]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>BACK TO THE MORNING</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleClosePage({ xPct: 94, yPct: 8 }, e)}
                  aria-label="Close ritual page"
                  className="group flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(23,22,20,0.32)] transition-colors duration-200 hover:bg-[#171614] hover:text-[#F4ECDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171614]"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>

              {/* Main 2-Column Editorial Spread */}
              <div className="relative my-auto grid grid-cols-1 items-center gap-8 py-6 lg:grid-cols-12">
                <div className="relative flex items-center justify-center lg:col-span-6">
                  <motion.span
                    aria-hidden="true"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.14 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : 0.16 }}
                    className="pointer-events-none absolute left-0 top-0 text-[72px] sm:text-[96px] font-black leading-none tracking-[-0.05em] tabular-nums"
                  >
                    {activeItem.index}
                  </motion.span>

                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 14 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
                    transition={{ duration: 0.48, delay: prefersReducedMotion ? 0 : 0.14, ease: EASE_EXPO }}
                    className="h-[220px] w-[220px] sm:h-[290px] sm:w-[290px]"
                  >
                    {activeItem.customArtwork ? (
                      activeItem.customArtwork
                    ) : activeItem.artworkKey ? (
                      <RisographArtwork
                        artworkKey={activeItem.artworkKey}
                        grainId={`${safeId}-page-${activeItem.id}`}
                      />
                    ) : null}
                  </motion.div>
                </div>

                <div className="lg:col-span-6 lg:pr-6">
                  <motion.div
                    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.38, delay: prefersReducedMotion ? 0 : 0.18, ease: EASE_EXPO }}
                    className="font-mono text-[10px] sm:text-[11px] font-medium tracking-[0.14em] uppercase opacity-75 tabular-nums"
                  >
                    {activeItem.time} &nbsp;·&nbsp; {activeItem.category} &nbsp;·&nbsp; {activeItem.duration}
                  </motion.div>

                  <motion.h2
                    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.42, delay: prefersReducedMotion ? 0 : 0.22, ease: EASE_EXPO }}
                    className="mt-2 text-[42px] sm:text-[54px] font-black leading-[0.96] tracking-[-0.04em]"
                  >
                    {activeItem.title}
                  </motion.h2>

                  <motion.p
                    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.42, delay: prefersReducedMotion ? 0 : 0.27, ease: EASE_EXPO }}
                    className="mt-3 max-w-[420px] text-[15px] sm:text-[17px] font-medium leading-[1.35] opacity-90"
                  >
                    {activeItem.lead}
                  </motion.p>

                  <ol className="mt-5 max-w-[440px]">
                    {activeItem.steps.map((step, sIdx) => (
                      <motion.li
                        key={step.number}
                        initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        transition={{
                          duration: 0.36,
                          delay: prefersReducedMotion ? 0 : 0.31 + sIdx * 0.045,
                          ease: EASE_EXPO,
                        }}
                        className="flex gap-4 border-t border-[rgba(23,22,20,0.16)] py-2.5 text-[12px] leading-[1.45]"
                      >
                        <span className="shrink-0 pt-0.5 font-mono text-[10px] font-semibold opacity-65 tabular-nums">
                          {step.number}
                        </span>
                        <span className="opacity-85">{step.text}</span>
                      </motion.li>
                    ))}
                  </ol>

                  <motion.div
                    initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    transition={{ duration: 0.4, delay: prefersReducedMotion ? 0 : 0.48, ease: EASE_EXPO }}
                    className="mt-4 grid max-w-[420px] grid-cols-3 gap-4 border-t border-[rgba(23,22,20,0.16)] pt-4"
                  >
                    {activeItem.metrics.map((metric) => (
                      <div key={metric.label}>
                        <div className="text-[20px] sm:text-[24px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
                          {metric.value}
                        </div>
                        <div className="mt-1.5 font-mono text-[9px] tracking-[0.12em] uppercase opacity-70">
                          {metric.label}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                </div>
              </div>

              {/* Detail Footer Bar */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.34, delay: prefersReducedMotion ? 0 : 0.36 }}
                className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.04em]"
              >
                <span className="opacity-70">{activeItem.printSpec}</span>
                {nextItem && (
                  <button
                    type="button"
                    onClick={handleNextRitual}
                    className="inline-flex items-center gap-2 font-semibold tracking-[0.12em] uppercase transition-opacity hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171614]"
                  >
                    <span>NEXT: {nextItem.title.toUpperCase()}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    );
  }
);

EditorialCardTransition.displayName = 'EditorialCardTransition';

export { EditorialCardTransition as Component, EditorialCardTransition as component };
export default EditorialCardTransition;