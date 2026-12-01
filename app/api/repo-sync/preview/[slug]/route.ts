import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { createHash } from "crypto";
import {
  COMPONENTS_DIR_REL,
  resolveSafeComponentDir,
  toComponentSlug,
} from "@/lib/registry/server-registry";
import {
  getRedisComponent,
  getRedisPreview,
  saveRedisPreview,
} from "@/lib/storage/redis-client";

export const runtime = "nodejs";

function detectImageContentType(buf: Buffer): string {
  if (
    buf.length >= 4 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xd8) {
    return "image/jpeg";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  const head = buf.subarray(0, 64).toString("utf-8").trimStart();
  if (head.startsWith("<svg") || head.startsWith("<?xml")) {
    return "image/svg+xml";
  }
  return "image/png";
}

function decodeSvgPreviewDataUrl(preview?: string | null): Buffer | null {
  if (!preview) return null;
  try {
    if (preview.startsWith("data:image/svg+xml;utf8,")) {
      return Buffer.from(
        decodeURIComponent(preview.slice("data:image/svg+xml;utf8,".length)),
        "utf-8"
      );
    }
    if (preview.startsWith("data:image/svg+xml;charset=utf-8,")) {
      return Buffer.from(
        decodeURIComponent(
          preview.slice("data:image/svg+xml;charset=utf-8,".length)
        ),
        "utf-8"
      );
    }
    if (preview.startsWith("data:image/svg+xml;base64,")) {
      return Buffer.from(
        preview.slice("data:image/svg+xml;base64,".length),
        "base64"
      );
    }
  } catch {
    return null;
  }
  return null;
}

async function readDiskPreviewAndVersion(compDir: string): Promise<{
  buffer: Buffer | null;
  version: number;
  manifestSvg: Buffer | null;
}> {
  const pngPath = path.join(compDir, "preview.png");
  const manifestPath = path.join(compDir, "manifest.json");

  const [diskResult, manifestRaw] = await Promise.all([
    fs
      .readFile(pngPath)
      .then(async (buf) => {
        if (buf.byteLength === 0) return { buf: null, mtime: 0 };
        const stat = await fs.stat(pngPath).catch(() => null);
        return { buf, mtime: stat ? Math.floor(stat.mtimeMs) : 0 };
      })
      .catch(() => ({ buf: null, mtime: 0 })),
    fs.readFile(manifestPath, "utf-8").catch(() => null),
  ]);

  let manifestVersion = 0;
  let manifestSvg: Buffer | null = null;
  if (manifestRaw) {
    try {
      const parsed = JSON.parse(manifestRaw) as {
        previewImage?: string;
        lastRepoSyncAt?: number;
        updatedAt?: number;
      };
      manifestVersion = parsed.lastRepoSyncAt || parsed.updatedAt || 0;
      manifestSvg = decodeSvgPreviewDataUrl(parsed.previewImage);
    } catch {
      // Ignore malformed manifest
    }
  }

  return {
    buffer: diskResult.buf,
    version: manifestVersion || diskResult.mtime || 0,
    manifestSvg,
  };
}

async function fetchGithubPreviewFallback(
  slug: string,
  versionHint: number
): Promise<Buffer | null> {
  const repo = process.env.GITHUB_REPO?.trim();
  if (!repo) return null;
  const cleanRepo = repo.replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
  if (!cleanRepo.includes("/")) return null;

  const branch = process.env.GITHUB_BRANCH?.trim() || "main";
  const token = process.env.GITHUB_TOKEN?.trim();
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Component-Studio-Preview",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${cleanRepo}/contents/${COMPONENTS_DIR_REL}/${encodeURIComponent(
        slug
      )}/preview.png?ref=${encodeURIComponent(branch)}`,
      { headers, cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { content?: string; encoding?: string };
    if (json.encoding === "base64" && json.content) {
      const cleanB64 = json.content.replace(/\s+/g, "");
      const buf = Buffer.from(cleanB64, "base64");
      if (buf.byteLength > 0) {
        void saveRedisPreview(
          slug,
          cleanB64,
          detectImageContentType(buf),
          versionHint || Date.now()
        ).catch(() => false);
        return buf;
      }
    }
  } catch {
    // Ignore remote fetch errors
  }
  return null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (!slug || slug.length > 160) {
      return new NextResponse("Invalid component slug", { status: 400 });
    }

    const cleanSlug = toComponentSlug(slug);
    let compDir: string;
    try {
      compDir = resolveSafeComponentDir(process.cwd(), cleanSlug);
    } catch {
      return new NextResponse("Invalid component slug", { status: 400 });
    }

    const requestedVersionRaw = req.nextUrl.searchParams.get("v");
    const requestedVersion = requestedVersionRaw
      ? Number(requestedVersionRaw)
      : NaN;

    const [redisPreview, diskData] = await Promise.all([
      getRedisPreview(cleanSlug).catch(() => null),
      readDiskPreviewAndVersion(compDir),
    ]);

    let imgBuffer: Buffer | null = null;
    let servedVersion = 0;

    if (
      redisPreview?.dataBase64 &&
      (!diskData.buffer || redisPreview.version >= diskData.version)
    ) {
      const redisBuf = Buffer.from(redisPreview.dataBase64, "base64");
      if (redisBuf.byteLength > 0) {
        imgBuffer = redisBuf;
        servedVersion = redisPreview.version || 0;
      }
    }

    if (!imgBuffer && diskData.buffer) {
      imgBuffer = diskData.buffer;
      servedVersion = diskData.version || 0;
    }

    if (!imgBuffer && diskData.manifestSvg) {
      imgBuffer = diskData.manifestSvg;
      servedVersion = diskData.version || 0;
    }

    if (!imgBuffer) {
      const redisComp = await getRedisComponent(cleanSlug).catch(() => null);
      const redisSvg = decodeSvgPreviewDataUrl(
        redisComp?.manifest?.previewImage
      );
      if (redisSvg) {
        imgBuffer = redisSvg;
        servedVersion =
          redisComp?.manifest?.lastRepoSyncAt ||
          redisComp?.manifest?.updatedAt ||
          0;
      }
    }

    if (!imgBuffer) {
      const versionHint = Number.isFinite(requestedVersion)
        ? requestedVersion
        : Date.now();
      const ghBuf = await fetchGithubPreviewFallback(cleanSlug, versionHint);
      if (ghBuf) {
        imgBuffer = ghBuf;
        servedVersion = versionHint;
      }
    }

    if (!imgBuffer || imgBuffer.byteLength === 0) {
      return new NextResponse("Preview not found", {
        status: 404,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      });
    }

    const hasVersionParam = Boolean(requestedVersionRaw);
    const isPotentiallyStaleForRequest =
      Number.isFinite(requestedVersion) &&
      requestedVersion > 0 &&
      servedVersion > 0 &&
      servedVersion < requestedVersion;

    const cacheControl = isPotentiallyStaleForRequest
      ? "public, max-age=10, must-revalidate"
      : hasVersionParam
      ? "public, max-age=31536000, immutable"
      : "public, max-age=3600, stale-while-revalidate=86400";

    const contentType = detectImageContentType(imgBuffer);
    const etag = `"${createHash("sha1").update(imgBuffer).digest("hex").slice(0, 16)}"`;
    const ifNoneMatch = req.headers.get("if-none-match");
    const etagMatches = Boolean(
      ifNoneMatch &&
        ifNoneMatch
          .split(",")
          .map((tag) => tag.trim().replace(/^W\//, ""))
          .includes(etag)
    );
    if (etagMatches) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": cacheControl,
        },
      });
    }

    return new NextResponse(new Uint8Array(imgBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(imgBuffer.byteLength),
        ETag: etag,
        "Cache-Control": cacheControl,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Failed to load preview image", { status: 500 });
  }
}
