#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { CLI_VERSION } from "./version.js";
import {
  DEFAULT_DAEMON_PORT,
  getConfigPath,
  loadConfig,
  normalizeOrigin,
  saveConfig,
} from "./config.js";
import { startDaemonServer } from "./daemon.js";
import { resolveTwentyFirstRunner, runPublishJob } from "./publish-runner.js";
import {
  validatePublishPayload,
  type CliPublishJobRecord,
} from "./types.js";

function printHelp(): void {
  console.log(`cstudio v${CLI_VERSION} — Component Studio Local CLI & 21st.dev Publisher

Usage:
  cstudio listen [options]                     Start local agent for 1-click browser publishing
  cstudio publish <token-or-url> [options]     Download job from Component Studio and run 21st publish
  cstudio doctor                               Check Node, @21st-dev/cli, and 21st login status
  cstudio help                                 Show this help message

Options for 'listen':
  --port <number>            Port to bind on 127.0.0.1 (default: ${DEFAULT_DAEMON_PORT})
  --allow-origin <origin>    Allow an additional web origin (persisted in config)
  --new-code                 Rotate the pairing code
  --api-key <key>            Optional 21st.dev API key to forward to 21st publish

Options for 'publish':
  --url <origin>             Base URL of Component Studio (default: saved config or http://localhost:3000)
  --out <dir>                Save downloaded component files to <dir> instead of a temp folder
  --draft                    Create a 21st.dev draft & review URL without auto-publishing (default)
  --auto                     Auto-publish immediately through CLI without waiting for review
  --api-key <key>            Optional 21st.dev API key to forward to 21st publish
`);
}

function parseFlags(argv: string[]): {
  positional: string[];
  flags: Record<string, string | boolean>;
} {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const eqIndex = arg.indexOf("=");
    if (eqIndex > 0) {
      flags[arg.slice(2, eqIndex)] = arg.slice(eqIndex + 1);
      continue;
    }
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      flags[key] = next;
      i++;
    } else {
      flags[key] = true;
    }
  }

  return { positional, flags };
}

async function handlePublishCommand(args: string[]): Promise<void> {
  const { positional, flags } = parseFlags(args);
  const target = positional[0];
  if (!target) {
    console.error("Usage: cstudio publish <token-or-url> [--url <origin>] [--out <dir>] [--draft]");
    process.exit(1);
  }

  const config = loadConfig();
  let jobUrl: string;
  if (/^https?:\/\//i.test(target)) {
    jobUrl = target;
  } else {
    const baseRaw =
      typeof flags.url === "string"
        ? flags.url
        : config.defaultStudioUrl || "http://localhost:3000";
    const normalized = normalizeOrigin(baseRaw);
    if (!normalized) {
      console.error(`Invalid --url origin: ${baseRaw}`);
      process.exit(1);
    }
    config.defaultStudioUrl = normalized;
    saveConfig(config);
    jobUrl = `${normalized}/api/cli/publish-jobs/${encodeURIComponent(target)}`;
  }

  console.log(`[cstudio] Fetching publish job from ${jobUrl} ...`);
  const res = await fetch(jobUrl, {
    headers: { Accept: "application/json" },
  });
  const body = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    error?: string;
    job?: CliPublishJobRecord;
  };

  if (!res.ok || !body.success || !body.job) {
    console.error(
      `[cstudio] Failed to fetch publish job (HTTP ${res.status}): ${body.error || "Unknown error"}`
    );
    process.exit(1);
  }

  const payload = validatePublishPayload(body.job.payload);
  if (flags.auto === true) {
    payload.mode = "auto";
  } else if (flags.draft === true) {
    payload.mode = "draft";
  }

  const outDir = typeof flags.out === "string" ? flags.out : undefined;
  const apiKey = typeof flags["api-key"] === "string" ? flags["api-key"] : undefined;

  console.log(
    `[cstudio] Component: "${payload.name}" (${payload.slug}) | visibility=${payload.visibility} | mode=${payload.mode}`
  );
  if (payload.tags.length > 0) {
    console.log(`[cstudio] Tags: ${payload.tags.join(", ")}`);
  }

  const { result, workDir, cleanedUp } = await runPublishJob(payload, {
    outDir,
    apiKey,
    onStage: (_stage, message) => console.log(`[cstudio] ${message}`),
    onLog: (line, stream) => {
      if (stream === "stderr") console.error(`  ${line}`);
      else console.log(`  ${line}`);
    },
  });

  if (!cleanedUp && outDir) {
    console.log(`[cstudio] Files saved to: ${workDir}`);
  }

  if (result.state === "failed") {
    console.error(`\n[cstudio] Publish failed: ${result.message}`);
    if (result.url) console.error(`[cstudio] Draft/Editor URL: ${result.url}`);
    process.exit(result.exitCode || 1);
  }

  console.log(`\n[cstudio] ${result.state === "published" ? "Published!" : "Draft created!"}`);
  if (result.url) console.log(`  URL:         ${result.url}`);
  if (result.editorUrl && result.editorUrl !== result.url) {
    console.log(`  Editor URL:  ${result.editorUrl}`);
  }
  if (result.reviewUrl && result.reviewUrl !== result.url) {
    console.log(`  Review URL:  ${result.reviewUrl}`);
  }
  if (result.installRef) console.log(`  Install ref: ${result.installRef}`);
  if (result.catalogSubmitted === true) {
    console.log(`  Catalog:     ${result.catalogMessage || "Submitted for featuring"}`);
  } else if (result.catalogSubmitted === false && result.catalogMessage) {
    console.log(`  Catalog:     Not submitted (${result.catalogMessage})`);
  }
}

