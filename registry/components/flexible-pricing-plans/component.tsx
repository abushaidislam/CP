'use client';

import * as React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Code2, PlusCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export type BillingCycle = 'monthly' | 'yearly';
export type PricingTheme = 'auto' | 'light' | 'dark';
export type PricingStepIcon = 'subscribe' | 'build' | 'optimize';

export interface PricingStep {
  id: string;
  numeral: string;
  title: string;
  description: string;
  icon: PricingStepIcon;
}

export interface PricingPlan {
  id: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice?: number;
  tagline: string;
  ctaLabel: string;
  badge?: string;
  variant: 'light' | 'dark';
  featuresLabel?: string;
  features: string[];
}

export interface FlexiblePricingPlansProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  eyebrow?: string;
  headingPrimary?: string;
  headingMuted?: string;
  subtitle?: string;
  billingCycle?: BillingCycle;
  defaultBillingCycle?: BillingCycle;
  onBillingCycleChange?: (cycle: BillingCycle) => void;
  yearlyDiscountPercent?: number;
  currencySymbol?: string;
  steps?: PricingStep[];
  plans?: PricingPlan[];
  showGuideLines?: boolean;
  theme?: PricingTheme;
  onPlanSelect?: (
    plan: PricingPlan,
    cycle: BillingCycle,
    effectivePrice: number
  ) => void;
}

export const DEFAULT_PRICING_STEPS: PricingStep[] = [
  {
    id: 'subscribe',
    numeral: 'I',
    title: 'Subscribe',
    description: 'Pick a plan that fits your workflow.',
    icon: 'subscribe',
  },
  {
    id: 'build',
    numeral: 'II',
    title: 'Build',
    description: 'We develop custom AI solutions.',
    icon: 'build',
  },
  {
    id: 'optimize',
    numeral: 'III',
    title: 'Test & optimise',
    description: 'We optimize to maximize long-term impact.',
    icon: 'optimize',
  },
];

export const DEFAULT_PRICING_PLANS: PricingPlan[] = [
  {
    id: 'pro',
    name: 'Pro',
    monthlyPrice: 799,
    tagline: 'Ideal for growing teams',
    ctaLabel: 'Get In Touch',
    variant: 'light',
    featuresLabel: 'Feature:',
    features: [
      'Two pilots or 1 expanded build',
      'Full audit + 90-day plan',
      'Guardrails + human handoff',
      'Two workshops + handover docs',
      'Priority support (24\u201348h) + Slack',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: 999,
    tagline: 'For Large Organisations',
    ctaLabel: 'Get In Touch',
    badge: 'POPULAR',
    variant: 'dark',
    featuresLabel: 'Feature:',
    features: [
      'Three+ solutions across teams',
      'Security & compliance review',
      'Unlimited integrations (scope)',
      'Dedicated PM + on-call support',
      'Training program + playbooks/SOPs',
    ],
  },
];

function ChartAxisIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 4v16h18" />
      <path d="m7 14 4-4 3 3 5-6" />
    </svg>
  );
}

function StepIcon({
  icon,
  className,
}: {
  icon: PricingStepIcon;
  className?: string;
}) {
  if (icon === 'subscribe') {
    return (
      <PlusCircle className={className} strokeWidth={1.85} aria-hidden="true" />
    );
  }
  if (icon === 'build') {
    return <Code2 className={className} strokeWidth={1.85} aria-hidden="true" />;
  }
  return <ChartAxisIcon className={className} />;
}

