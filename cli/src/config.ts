import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { CliConfig } from "./types.js";

export const DEFAULT_DAEMON_PORT = 4821;

export function getConfigDir(): string {
  const override = process.env.CSTUDIO_CONFIG_DIR?.trim();
  if (override) return path.resolve(override);
  return path.join(os.homedir(), ".cstudio");
}

export function getConfigPath(): string {
  return path.join(getConfigDir(), "config.json");
}

export function generatePairingCode(): string {
  const hex = randomBytes(8).toString("hex").toUpperCase();
  return `CS-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

export function normalizeOrigin(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function loadConfig(): CliConfig {
  const configPath = getConfigPath();
  if (fs.existsSync(configPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8")) as Partial<CliConfig>;
      const pairingCode =
        typeof parsed.pairingCode === "string" && parsed.pairingCode.trim().length >= 8
          ? parsed.pairingCode.trim()
          : generatePairingCode();
      const allowedOrigins = Array.isArray(parsed.allowedOrigins)
        ? parsed.allowedOrigins
            .map((o) => (typeof o === "string" ? normalizeOrigin(o) : null))
            .filter((o): o is string => Boolean(o))
        : [];
      return {
        pairingCode,
        allowedOrigins,
        defaultStudioUrl:
          typeof parsed.defaultStudioUrl === "string"
            ? parsed.defaultStudioUrl
            : undefined,
      };
    } catch {
      // Fall through to regenerate clean config
    }
  }

  const initial: CliConfig = {
    pairingCode: generatePairingCode(),
    allowedOrigins: [],
  };
  saveConfig(initial);
  return initial;
}

export function saveConfig(config: CliConfig): void {
  const dir = getConfigDir();
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const configPath = getConfigPath();
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n", {
    encoding: "utf8",
    mode: 0o600,
  });
}

export function verifyPairingCode(expected: string, provided: string): boolean {
  if (!expected || !provided) return false;
  const expectedDigest = createHash("sha256").update(expected.trim()).digest();
  const providedDigest = createHash("sha256").update(provided.trim()).digest();
  return timingSafeEqual(expectedDigest, providedDigest);
}

const TRUSTED_HOST_SUFFIXES = [".workers.dev", ".vercel.app", ".run.app"];

export function isOriginAllowed(
  rawOrigin: string | undefined,
  extraAllowedOrigins: string[] = []
): boolean {
  if (!rawOrigin) return false;
  const normalized = normalizeOrigin(rawOrigin);
  if (!normalized) return false;

  try {
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.toLowerCase();

    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "[::1]" ||
      hostname === "::1"
    ) {
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    }

    if (
      parsed.protocol === "https:" &&
      TRUSTED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
    ) {
      return true;
    }

    return extraAllowedOrigins.some(
      (allowed) => normalizeOrigin(allowed) === normalized
    );
  } catch {
    return false;
  }
}
