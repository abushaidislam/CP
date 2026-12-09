import type { Metadata } from "next";

export const SITE_NAME = "Component Studio";
export const DEFAULT_TITLE =
  "Component Studio — React & Tailwind Component Sandbox";
export const DEFAULT_DESCRIPTION =
  "An implementation of Vercel's Geist design language. Author React & Tailwind components in real-time with AST analysis and publish directly to 21st.dev.";
export const DEFAULT_OG_IMAGE = "/brand/og-card.png";

/**
 * Resolves the canonical site origin for metadataBase, sitemap, and robots.txt.
 */
export function getSiteOrigin(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    "http://localhost:3000";

  const trimmed = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function getMetadataBase(): URL {
  return new URL(getSiteOrigin());
}

export interface BuildPageMetadataOptions {
  title: string;
  description: string;
  canonical?: string;
  image?: string;
  imageAlt?: string;
  keywords?: string[];
  type?: "website" | "article";
  noIndex?: boolean;
}

/**
 * Builds consistent page-level Metadata with OpenGraph, Twitter, and canonical URLs.
 */
export function buildPageMetadata({
  title,
  description,
  canonical,
  image = DEFAULT_OG_IMAGE,
  imageAlt = SITE_NAME,
  keywords,
  type = "website",
  noIndex = false,
}: BuildPageMetadataOptions): Metadata {
  const ogTitle = title.includes(SITE_NAME) ? title : `${title} · ${SITE_NAME}`;

  return {
    title,
    description,
    keywords,
    alternates: canonical ? { canonical } : undefined,
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      type,
      siteName: SITE_NAME,
      title: ogTitle,
      description,
      url: canonical,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: [image],
    },
  };
}

/**
 * Serializes a JSON-LD object safely for inline script injection.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