function getThemeClasses(theme: PricingTheme) {
  if (theme === 'light') {
    return {
      sectionBg: 'bg-[#FAFAFB] text-[#111318]',
      guideLine: 'bg-[#E9E9EE]',
      eyebrowBg: 'bg-[#EFEFF2] text-[#1E2028]',
      eyebrowDot: 'bg-[#18181B]',
      headingPrimary: 'text-[#111318]',
      headingMuted: 'text-[#5E626E]',
      subtitle: 'text-[#52555E]',
      toggleTrack: 'bg-[#EBEBEF] border-[#E2E2E8]',
      togglePill: 'bg-[#FFFFFF] shadow-[0_2px_6px_rgba(0,0,0,0.08)]',
      toggleActiveText: 'text-[#111318]',
      toggleInactiveText: 'text-[#4B4E57] hover:text-[#111318]',
      stepsShell: 'bg-[#F0F0F3] border-[#E5E5EA]',
      stepCard:
        'bg-[#FFFFFF] border-[#E6E6EB] shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:border-[#D4D4DC] hover:shadow-[0_6px_16px_rgba(0,0,0,0.05)]',
      stepIcon: 'text-[#18181B]',
      stepNumeral: 'text-[#18181B]',
      stepTitle: 'text-[#111318]',
      stepDesc: 'text-[#52555E]',
      lightCardShell: 'bg-[#F2F2F5] border-[#E4E4E9]',
      lightCardUpper:
        'bg-[#FFFFFF] border-[#E6E6EB] shadow-[0_6px_20px_-6px_rgba(0,0,0,0.06)]',
      lightCardTagline: 'text-[#3F424A]',
      lightCardFeatureTitle: 'text-[#18181B]',
      lightCardFeatureText: 'text-[#3F424A]',
      lightCardCheck: 'text-[#18181B]',
      darkCardShell:
        'bg-[#111114] border-[#1D1D22] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)]',
      darkCardUpper: 'bg-[#FFFFFF] border-[#FFFFFF]',
      darkCardTagline: 'text-[#3F424A]',
    };
  }

  if (theme === 'dark') {
    return {
      sectionBg: 'bg-[#09090B] text-[#FAFAFA]',
      guideLine: 'bg-[#222228]',
      eyebrowBg: 'bg-[#18181D] text-[#E4E4E7] border border-[#27272E]',
      eyebrowDot: 'bg-[#FAFAFA]',
      headingPrimary: 'text-[#FAFAFA]',
      headingMuted: 'text-[#8E929E]',
      subtitle: 'text-[#A1A1AA]',
      toggleTrack: 'bg-[#16161B] border-[#27272E]',
      togglePill: 'bg-[#27272F] shadow-[0_2px_8px_rgba(0,0,0,0.4)]',
      toggleActiveText: 'text-[#FAFAFA]',
      toggleInactiveText: 'text-[#A1A1AA] hover:text-[#FAFAFA]',
      stepsShell: 'bg-[#121216] border-[#222229]',
      stepCard:
        'bg-[#18181D] border-[#27272F] shadow-[0_2px_10px_rgba(0,0,0,0.25)] hover:border-[#3A3A45]',
      stepIcon: 'text-[#F4F4F5]',
      stepNumeral: 'text-[#E4E4E7]',
      stepTitle: 'text-[#FAFAFA]',
      stepDesc: 'text-[#A1A1AA]',
      lightCardShell: 'bg-[#141418] border-[#25252D]',
      lightCardUpper:
        'bg-[#1C1C22] border-[#2B2B34] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]',
      lightCardTagline: 'text-[#D4D4D8]',
      lightCardFeatureTitle: 'text-[#FAFAFA]',
      lightCardFeatureText: 'text-[#D4D4D8]',
      lightCardCheck: 'text-[#F4F4F5]',
      darkCardShell:
        'bg-[#111114] border-[#32323C] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.65)]',
      darkCardUpper: 'bg-[#F8F8FA] border-[#F8F8FA]',
      darkCardTagline: 'text-[#3F424A]',
    };
  }

  return {
    sectionBg: 'bg-background text-foreground',
    guideLine: 'bg-border',
    eyebrowBg: 'bg-muted text-foreground',
    eyebrowDot: 'bg-foreground',
    headingPrimary: 'text-foreground',
    headingMuted: 'text-muted-foreground',
    subtitle: 'text-muted-foreground',
    toggleTrack: 'bg-muted border-border',
    togglePill:
      'bg-card shadow-[0_2px_6px_rgba(0,0,0,0.08)] dark:bg-[#27272F] dark:shadow-[0_2px_8px_rgba(0,0,0,0.4)]',
    toggleActiveText: 'text-foreground',
    toggleInactiveText: 'text-muted-foreground hover:text-foreground',
    stepsShell: 'bg-muted border-border dark:bg-[#121216] dark:border-[#222229]',
    stepCard:
      'bg-card border-border shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_16px_rgba(0,0,0,0.06)] dark:bg-[#18181D] dark:border-[#27272F] dark:hover:border-[#3A3A45]',
    stepIcon: 'text-foreground',
    stepNumeral: 'text-foreground',
    stepTitle: 'text-foreground',
    stepDesc: 'text-muted-foreground',
    lightCardShell:
      'bg-muted border-border dark:bg-[#141418] dark:border-[#25252D]',
    lightCardUpper:
      'bg-card border-border shadow-[0_6px_20px_-6px_rgba(0,0,0,0.06)] dark:bg-[#1C1C22] dark:border-[#2B2B34]',
    lightCardTagline: 'text-muted-foreground dark:text-[#D4D4D8]',
    lightCardFeatureTitle: 'text-foreground',
    lightCardFeatureText: 'text-muted-foreground dark:text-[#D4D4D8]',
    lightCardCheck: 'text-foreground',
    darkCardShell:
      'bg-[#111114] border-[#1D1D22] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)] dark:border-[#32323C]',
    darkCardUpper: 'bg-[#FFFFFF] border-[#FFFFFF]',
    darkCardTagline: 'text-[#3F424A]',
  };
}

