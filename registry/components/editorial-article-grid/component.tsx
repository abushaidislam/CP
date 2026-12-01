"use client";

import React, { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export interface EditorialArticleItem {
  id: string;
  date: string;
  title: string;
  author: string;
  role: string;
  href?: string;
}

export type EditorialGridTheme = "auto" | "dark" | "light";
export type EditorialGridColumns = 1 | 2 | 3;

export interface EditorialArticleGridProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  items?: EditorialArticleItem[];
  columns?: EditorialGridColumns;
  theme?: EditorialGridTheme;
  accentColor?: string;
  showDate?: boolean;
  showArrow?: boolean;
  onArticleClick?: (
    item: EditorialArticleItem,
    event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>
  ) => void;
}

export const DEFAULT_EDITORIAL_ARTICLES: EditorialArticleItem[] = [
  {
    id: "workflow-pipelines",
    date: "Mar 18",
    title: "Streamlining team onboarding with automated workflow pipelines.",
    author: "Elena Marsh",
    role: "Head of Operations",
    href: "#workflow-pipelines",
  },
  {
    id: "collaborative-dashboards",
    date: "Apr 2",
    title: "Why collaborative dashboards are replacing static reports.",
    author: "Daniel Reeves",
    role: "Product Lead, Helix",
    href: "#collaborative-dashboards",
  },
  {
    id: "customer-success-outreach",
    date: "Apr 14",
    title: "Scaling customer success through proactive, data-informed outreach.",
    author: "Priya Nair",
    role: "Growth Strategist",
    href: "#customer-success-outreach",
  },
];

const DEFAULT_ACCENT = "#7ccf00";
const SAFE_HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function resolveAccentColor(color?: string): string {
  if (typeof color === "string" && SAFE_HEX_REGEX.test(color.trim())) {
    return color.trim().toLowerCase();
  }
  return DEFAULT_ACCENT;
}

function getThemeClasses(theme: EditorialGridTheme) {
  if (theme === "dark") {
    return {
      card: "bg-[#181818] border-[#272727] hover:border-[#3d3d3d] hover:bg-[#1c1c1c]",
      date: "text-[#787878]",
      title: "text-[#fafafa]",
      authorDefault: "text-[#7ccf00]",
      role: "text-[#9f9f9f]",
      button:
        "bg-[#0a0a0a] border-[#2d2d2d] text-[#e5e5e5] group-hover:border-[#4a4a4a] group-hover:text-[#fafafa]",
      ring: "focus-visible:ring-offset-[#0a0a0a]",
    };
  }

  if (theme === "light") {
    return {
      card: "bg-white border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50/70",
      date: "text-zinc-500",
      title: "text-zinc-950",
      authorDefault: "text-[#4d8c00]",
      role: "text-zinc-500",
      button:
        "bg-zinc-50 border-zinc-200 text-zinc-700 group-hover:border-zinc-400 group-hover:text-zinc-950",
      ring: "focus-visible:ring-offset-white",
    };
  }

  return {
    card: "bg-white border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50/70 dark:bg-[#181818] dark:border-[#272727] dark:hover:border-[#3d3d3d] dark:hover:bg-[#1c1c1c]",
    date: "text-zinc-500 dark:text-[#787878]",
    title: "text-zinc-950 dark:text-[#fafafa]",
    authorDefault: "text-[#4d8c00] dark:text-[#7ccf00]",
    role: "text-zinc-500 dark:text-[#9f9f9f]",
    button:
      "bg-zinc-50 border-zinc-200 text-zinc-700 group-hover:border-zinc-400 group-hover:text-zinc-950 dark:bg-[#0a0a0a] dark:border-[#2d2d2d] dark:text-[#e5e5e5] dark:group-hover:border-[#4a4a4a] dark:group-hover:text-[#fafafa]",
    ring: "focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0a0a0a]",
  };
}

const COLUMN_CLASSES: Record<EditorialGridColumns, string> = {
  1: "grid-cols-1 max-w-md mx-auto",
  2: "grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto",
  3: "grid-cols-1 md:grid-cols-3",
};

interface EditorialArticleCardProps {
  item: EditorialArticleItem;
  index: number;
  themeClasses: ReturnType<typeof getThemeClasses>;
  accentColor: string;
  isDefaultAccent: boolean;
  showDate: boolean;
  showArrow: boolean;
  reducedMotion: boolean;
  headingId: string;
  onArticleClick?: EditorialArticleGridProps["onArticleClick"];
}

