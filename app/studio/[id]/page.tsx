import { cache } from "react";
import type { Metadata } from "next";
import { readSingleRepoComponent } from "@/lib/registry/server-registry";
import { StudioRouteClient } from "@/components/studio/studio-route-client";
import {
  DEFAULT_OG_IMAGE,
  buildPageMetadata,
  getSiteOrigin,
  serializeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

const getCachedRepoComponent = cache(async (id: string) => {
  if (!id) return null;
  return readSingleRepoComponent(id);
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id || "").trim();
  if (!decodedId) {
    return buildPageMetadata({
      title: "Component Not Found",
      description: "The requested component could not be found in Component Studio.",
      noIndex: true,
    });
  }

  const repoEntry = await getCachedRepoComponent(decodedId);
  if (!repoEntry) {
    return buildPageMetadata({
      title: "Component Not Found",
      description: `No component matching "${decodedId}" was found in Component Studio.`,
      noIndex: true,
    });
  }

  const { manifest } = repoEntry;
  const slug = manifest.slug || decodedId;
  const typeLabel = manifest.componentType || manifest.category || "UI";
  const description =
    manifest.description?.trim() ||
    `${manifest.name} — interactive ${typeLabel} React & Tailwind CSS component in Component Studio.`;
  const image =
    manifest.previewImage && !manifest.previewImage.startsWith("data:")
      ? manifest.previewImage
      : DEFAULT_OG_IMAGE;

  const keywords = Array.from(
    new Set(
      [
        manifest.name,
        slug,
        manifest.category,
        manifest.componentType,
        ...(manifest.tags || []),
        "React component",
        "Tailwind CSS",
        "Component Studio",
      ].filter((value): value is string => Boolean(value && value.trim()))
    )
  );

  return buildPageMetadata({
    title: `${manifest.name} — ${typeLabel} Component`,
    description,
    canonical: `/studio/${encodeURIComponent(slug)}`,
    image,
    imageAlt: `${manifest.name} preview`,
    keywords,
    type: "article",
  });
}

export default async function StudioWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id || "").trim();
  const repoEntry = decodedId ? await getCachedRepoComponent(decodedId) : null;

  const manifest = repoEntry?.manifest;
  const slug = manifest?.slug || decodedId;
  const siteOrigin = getSiteOrigin();
  const jsonLd = manifest
    ? {
        "@context": "https://schema.org",
        "@type": "SoftwareSourceCode",
        name: manifest.name,
        description:
          manifest.description?.trim() ||
          `${manifest.name} React & Tailwind CSS component`,
        url: `${siteOrigin}/studio/${encodeURIComponent(slug)}`,
        programmingLanguage: ["TypeScript", "React", "Tailwind CSS"],
        keywords: manifest.tags?.join(", "),
        dateCreated: manifest.createdAt
          ? new Date(manifest.createdAt).toISOString()
          : undefined,
        dateModified: manifest.updatedAt
          ? new Date(manifest.updatedAt).toISOString()
          : undefined,
        image:
          manifest.previewImage && !manifest.previewImage.startsWith("data:")
            ? `${siteOrigin}${manifest.previewImage}`
            : `${siteOrigin}${DEFAULT_OG_IMAGE}`,
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      )}
      <StudioRouteClient
        id={decodedId}
        initialComponent={repoEntry?.component ?? null}
        initialVariants={repoEntry?.manifest?.variants}
        initialActiveVariantId={repoEntry?.manifest?.activeVariantId}
      />
    </>
  );
}
