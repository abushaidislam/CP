import fs from "node:fs/promises";
import path from "node:path";
import {
  isRedisConfigured,
  saveRedisComponent,
  saveRedisPreview,
} from "@/lib/storage/redis-client";
import {
  buildPreviewImageUrl,
  COMPONENTS_DIR_REL,
  type RepoComponentManifest,
} from "@/lib/registry/server-registry";
import type { StudioFiles } from "@/lib/store/studio-store";

async function syncAllComponentsToRedis() {
  if (!isRedisConfigured()) {
    console.error("Upstash Redis is not configured in .env.local or environment variables.");
    process.exit(1);
  }

  const componentsDir = path.join(process.cwd(), COMPONENTS_DIR_REL);
  const entries = await fs.readdir(componentsDir, { withFileTypes: true });
  const slugs = entries.filter((e) => e.isDirectory()).map((e) => e.name);

  console.log(`Found ${slugs.length} component directories in ${COMPONENTS_DIR_REL}. Syncing to Redis...`);

  let syncedComponents = 0;
  let syncedPreviews = 0;
  const failed: string[] = [];

  const BATCH_SIZE = 5;
  for (let i = 0; i < slugs.length; i += BATCH_SIZE) {
    const batch = slugs.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (slug) => {
        const compDir = path.join(componentsDir, slug);
        try {
          const [manifestRaw, componentTsx, defaultTsx, demoTsx, indexCss] =
            await Promise.all([
              fs.readFile(path.join(compDir, "manifest.json"), "utf-8"),
              fs.readFile(path.join(compDir, "component.tsx"), "utf-8").catch(() => ""),
              fs.readFile(path.join(compDir, "default.tsx"), "utf-8").catch(() => ""),
              fs.readFile(path.join(compDir, "demo.tsx"), "utf-8").catch(() => ""),
              fs.readFile(path.join(compDir, "index.css"), "utf-8").catch(() => ""),
            ]);

          const manifest = JSON.parse(manifestRaw) as RepoComponentManifest;
          const files: StudioFiles = {
            "component.tsx": componentTsx,
            "default.tsx": defaultTsx || demoTsx,
            "demo.tsx": demoTsx || defaultTsx,
            "index.css":
              indexCss ||
              "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n",
          };

          const pngPath = path.join(compDir, "preview.png");
          const pngStat = await fs.stat(pngPath).catch(() => null);
          if (pngStat && pngStat.size > 0) {
            const versionStamp = Math.floor(pngStat.mtimeMs) || Date.now();
            const pngBuf = await fs.readFile(pngPath);
            const previewOk = await saveRedisPreview(
              slug,
              pngBuf.toString("base64"),
              "image/png",
              versionStamp
            );
            if (previewOk) {
              syncedPreviews += 1;
              manifest.previewImage = buildPreviewImageUrl(slug, versionStamp);
            }
          }

          const ok = await saveRedisComponent(slug, manifest, files);
          if (!ok) {
            failed.push(slug);
            return;
          }
          syncedComponents += 1;
        } catch (err) {
          console.warn(`Failed to sync ${slug}:`, err instanceof Error ? err.message : err);
          failed.push(slug);
        }
      })
    );
  }

  console.log(
    `Done! Synced ${syncedComponents}/${slugs.length} components and ${syncedPreviews} previews to Redis.`
  );
  if (failed.length > 0) {
    console.warn(`Failed (${failed.length}): ${failed.join(", ")}`);
    process.exitCode = 1;
  }
}

syncAllComponentsToRedis();
