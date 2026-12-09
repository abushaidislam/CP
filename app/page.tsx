import type { Metadata } from "next";
import { readRegistrySummaries } from "@/lib/registry/server-registry";
import { HomeHubClient } from "@/components/hub/home-hub-client";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  SITE_NAME,
  buildPageMetadata,
  getSiteOrigin,
  serializeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  canonical: "/",
});

export default async function Home() {
  const { summaries } = await readRegistrySummaries();
  const siteOrigin = getSiteOrigin();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: `${siteOrigin}/`,
    numberOfItems: summaries.length,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <HomeHubClient initialSummaries={summaries} />
    </>
  );
}
