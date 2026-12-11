import http from "node:http";
import { CLI_VERSION } from "./version.js";
import {
  DEFAULT_DAEMON_PORT,
  generatePairingCode,
  isOriginAllowed,
  loadConfig,
  normalizeOrigin,
  saveConfig,
  verifyPairingCode,
} from "./config.js";
import { resolveTwentyFirstRunner, runPublishJob } from "./publish-runner.js";
import {
  validatePublishPayload,
  type DaemonStreamEvent,
} from "./types.js";

const MAX_BODY_BYTES = 512 * 1024;

export interface DaemonOptions {
  port?: number;
  allowOrigins?: string[];
  newCode?: boolean;
  apiKey?: string;
}

function setCorsAndPnaHeaders(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  originAllowed: boolean
): void {
  const origin = req.headers.origin;
  if (origin && (originAllowed || req.url === "/health")) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, X-CStudio-Pairing-Code"
  );
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  res.setHeader("Cache-Control", "no-store");
}

function readJsonBody(req: http.IncomingMessage, maxBytes: number): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;

    req.on("data", (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error(`Request body exceeds ${Math.round(maxBytes / 1024)}KB limit.`));
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(JSON.parse(text));
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });

    req.on("error", (err) => reject(err));
  });
}

function writeNdjson(res: http.ServerResponse, event: DaemonStreamEvent): void {
  if (!res.writableEnded) {
    res.write(JSON.stringify(event) + "\n");
  }
}

export function startDaemonServer(options: DaemonOptions = {}): {
  server: http.Server;
  port: number;
  pairingCode: string;
} {
  const port = options.port || DEFAULT_DAEMON_PORT;
  const config = loadConfig();

  if (options.newCode) {
    config.pairingCode = generatePairingCode();
  }
  if (options.allowOrigins && options.allowOrigins.length > 0) {
    const merged = new Set(config.allowedOrigins);
    for (const raw of options.allowOrigins) {
      const normalized = normalizeOrigin(raw);
      if (normalized) merged.add(normalized);
    }
    config.allowedOrigins = Array.from(merged);
  }
  saveConfig(config);

  let isPublishing = false;

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    const originAllowed = isOriginAllowed(origin, config.allowedOrigins);
    setCorsAndPnaHeaders(req, res, originAllowed);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqPath = (req.url || "/").split("?")[0];

    if (req.method === "GET" && reqPath === "/health") {
      const runner = resolveTwentyFirstRunner();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          cli: "cstudio",
          cliVersion: CLI_VERSION,
          originAllowed: !origin || originAllowed,
          has21stCli:
            runner.source === "env" || runner.source === "global-js",
          runnerSource: runner.source,
          requiresPairing: true,
        })
      );
      return;
    }

    if (req.method === "POST" && reqPath === "/publish") {
      if (!originAllowed) {
        res.writeHead(403, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            success: false,
            error: `Origin "${origin || "unknown"}" is not allowlisted. Restart with: cstudio listen --allow-origin ${origin || "<origin>"}`,
          })
        );
        return;
      }

      const providedCode = String(
        req.headers["x-cstudio-pairing-code"] || ""
      ).trim();
      if (!verifyPairingCode(config.pairingCode, providedCode)) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            success: false,
            error:
              "Invalid pairing code. Copy the Pairing Code shown in your `cstudio listen` terminal.",
          })
        );
        return;
      }

      if (isPublishing) {
        res.writeHead(409, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            success: false,
            error: "Another publish job is already running in this CLI agent.",
          })
        );
        return;
      }

      let rawBody: unknown;
      try {
        rawBody = await readJsonBody(req, MAX_BODY_BYTES);
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            success: false,
            error: err instanceof Error ? err.message : "Invalid request body",
          })
        );
        return;
      }

      let payload;
      try {
        payload = validatePublishPayload(rawBody);
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            success: false,
            error: err instanceof Error ? err.message : "Invalid payload",
          })
        );
        return;
      }

      isPublishing = true;
      res.writeHead(200, {
        "Content-Type": "application/x-ndjson; charset=utf-8",
      });

      console.log(
        `\n[cstudio] Incoming publish job from ${origin}: "${payload.name}" (${payload.slug}, mode=${payload.mode})`
      );

      try {
        const { result } = await runPublishJob(payload, {
          apiKey: options.apiKey,
          onStage: (stage, message) => {
            console.log(`[cstudio] [${stage}] ${message}`);
            writeNdjson(res, { type: "status", stage, message });
          },
          onLog: (line, stream) => {
            if (stream === "stderr") {
              console.error(`  [21st] ${line}`);
            } else {
              console.log(`  [21st] ${line}`);
            }
            writeNdjson(res, { type: "log", stream, line });
          },
        });

        writeNdjson(res, { type: "result", result });
        if (result.url) {
          console.log(`[cstudio] Result (${result.state}): ${result.url}`);
        } else {
          console.log(`[cstudio] Result (${result.state}): ${result.message || "done"}`);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unexpected publish error";
        console.error(`[cstudio] Error: ${message}`);
        writeNdjson(res, {
          type: "result",
          result: { state: "failed", message, exitCode: 1 },
        });
      } finally {
        isPublishing = false;
        res.end();
      }
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: false, error: "Not found" }));
  });

  server.listen(port, "127.0.0.1");
  return { server, port, pairingCode: config.pairingCode };
}