function handleListenCommand(args: string[]): void {
  const { flags } = parseFlags(args);
  const portRaw = typeof flags.port === "string" ? Number(flags.port) : DEFAULT_DAEMON_PORT;
  const port = Number.isFinite(portRaw) && portRaw > 0 && portRaw <= 65535 ? portRaw : DEFAULT_DAEMON_PORT;
  const allowOrigins =
    typeof flags["allow-origin"] === "string" ? [flags["allow-origin"]] : [];
  const newCode = flags["new-code"] === true;
  const apiKey = typeof flags["api-key"] === "string" ? flags["api-key"] : undefined;

  const { server, pairingCode } = startDaemonServer({
    port,
    allowOrigins,
    newCode,
    apiKey,
  });

  server.on("listening", () => {
    const runner = resolveTwentyFirstRunner();
    console.log(`\ncstudio local agent v${CLI_VERSION} listening on http://127.0.0.1:${port}`);
    console.log(`  Pairing Code : ${pairingCode}`);
    console.log(`  21st CLI     : ${runner.source} (${runner.command})`);
    console.log(`  Config File  : ${getConfigPath()}`);
    console.log("\nPaste the Pairing Code into Component Studio -> Publish to 21st.dev tab once.");
    console.log("Waiting for publish requests... (Press Ctrl+C to stop)\n");
  });

  server.on("error", (err) => {
    console.error(
      `[cstudio] Failed to start daemon on port ${port}: ${err.message}`
    );
    process.exit(1);
  });
}

function handleDoctorCommand(): void {
  const runner = resolveTwentyFirstRunner();
  const config = loadConfig();
  console.log(`cstudio v${CLI_VERSION} Diagnostics`);
  console.log(`  Node.js     : ${process.version}`);
  console.log(`  Config Path : ${getConfigPath()}`);
  console.log(`  21st Runner : ${runner.source} -> ${runner.command} ${runner.prefixArgs.join(" ")}`);

  const whoami = spawnSync(
    runner.command,
    [...runner.prefixArgs, "whoami"],
    { encoding: "utf8", shell: false, timeout: 10_000 }
  );
  if (whoami.status === 0 && whoami.stdout.trim()) {
    console.log(`  21st Auth   : Signed in (${whoami.stdout.trim()})`);
  } else {
    console.log("  21st Auth   : Not signed in (run `21st login` or set TWENTYFIRST_TOKEN)");
  }
  console.log(`  Pairing Code: ${config.pairingCode}`);
}

async function main(): Promise<void> {
  const [, , cmd, ...rest] = process.argv;
  if (!cmd || cmd === "help" || cmd === "--help" || cmd === "-h") {
    printHelp();
    return;
  }
  if (cmd === "--version" || cmd === "-v") {
    console.log(CLI_VERSION);
    return;
  }
  if (cmd === "listen") {
    handleListenCommand(rest);
    return;
  }
  if (cmd === "publish") {
    await handlePublishCommand(rest);
    return;
  }
  if (cmd === "doctor") {
    handleDoctorCommand();
    return;
  }

  console.error(`Unknown command: "${cmd}". Run 'cstudio help' for usage.`);
  process.exit(1);
}

main().catch((err) => {
  console.error("[cstudio] Fatal error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
