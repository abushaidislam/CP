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
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface EquipmentItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt?: string;
}

export interface EquipmentProductCardsProps
  extends React.HTMLAttributes<HTMLElement> {
  items?: EquipmentItem[];
  showHeader?: boolean;
  eyebrow?: string;
  heading?: string;
  openBadgeLabel?: string;
  closeButtonLabel?: string;
  activeId?: string | null;
  defaultActiveId?: string | null;
  onActiveChange?: (id: string | null) => void;
}

export const DEFAULT_EQUIPMENT_ITEMS: EquipmentItem[] = [
  {
    id: 'motor-grader',
    title: 'Motor Grader',
    description:
      'Precision earthmoving machinery engineered with an articulated frame and hydraulic moldboard to grade haul roads, level site pads, and maintain smooth surface drainage across heavy-duty operations.',
    imageUrl:
      'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Heavy-duty industrial motor grader on studio surface',
  },
  {
    id: 'air-compressor',
    title: 'Air Compressor',
    description:
      'Essential equipment that supplies compressed air for pneumatic tools, drilling systems, and auxiliary site services—supporting various stages of heavy industrial processes.',
    imageUrl:
      'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Industrial skid-mounted air compressor on studio surface',
  },
  {
    id: 'telehandler',
    title: 'Telehandler',
    description:
      'Versatile material-handling units with extendable booms designed to lift, move, and position heavy components in restricted spaces. Commonly used for assembly, maintenance, and logistics support.',
    imageUrl:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=85',
    imageAlt: 'Telescopic material handler with pallet forks on studio surface',
  },
];

const TRANSITION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface CloseActionButtonProps {
  label: string;
  onClick: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  reducedMotion: boolean;
}

function CloseActionButton({
  label,
  onClick,
  buttonRef,
  reducedMotion,
}: CloseActionButtonProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={`${label} details`}
      className={cn(
        'relative inline-flex items-center rounded-md p-1 text-xs font-mono font-semibold tracking-wider cursor-pointer overflow-hidden',
        'transition-colors duration-200 ease-out active:scale-95',
        hovered
          ? 'bg-primary text-primary-foreground'
          : 'bg-foreground text-background',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
      )}
    >
      <div className="flex items-center gap-2">
        <motion.span
          layout={!reducedMotion}
          transition={{ duration: 0.22, ease: TRANSITION_EASE }}
          className={cn('px-2 select-none', hovered ? 'order-2' : 'order-1')}
        >
          {label}
        </motion.span>
        <motion.span
          layout={!reducedMotion}
          transition={{ duration: 0.22, ease: TRANSITION_EASE }}
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-sm bg-background text-foreground',
            hovered ? 'order-1' : 'order-2',
          )}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </motion.span>
      </div>
    </button>
  );
}

interface GridEquipmentCardProps {
  uid: string;
  item: EquipmentItem;
  index: number;
  isExpanded: boolean;
  anyExpanded: boolean;
  openBadgeLabel: string;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
  registerButtonRef: (id: string, el: HTMLButtonElement | null) => void;
}

