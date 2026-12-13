'use client';

import * as React from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ParallaxTestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  image: string;
  avatar?: string;
  imageAlt?: string;
}

export interface ParallaxTestimonialShowcaseProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'children'> {
  /** Ordered list of testimonial banners to render vertically */
  items?: ParallaxTestimonialItem[];
  /** Vertical scroll parallax travel distance in pixels for each floating quote card */
  cardParallax?: number;
  /** Vertical scroll parallax percentage for each full-bleed background photograph */
  imageParallax?: number;
  /** Height of each full-bleed banner in pixels */
  bannerHeight?: number;
  /** Outer banner corner radius in pixels */
  bannerRadius?: number;
  /** Floating quote card corner radius in pixels */
  cardRadius?: number;
  /** Optional custom scroll container ref when mounted inside a nested scroll area */
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  /** Theme override: "auto" inherits the host theme, "light" or "dark" scopes card tokens */
  theme?: 'auto' | 'light' | 'dark';
}

export const DEFAULT_PARALLAX_TESTIMONIALS: ParallaxTestimonialItem[] = [
  {
    id: 'clara-bennett',
    quote:
      'I stopped spending hours second-guessing my daily rhythm. The sensor lets me stay present in my day instead of watching numbers.',
    author: 'Clara Bennett',
    role: 'Graduate Researcher',
    image:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&crop=faces,center&w=1600&q=85',
    avatar:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&crop=faces&w=160&h=160&q=80',
    imageAlt: 'Clara Bennett smiling outdoors in warm natural light',
  },
  {
    id: 'devon-brooks',
    quote:
      'I finally feel in control instead of constantly checking and guessing. That quiet freedom changes everything.',
    author: 'Devon Brooks',
    role: 'Product Engineer',
    image:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&crop=faces,center&w=1600&q=85',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&crop=faces&w=160&h=160&q=80',
    imageAlt: 'Devon Brooks smiling outdoors under a clear sky',
  },
  {
    id: 'hannah-mercer',
    quote:
      "For the first time in years, I'm not worried about sudden shifts overnight. Reliable tracking keeps me grounded so I can live normally.",
    author: 'Hannah Mercer',
    role: 'Expectant Mother',
    image:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&crop=faces,center&w=1600&q=85',
    avatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&crop=faces&w=160&h=160&q=80',
    imageAlt: 'Hannah Mercer smiling in soft natural window light',
  },
];

const SPRING_CONFIG = {
  stiffness: 150,
  damping: 26,
  mass: 0.35,
};

function OpeningQuoteMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 16"
      fill="currentColor"
      aria-hidden="true"
      className={cn('h-3.5 w-4 shrink-0', className)}
    >
      <path d="M0 16V9.36C0 6.59 0.72 4.35 2.16 2.64C3.6 0.93 5.57 0.05 8.08 0L8.8 1.92C7.25 2.24 6.08 2.93 5.28 4C4.48 5.07 4.05 6.4 4 8H7.84V16H0ZM11.2 16V9.36C11.2 6.59 11.92 4.35 13.36 2.64C14.8 0.93 16.77 0.05 19.28 0L20 1.92C18.45 2.24 17.28 2.93 16.48 4C15.68 5.07 15.25 6.4 15.2 8H19.04V16H11.2Z" />
    </svg>
  );
}

interface ParallaxTestimonialSlideProps {
  item: ParallaxTestimonialItem;
  index: number;
  total: number;
  cardParallax: number;
  imageParallax: number;
  bannerHeight: number;
  bannerRadius: number;
  cardRadius: number;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  reducedMotion: boolean;
  theme: 'auto' | 'light' | 'dark';
}

