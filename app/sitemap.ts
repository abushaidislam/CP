import type { MetadataRoute } from "next";
import { readRegistrySummaries } from "@/lib/registry/server-registry";
import { getSiteOrigin } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteOrigin();
  const { summaries } = await readRegistrySummaries();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/design-system`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];

  const componentRoutes: MetadataRoute.Sitemap = summaries
    .filter((entry) => Boolean(entry.repoSlug || entry.id))
    .map((entry) => {
      const slug = entry.repoSlug || entry.id;
      const lastModified = entry.updatedAt
        ? new Date(entry.updatedAt)
        : new Date();
      return {
        url: `${baseUrl}/studio/${encodeURIComponent(slug)}`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      };
    });

  return [...staticRoutes, ...componentRoutes];
}