const FlexiblePricingPlans = React.forwardRef<
  HTMLElement,
  FlexiblePricingPlansProps
>(
  (
    {
      eyebrow = 'OUR PRICING',
      headingPrimary = 'Simple,',
      headingMuted = 'Flexible Plans.',
      subtitle = 'Explore the key features that drive our partners growth.',
      billingCycle,
      defaultBillingCycle = 'monthly',
      onBillingCycleChange,
      yearlyDiscountPercent = 20,
      currencySymbol = '$',
      steps = DEFAULT_PRICING_STEPS,
      plans = DEFAULT_PRICING_PLANS,
      showGuideLines = true,
      theme = 'auto',
      onPlanSelect,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = React.useId();
    const instanceId = rawId.replace(/:/g, '');
    const shouldReduceMotion = useReducedMotion();

    const [internalCycle, setInternalCycle] =
      React.useState<BillingCycle>(defaultBillingCycle);
    const [selectedPlanId, setSelectedPlanId] = React.useState<string | null>(
      null
    );
    const feedbackTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
      null
    );

    const isControlled = billingCycle !== undefined;
    const activeCycle: BillingCycle = isControlled
      ? billingCycle
      : internalCycle;

    React.useEffect(() => {
      if (!isControlled) {
        setInternalCycle(defaultBillingCycle);
      }
    }, [defaultBillingCycle, isControlled]);

    React.useEffect(() => {
      return () => {
        if (feedbackTimerRef.current) {
          clearTimeout(feedbackTimerRef.current);
        }
      };
    }, []);

    const handleCycleChange = React.useCallback(
      (next: BillingCycle) => {
        if (next === activeCycle) return;
        if (!isControlled) {
          setInternalCycle(next);
        }
        onBillingCycleChange?.(next);
      },
      [activeCycle, isControlled, onBillingCycleChange]
    );

    const handleToggleKeyDown = React.useCallback(
      (event: React.KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault();
          handleCycleChange('yearly');
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault();
          handleCycleChange('monthly');
        }
      },
      [handleCycleChange]
    );

    const getEffectivePrice = React.useCallback(
      (plan: PricingPlan): number => {
        if (activeCycle === 'monthly') {
          return plan.monthlyPrice;
        }
        if (typeof plan.yearlyPrice === 'number') {
          return plan.yearlyPrice;
        }
        const safeDiscount = Math.min(Math.max(yearlyDiscountPercent, 0), 90);
        return Math.round(plan.monthlyPrice * (1 - safeDiscount / 100));
      },
      [activeCycle, yearlyDiscountPercent]
    );

    const handlePlanClick = React.useCallback(
      (plan: PricingPlan) => {
        const effectivePrice = getEffectivePrice(plan);
        setSelectedPlanId(plan.id);
        if (feedbackTimerRef.current) {
          clearTimeout(feedbackTimerRef.current);
        }
        feedbackTimerRef.current = setTimeout(() => {
          setSelectedPlanId((current) => (current === plan.id ? null : current));
        }, 1800);
        onPlanSelect?.(plan, activeCycle, effectivePrice);
      },
      [activeCycle, getEffectivePrice, onPlanSelect]
    );

    const t = getThemeClasses(theme);
    const headingId = `${instanceId}-pricing-heading`;

    return (
      <section
        ref={ref}
        aria-labelledby={headingId}
        className={cn(
          'relative w-full overflow-hidden py-12 px-4 sm:px-6 lg:py-16',
          t.sectionBg,
          className
        )}
        {...rest}
      >
        <div className="relative mx-auto max-w-[1120px] px-2 sm:px-6 lg:px-10">
          {showGuideLines && (
            <>
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-y-0 left-0 hidden w-px lg:block',
                  t.guideLine
                )}
              />
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-y-0 right-0 hidden w-px lg:block',
                  t.guideLine
                )}
              />
            </>
          )}

          <header className="mx-auto flex max-w-2xl flex-col items-center text-center">
            {eyebrow && (
              <div
                className={cn(
                  'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em]',
                  t.eyebrowBg
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn('h-1.5 w-1.5 rounded-full', t.eyebrowDot)}
                />
                <span>{eyebrow}</span>
              </div>
            )}

            <h2
              id={headingId}
              className="mt-4 text-3xl font-semibold tracking-[-0.035em] leading-[1.08] sm:text-5xl"
            >
              <span className={t.headingPrimary}>{headingPrimary}</span>{' '}
              <span className={t.headingMuted}>{headingMuted}</span>
            </h2>

            {subtitle && (
              <p
                className={cn(
                  'mt-3.5 max-w-lg text-sm leading-relaxed sm:text-[15px]',
                  t.subtitle
                )}
              >
                {subtitle}
              </p>
            )}

            <div
              role="radiogroup"
              aria-label="Billing cycle"
              onKeyDown={handleToggleKeyDown}
              className={cn(
                'mt-7 inline-flex items-center rounded-full border p-1',
                t.toggleTrack
              )}
            >
              {(
                [
                  { id: 'monthly', label: 'Monthly' },
                  {
                    id: 'yearly',
                    label:
                      yearlyDiscountPercent > 0
                        ? `Yearly (-${yearlyDiscountPercent}%)`
                        : 'Yearly',
                  },
                ] as const
              ).map((option) => {
                const isActive = activeCycle === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => handleCycleChange(option.id)}
                    className={cn(
                      'relative cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
                      isActive ? t.toggleActiveText : t.toggleInactiveText
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`${instanceId}-billing-pill`}
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className={cn(
                          'absolute inset-0 rounded-full',
                          t.togglePill
                        )}
                      />
                    )}
                    <span className="relative z-10 whitespace-nowrap">
                      {option.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </header>

          <div className="mt-9 grid grid-cols-1 items-stretch gap-4 lg:mt-10 lg:grid-cols-3">
            <ol
              aria-label="How it works"
              className={cn(
                'flex flex-col gap-1.5 rounded-[22px] border p-1.5',
                t.stepsShell
              )}
            >
              {steps.map((step, index) => (
                <motion.li
                  key={step.id}
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, y: 10 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.35,
                          delay: index * 0.06,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                  className={cn(
                    'flex flex-1 flex-col justify-between rounded-[17px] border p-5 transition-shadow duration-200',
                    t.stepCard
                  )}
                >
                  <div className="flex items-center justify-between">
                    <StepIcon
                      icon={step.icon}
                      className={cn('h-5 w-5', t.stepIcon)}
                    />
                    <span
                      className={cn(
                        'text-[13px] font-bold tracking-[0.04em]',
                        t.stepNumeral
                      )}
                    >
                      {step.numeral}
                    </span>
                  </div>

                  <div className="mt-7">
                    <h3
                      className={cn(
                        'text-[16px] font-semibold tracking-[-0.015em]',
                        t.stepTitle
                      )}
                    >
                      {step.title}
                    </h3>
                    <p
                      className={cn(
                        'mt-1 text-[13px] leading-snug',
                        t.stepDesc
                      )}
                    >
                      {step.description}
                    </p>
                  </div>
                </motion.li>
              ))}
            </ol>

            {plans.map((plan, index) => {
              const isDarkVariant = plan.variant === 'dark';
              const effectivePrice = getEffectivePrice(plan);
              const isJustSelected = selectedPlanId === plan.id;

              return (
                <motion.article
                  key={plan.id}
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.4,
                          delay: 0.1 + index * 0.08,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                  className={cn(
                    'flex flex-col rounded-[22px] border p-1.5',
                    isDarkVariant ? t.darkCardShell : t.lightCardShell
                  )}
                >
                  <div
                    className={cn(
                      'rounded-[17px] border p-3.5',
                      isDarkVariant ? t.darkCardUpper : t.lightCardUpper
                    )}
                  >
                    <div className="flex min-h-[126px] flex-col justify-between rounded-[14px] bg-[#121215] px-4 py-4 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[14px] font-medium text-[#E4E4E7]">
                          {plan.name}
                        </h3>
                        {plan.badge && (
                          <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#111114]">
                            {plan.badge}
                          </span>
                        )}
                      </div>

                      <div className="mt-6 flex items-baseline gap-1.5 overflow-hidden">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span
                            key={`${plan.id}-${effectivePrice}`}
                            initial={
                              shouldReduceMotion
                                ? false
                                : { opacity: 0, y: 8 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            exit={
                              shouldReduceMotion
                                ? undefined
                                : { opacity: 0, y: -8 }
                            }
                            transition={
                              shouldReduceMotion
                                ? { duration: 0 }
                                : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
                            }
                            className="text-[30px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums"
                          >
                            {currencySymbol}
                            {effectivePrice.toLocaleString('en-US')}
                          </motion.span>
                        </AnimatePresence>
                        <span className="sr-only">
                          per month
                          {activeCycle === 'yearly' ? ', billed yearly' : ''}
                        </span>
                      </div>
                    </div>

                    <p
                      className={cn(
                        'mt-3.5 px-0.5 text-[13px] font-normal',
                        isDarkVariant ? t.darkCardTagline : t.lightCardTagline
                      )}
                    >
                      {plan.tagline}
                    </p>

                    <button
                      type="button"
                      onClick={() => handlePlanClick(plan)}
                      className={cn(
                        'mt-3.5 flex h-11 w-full cursor-pointer items-center justify-center rounded-full bg-gradient-to-b from-[#232328] to-[#111114] px-5 text-[13px] font-medium text-white transition-transform duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                        isDarkVariant
                          ? 'shadow-[0_10px_20px_-5px_rgba(180,83,9,0.34),0_4px_10px_-2px_rgba(17,17,20,0.45)] hover:from-[#2B2B31] hover:to-[#151519]'
                          : 'shadow-[0_8px_18px_-4px_rgba(17,17,20,0.32)] hover:from-[#2B2B31] hover:to-[#151519]'
                      )}
                    >
                      <span>
                        {isJustSelected
                          ? `Selected \u2014 ${plan.name}`
                          : plan.ctaLabel}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col px-4 pt-5 pb-5">
                    <p
                      className={cn(
                        'text-[12.5px] font-semibold',
                        isDarkVariant ? 'text-white' : t.lightCardFeatureTitle
                      )}
                    >
                      {plan.featuresLabel ?? 'Feature:'}
                    </p>

                    <ul className="mt-3.5 space-y-3">
                      {plan.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2.5 text-[13px] leading-snug"
                        >
                          <Check
                            aria-hidden="true"
                            strokeWidth={2}
                            className={cn(
                              'mt-0.5 h-3.5 w-3.5 shrink-0',
                              isDarkVariant
                                ? 'text-[#E4E4E7]'
                                : t.lightCardCheck
                            )}
                          />
                          <span
                            className={
                              isDarkVariant
                                ? 'text-[#D4D4D8]'
                                : t.lightCardFeatureText
                            }
                          >
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>
    );
  }
);

FlexiblePricingPlans.displayName = 'FlexiblePricingPlans';

export {
  FlexiblePricingPlans,
  FlexiblePricingPlans as Component,
  FlexiblePricingPlans as component,
};
export default FlexiblePricingPlans;