function ParallaxTestimonialSlide({
  item,
  index,
  total,
  cardParallax,
  imageParallax,
  bannerHeight,
  bannerRadius,
  cardRadius,
  scrollContainerRef,
  reducedMotion,
  theme,
}: ParallaxTestimonialSlideProps) {
  const slideRef = React.useRef<HTMLElement | null>(null);
  const quoteId = React.useId().replace(/:/g, '');

  const { scrollYProgress } = useScroll({
    target: slideRef,
    container: scrollContainerRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, SPRING_CONFIG);

  const clampedCardParallax = Math.max(0, Math.min(420, cardParallax));
  const clampedImageParallax = Math.max(0, Math.min(18, imageParallax));

  const cardY = useTransform(
    smoothProgress,
    [0.08, 0.5, 0.92],
    [clampedCardParallax, 0, -clampedCardParallax]
  );

  const imageY = useTransform(
    smoothProgress,
    [0, 1],
    [`-${clampedImageParallax}%`, `${clampedImageParallax}%`]
  );

  const isForcedLight = theme === 'light';
  const isForcedDark = theme === 'dark';

  const cardSurfaceStyle: React.CSSProperties = isForcedLight
    ? {
        backgroundColor: '#fbf9f8',
        color: '#1c1d22',
        borderColor: '#ece9e6',
        borderRadius: `${cardRadius}px`,
      }
    : isForcedDark
      ? {
          backgroundColor: '#141519',
          color: '#f4f4f6',
          borderColor: '#272930',
          borderRadius: `${cardRadius}px`,
        }
      : {
          borderRadius: `${cardRadius}px`,
        };

  const dividerStyle: React.CSSProperties | undefined = isForcedLight
    ? { borderColor: '#efecea' }
    : isForcedDark
      ? { borderColor: '#262830' }
      : undefined;

  const mutedTextStyle: React.CSSProperties | undefined = isForcedLight
    ? { color: '#71737d' }
    : isForcedDark
      ? { color: '#9ca0ad' }
      : undefined;

  return (
    <article
      ref={slideRef}
      aria-labelledby={quoteId}
      aria-roledescription="testimonial"
      aria-label={`Testimonial ${index + 1} of ${total} from ${item.author}`}
      className="relative w-full overflow-hidden bg-muted dark:bg-muted"
      style={{
        height: `${Math.max(380, bannerHeight)}px`,
        borderRadius: `${Math.max(0, bannerRadius)}px`,
      }}
    >
      {/* Full-bleed background photograph with subtle opposing vertical parallax */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-[14%] h-[128%] select-none will-change-transform"
        style={reducedMotion ? undefined : { y: imageY }}
      >
        <img
          src={item.image}
          alt={item.imageAlt ?? `${item.author} portrait`}
          loading={index === 0 ? 'eager' : 'lazy'}
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        <div
          className={cn(
            'absolute inset-0',
            theme === 'auto' &&
              'bg-foreground opacity-5 dark:bg-background dark:opacity-20',
            isForcedLight && 'bg-foreground opacity-5',
            isForcedDark && 'bg-background opacity-20'
          )}
        />
      </motion.div>

      {/* Static horizontal/vertical centering wrapper separated from animated inner card */}
      <div className="relative z-10 flex h-full w-full items-center justify-center px-4 sm:px-6">
        <motion.figure
          className={cn(
            'flex aspect-square w-full max-w-[310px] min-h-[300px] flex-col justify-between border shadow-2xl will-change-transform sm:max-w-[356px]',
            theme === 'auto' &&
              'border-border bg-card text-card-foreground dark:border-border dark:bg-card dark:text-card-foreground'
          )}
          style={{
            ...cardSurfaceStyle,
            ...(reducedMotion ? {} : { y: cardY }),
          }}
        >
          {/* Card top strip with circular portrait avatar and subtle hairline divider */}
          <div
            className={cn(
              'flex items-center border-b px-5 py-4 sm:px-6 sm:py-4',
              theme === 'auto' && 'border-border dark:border-border'
            )}
            style={dividerStyle}
          >
            <div
              className={cn(
                'h-9 w-9 shrink-0 overflow-hidden rounded-full border bg-muted',
                theme === 'auto' && 'border-border dark:border-border'
              )}
              style={dividerStyle}
            >
              <img
                src={item.avatar ?? item.image}
                alt={item.author}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>

          {/* Quote body and author attribution */}
          <div className="flex flex-1 flex-col justify-between px-5 pb-5 pt-8 sm:px-6 sm:pb-6 sm:pt-11">
            <div>
              <OpeningQuoteMark
                className={cn(
                  'mb-2.5 opacity-35',
                  theme === 'auto' &&
                    'text-muted-foreground dark:text-muted-foreground'
                )}
              />
              <blockquote
                id={quoteId}
                className="tabular-nums text-[15px] font-medium leading-[1.35] tracking-[-0.015em] sm:text-[17px]"
              >
                {item.quote}
              </blockquote>
            </div>

            <figcaption className="mt-6">
              <div className="text-[14px] font-medium leading-snug tracking-[-0.01em] sm:text-[15px]">
                {item.author}
              </div>
              <div
                className={cn(
                  'mt-0.5 text-[11px] font-normal leading-tight sm:text-[12px]',
                  theme === 'auto' &&
                    'text-muted-foreground dark:text-muted-foreground'
                )}
                style={mutedTextStyle}
              >
                {item.role}
              </div>
            </figcaption>
          </div>
        </motion.figure>
      </div>
    </article>
  );
}

export const ParallaxTestimonialShowcase = React.forwardRef<
  HTMLElement,
  ParallaxTestimonialShowcaseProps
>(function ParallaxTestimonialShowcase(
  {
    items = DEFAULT_PARALLAX_TESTIMONIALS,
    cardParallax = 220,
    imageParallax = 8,
    bannerHeight = 580,
    bannerRadius = 24,
    cardRadius = 20,
    scrollContainerRef,
    theme = 'auto',
    className,
    ...props
  },
  ref
) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(prefersReducedMotion);
  const safeItems = items.length > 0 ? items : DEFAULT_PARALLAX_TESTIMONIALS;

  return (
    <section
      ref={ref}
      aria-label="Customer testimonials"
      className={cn(
        'w-full flex flex-col gap-3 p-3 sm:gap-4 sm:p-4',
        className
      )}
      {...props}
    >
      {safeItems.map((item, index) => (
        <ParallaxTestimonialSlide
          key={item.id}
          item={item}
          index={index}
          total={safeItems.length}
          cardParallax={cardParallax}
          imageParallax={imageParallax}
          bannerHeight={bannerHeight}
          bannerRadius={bannerRadius}
          cardRadius={cardRadius}
          scrollContainerRef={scrollContainerRef}
          reducedMotion={reducedMotion}
          theme={theme}
        />
      ))}
    </section>
  );
});

ParallaxTestimonialShowcase.displayName = 'ParallaxTestimonialShowcase';

export const component = ParallaxTestimonialShowcase;
export const Component = ParallaxTestimonialShowcase;
export default ParallaxTestimonialShowcase;