function EditorialArticleCard({
  item,
  index,
  themeClasses,
  accentColor,
  isDefaultAccent,
  showDate,
  showArrow,
  reducedMotion,
  headingId,
  onArticleClick,
}: EditorialArticleCardProps) {
  const handleClick = (
    event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>
  ) => {
    if (item.href?.startsWith("#")) {
      event.preventDefault();
    }
    onArticleClick?.(item, event);
  };

  const sharedClassName = cn(
    "group relative flex min-h-[242px] w-full flex-col justify-between overflow-hidden rounded-none border px-6 py-7 text-left transition-colors duration-200 ease-out",
    "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 focus-visible:ring-offset-2",
    themeClasses.card,
    themeClasses.ring
  );

  const innerContent = (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] origin-left scale-x-0 opacity-0 transition-[transform,opacity] duration-300 ease-out group-hover:scale-x-100 group-hover:opacity-100 group-focus-visible:scale-x-100 group-focus-visible:opacity-100"
        style={{ backgroundColor: accentColor }}
      />

      <div className="flex flex-col">
        {showDate && (
          <time
            className={cn(
              "mb-7 block text-[13px] font-normal leading-none tracking-[-0.01em] tabular-nums",
              themeClasses.date
            )}
          >
            {item.date}
          </time>
        )}

        <h3
          id={headingId}
          className={cn(
            "text-[19px] font-semibold leading-[1.32] tracking-[-0.02em] text-balance",
            themeClasses.title
          )}
        >
          {item.title}
        </h3>
      </div>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate text-[15px] font-medium leading-[1.3] tracking-[-0.01em]",
              isDefaultAccent && themeClasses.authorDefault
            )}
            style={isDefaultAccent ? undefined : { color: accentColor }}
          >
            {item.author}
          </p>
          <p
            className={cn(
              "mt-0.5 truncate text-[13.5px] font-normal leading-[1.35]",
              themeClasses.role
            )}
          >
            {item.role}
          </p>
        </div>

        {showArrow && (
          <span
            aria-hidden="true"
            className={cn(
              "relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-none border transition-colors duration-200 ease-out",
              themeClasses.button
            )}
          >
            {reducedMotion ? (
              <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.75]" />
            ) : (
              <>
                <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.75] transition-transform duration-200 ease-out group-hover:translate-x-5 group-hover:-translate-y-5 group-focus-visible:translate-x-5 group-focus-visible:-translate-y-5" />
                <ArrowUpRight className="absolute h-3.5 w-3.5 -translate-x-5 translate-y-5 stroke-[1.75] transition-transform duration-200 ease-out group-hover:translate-x-0 group-hover:translate-y-0 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0" />
              </>
            )}
          </span>
        )}
      </div>
    </>
  );

  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : {
              duration: 0.34,
              delay: index * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }
      }
      className="flex"
    >
      {item.href ? (
        <a
          href={item.href}
          aria-labelledby={headingId}
          onClick={handleClick}
          className={sharedClassName}
        >
          {innerContent}
        </a>
      ) : (
        <button
          type="button"
          aria-labelledby={headingId}
          onClick={handleClick}
          className={sharedClassName}
        >
          {innerContent}
        </button>
      )}
    </motion.article>
  );
}

export const EditorialArticleGrid = React.forwardRef<
  HTMLDivElement,
  EditorialArticleGridProps
>(
  (
    {
      items = DEFAULT_EDITORIAL_ARTICLES,
      columns = 3,
      theme = "auto",
      accentColor = DEFAULT_ACCENT,
      showDate = true,
      showArrow = true,
      onArticleClick,
      className,
      ...rest
    },
    ref
  ) => {
    const rawId = useId();
    const baseId = rawId.replace(/:/g, "");
    const reducedMotion = Boolean(useReducedMotion());
    const safeAccent = resolveAccentColor(accentColor);
    const isDefaultAccent = safeAccent === DEFAULT_ACCENT;
    const themeClasses = getThemeClasses(theme);
    const colClass = COLUMN_CLASSES[columns] ?? COLUMN_CLASSES[3];

    return (
      <div
        ref={ref}
        role="region"
        aria-label="Editorial articles"
        className={cn(
          "grid w-full max-w-[1048px] gap-4 font-sans antialiased",
          colClass,
          className
        )}
        {...rest}
      >
        {items.map((item, index) => (
          <EditorialArticleCard
            key={item.id}
            item={item}
            index={index}
            themeClasses={themeClasses}
            accentColor={safeAccent}
            isDefaultAccent={isDefaultAccent}
            showDate={showDate}
            showArrow={showArrow}
            reducedMotion={reducedMotion}
            headingId={`${baseId}-article-${index}`}
            onArticleClick={onArticleClick}
          />
        ))}
      </div>
    );
  }
);

EditorialArticleGrid.displayName = "EditorialArticleGrid";

export { EditorialArticleGrid as component, EditorialArticleGrid as Component };
export default EditorialArticleGrid;