function GridEquipmentCard({
  uid,
  item,
  index,
  isExpanded,
  anyExpanded,
  openBadgeLabel,
  reducedMotion,
  onSelect,
  registerButtonRef,
}: GridEquipmentCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 460, damping: 36, mass: 0.35 });
  const smoothY = useSpring(pointerY, { stiffness: 460, damping: 36, mass: 0.35 });
  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${smoothX}px ${smoothY}px, hsl(var(--foreground) / 0.08), transparent 72%)`;

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (reducedMotion || anyExpanded) return;
      const rect = e.currentTarget.getBoundingClientRect();
      pointerX.set(e.clientX - rect.left);
      pointerY.set(e.clientY - rect.top);
    },
    [pointerX, pointerY, reducedMotion, anyExpanded],
  );

  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (anyExpanded) return;
      const rect = e.currentTarget.getBoundingClientRect();
      pointerX.set(e.clientX - rect.left);
      pointerY.set(e.clientY - rect.top);
      setIsHovered(true);
    },
    [pointerX, pointerY, anyExpanded],
  );

  const handleMouseLeave = useCallback(() => {
    setIsHovered(false);
  }, []);

  const indexLabel = String(index + 1).padStart(2, '0');

  return (
    <div className="flex flex-col min-w-0 select-none">
      {isExpanded ? (
        <div
          aria-hidden="true"
          className="w-full aspect-[1/0.92] rounded-lg border border-transparent"
        />
      ) : (
        <motion.button
          layoutId={reducedMotion ? undefined : `${uid}-card-${item.id}`}
          transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: TRANSITION_EASE }}
          ref={(el) => registerButtonRef(item.id, el)}
          type="button"
          onClick={() => {
            setIsHovered(false);
            onSelect(item.id);
          }}
          onMouseEnter={handleMouseEnter}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          aria-expanded={isExpanded}
          aria-label={`Open ${item.title} details`}
          className={cn(
            'group relative w-full aspect-[1/0.92] rounded-lg bg-card text-card-foreground border border-border overflow-hidden text-left cursor-pointer',
            'transition-[box-shadow,border-color] duration-300 ease-out shadow-sm hover:shadow-xl hover:border-foreground/20 active:scale-[0.99]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent"
          />

          {!reducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{ background: spotlightBg }}
              animate={{ opacity: isHovered && !anyExpanded ? 1 : 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-10"
            />
          )}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 left-4 z-10 font-mono text-xs tabular-nums text-muted-foreground transition-colors duration-200 group-hover:text-foreground"
          >
            {indexLabel}
          </span>

          <motion.div
            layoutId={reducedMotion ? undefined : `${uid}-image-${item.id}`}
            transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: TRANSITION_EASE }}
            className={cn(
              'relative z-[1] w-full h-full flex items-end justify-center p-4 pt-9 transition-transform duration-300 ease-out',
              !reducedMotion && 'group-hover:-translate-y-1',
            )}
          >
            <img
              src={item.imageUrl}
              alt={item.imageAlt ?? item.title}
              draggable={false}
              className="w-full h-full rounded-md object-cover select-none pointer-events-none"
            />
          </motion.div>

          {!reducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{ x: smoothX, y: smoothY }}
              className="pointer-events-none absolute top-0 left-0 z-20 hidden sm:block"
            >
              <motion.div
                initial={false}
                animate={{
                  opacity: isHovered && !anyExpanded ? 1 : 0,
                  scale: isHovered && !anyExpanded ? 1 : 0.88,
                }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                <div className="-translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-2 rounded-md bg-foreground px-2.5 py-1.5 text-xs font-mono font-semibold tracking-wider text-background shadow-lg">
                  <span>{openBadgeLabel}</span>
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                </div>
              </motion.div>
            </motion.div>
          )}
        </motion.button>
      )}

      <div
        className={cn(
          'mt-2.5 flex items-center justify-between gap-2 px-0.5 select-none transition-opacity duration-200',
          isExpanded ? 'opacity-0' : 'opacity-100',
        )}
      >
        <div className="h-5 overflow-hidden">
          <div
            className={cn(
              'flex flex-col transition-transform duration-200 ease-out',
              !reducedMotion && isHovered && !anyExpanded
                ? '-translate-y-1/2'
                : 'translate-y-0',
            )}
          >
            <span className="h-5 leading-5 text-xs sm:text-sm font-medium tracking-tight text-muted-foreground">
              {item.title}
            </span>
            <span
              aria-hidden="true"
              className="h-5 leading-5 text-xs sm:text-sm font-semibold tracking-tight text-foreground"
            >
              {item.title}
            </span>
          </div>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            'font-mono text-xs tracking-wider text-muted-foreground transition-opacity duration-200',
            isHovered && !anyExpanded ? 'opacity-100' : 'opacity-0',
          )}
        >
          {openBadgeLabel} →
        </span>
      </div>
    </div>
  );
}

export const EquipmentProductCards = forwardRef<
  HTMLElement,
  EquipmentProductCardsProps
>(function EquipmentProductCards(
  {
    items = DEFAULT_EQUIPMENT_ITEMS,
    showHeader = true,
    eyebrow = 'Over 300 machines',
    heading = 'Our latest\ntechnology',
    openBadgeLabel = 'Open',
    closeButtonLabel = 'Close',
    activeId: controlledActiveId,
    defaultActiveId = null,
    onActiveChange,
    className,
    ...rest
  },
  ref,
) {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);
  const reducedMotion = Boolean(useReducedMotion());

  const [uncontrolledActiveId, setUncontrolledActiveId] = useState<string | null>(
    defaultActiveId,
  );
  const isControlled = controlledActiveId !== undefined;
  const activeId = isControlled ? controlledActiveId : uncontrolledActiveId;

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());
  const lastFocusedIdRef = useRef<string | null>(null);

  const registerButtonRef = useCallback(
    (id: string, el: HTMLButtonElement | null) => {
      if (el) {
        buttonRefs.current.set(id, el);
      } else {
        buttonRefs.current.delete(id);
      }
    },
    [],
  );

  const setActiveId = useCallback(
    (nextId: string | null) => {
      if (!isControlled) {
        setUncontrolledActiveId(nextId);
      }
      onActiveChange?.(nextId);
    },
    [isControlled, onActiveChange],
  );

  const handleSelect = useCallback(
    (id: string) => {
      lastFocusedIdRef.current = id;
      setActiveId(id);
    },
    [setActiveId],
  );

  const handleClose = useCallback(() => {
    const returnId = activeId ?? lastFocusedIdRef.current;
    setActiveId(null);
    if (returnId) {
      requestAnimationFrame(() => {
        buttonRefs.current.get(returnId)?.focus();
      });
    }
  }, [activeId, setActiveId]);

  const handleStep = useCallback(
    (delta: number) => {
      if (!activeId || items.length < 2) return;
      const idx = items.findIndex((it) => it.id === activeId);
      if (idx === -1) return;
      const nextIdx = (idx + delta + items.length) % items.length;
      const nextItem = items[nextIdx];
      if (!nextItem) return;
      lastFocusedIdRef.current = nextItem.id;
      setActiveId(nextItem.id);
    },
    [activeId, items, setActiveId],
  );

  useEffect(() => {
    if (!activeId) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeId, handleClose, handleStep]);

  const activeIndex = useMemo(
    () => (activeId ? items.findIndex((item) => item.id === activeId) : -1),
    [activeId, items],
  );
  const activeItem = activeIndex >= 0 ? items[activeIndex] : null;
  const headingLines = useMemo(() => heading.split('\n'), [heading]);

  return (
    <LayoutGroup id={uid}>
      <section
        ref={ref}
        className={cn(
          'w-full bg-background text-foreground px-3 sm:px-4 py-8 sm:py-12 overflow-x-clip',
          className,
        )}
        {...rest}
      >
        {showHeader && (
          <header className="mb-10 sm:mb-14 flex flex-col items-center text-center">
            {eyebrow && (
              <p className="mb-3 text-xs font-mono font-medium text-muted-foreground tabular-nums">
                {eyebrow}
              </p>
            )}
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight leading-none text-foreground">
              {headingLines.map((line, i) => (
                <React.Fragment key={i}>
                  {line}
                  {i < headingLines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </h2>
          </header>
        )}

        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
          aria-hidden={Boolean(activeItem)}
        >
          {items.map((item, idx) => (
            <GridEquipmentCard
              key={item.id}
              uid={uid}
              item={item}
              index={idx}
              isExpanded={activeId === item.id}
              anyExpanded={activeIndex >= 0}
              openBadgeLabel={openBadgeLabel}
              reducedMotion={reducedMotion}
              onSelect={handleSelect}
              registerButtonRef={registerButtonRef}
            />
          ))}
        </div>

        <AnimatePresence>
          {activeItem && (
            <>
              <motion.div
                key="fullscreen-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.25, ease: 'easeOut' }}
                onClick={handleClose}
                className="fixed inset-0 z-40 bg-background/85 backdrop-blur-sm"
                aria-hidden="true"
              />

              <div className="fixed inset-2.5 sm:inset-4 z-50 flex items-center justify-center pointer-events-none">
                <motion.div
                  key={activeItem.id}
                  layoutId={reducedMotion ? undefined : `${uid}-card-${activeItem.id}`}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={`${uid}-fs-title`}
                  aria-describedby={`${uid}-fs-desc`}
                  transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: TRANSITION_EASE }}
                  className="pointer-events-auto relative w-full h-full rounded-lg bg-card text-card-foreground border border-border overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 items-center p-6 sm:p-10 md:p-14 gap-8"
                >
                  <motion.div
                    initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
                    transition={{
                      duration: reducedMotion ? 0.01 : 0.3,
                      delay: reducedMotion ? 0 : 0.08,
                      ease: TRANSITION_EASE,
                    }}
                    className="md:col-span-5 z-10 flex flex-col justify-center pt-10 md:pt-0"
                  >
                    <p className="mb-3 font-mono text-xs text-muted-foreground tabular-nums">
                      {String(activeIndex + 1).padStart(2, '0')} /{' '}
                      {String(items.length).padStart(2, '0')}
                    </p>
                    <h3
                      id={`${uid}-fs-title`}
                      className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-tight text-foreground"
                    >
                      {activeItem.title}
                    </h3>
                    <p
                      id={`${uid}-fs-desc`}
                      className="mt-4 text-sm sm:text-base leading-relaxed text-muted-foreground"
                    >
                      {activeItem.description}
                    </p>
                  </motion.div>

                  <motion.div
                    layoutId={reducedMotion ? undefined : `${uid}-image-${activeItem.id}`}
                    transition={{ duration: reducedMotion ? 0.01 : 0.45, ease: TRANSITION_EASE }}
                    className="md:col-span-7 flex items-center justify-center w-full h-full max-h-[55vh] md:max-h-[75vh]"
                  >
                    <img
                      src={activeItem.imageUrl}
                      alt={activeItem.imageAlt ?? activeItem.title}
                      draggable={false}
                      className="w-full h-full rounded-md object-cover select-none"
                    />
                  </motion.div>

                  {items.length > 1 && (
                    <motion.div
                      initial={{ opacity: 0, y: reducedMotion ? 0 : 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
                      transition={{
                        duration: reducedMotion ? 0.01 : 0.24,
                        delay: reducedMotion ? 0 : 0.12,
                        ease: TRANSITION_EASE,
                      }}
                      className="absolute bottom-5 left-6 sm:bottom-7 sm:left-10 md:left-14 z-20 flex items-center gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => handleStep(-1)}
                        aria-label="Previous machine"
                        className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary text-secondary-foreground border border-border transition-colors duration-200 hover:bg-accent hover:text-accent-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStep(1)}
                        aria-label="Next machine"
                        className="flex h-8 w-8 items-center justify-center rounded-md bg-secondary text-secondary-foreground border border-border transition-colors duration-200 hover:bg-accent hover:text-accent-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </motion.div>
                  )}

                  <motion.div
                    initial={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reducedMotion ? 0 : -4 }}
                    transition={{
                      duration: reducedMotion ? 0.01 : 0.22,
                      delay: reducedMotion ? 0 : 0.1,
                      ease: TRANSITION_EASE,
                    }}
                    className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20"
                  >
                    <CloseActionButton
                      label={closeButtonLabel}
                      onClick={handleClose}
                      buttonRef={closeButtonRef}
                      reducedMotion={reducedMotion}
                    />
                  </motion.div>
                </motion.div>
              </div>
            </>
          )}
        </AnimatePresence>
      </section>
    </LayoutGroup>
  );
});

EquipmentProductCards.displayName = 'EquipmentProductCards';

export default EquipmentProductCards;