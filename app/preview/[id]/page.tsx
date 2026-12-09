import { cache } from "react";
import type { Metadata } from "next";
import { readSingleRepoComponent } from "@/lib/registry/server-registry";
import { StandalonePreviewClient } from "@/components/hub/standalone-preview-client";
import { buildPageMetadata } from "@/lib/seo";
import type { PreviewTheme } from "@/lib/store/studio-store";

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
      title: "Preview Not Found",
      description: "Component preview could not be found.",
      noIndex: true,
    });
  }

  const repoEntry = await getCachedRepoComponent(decodedId);
  if (!repoEntry) {
    return buildPageMetadata({
      title: `${decodedId} — Preview`,
      description: "Standalone component preview.",
      noIndex: true,
    });
  }

  const { manifest } = repoEntry;
  return buildPageMetadata({
    title: `${manifest.name} — Preview`,
    description:
      manifest.description?.trim() ||
      `Standalone interactive preview of ${manifest.name}.`,
    noIndex: true,
  });
}

export default async function StandalonePreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ theme?: string }>;
}) {
  const [{ id }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const decodedId = decodeURIComponent(id || "").trim();
  const repoEntry = decodedId ? await getCachedRepoComponent(decodedId) : null;
  const themeParam = resolvedSearchParams?.theme;
  const initialTheme: PreviewTheme | undefined =
    themeParam === "light" || themeParam === "dark" ? themeParam : undefined;

  return (
    <StandalonePreviewClient
      id={decodedId}
      initialComponent={repoEntry?.component ?? null}
      initialTheme={initialTheme}
    />
  );
}
