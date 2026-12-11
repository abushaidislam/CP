#!/usr/bin/env node

// src/index.ts
import { spawnSync } from "node:child_process";
// package.json
var package_default = {
  name: "cstudio-cli",
  version: "0.2.0",
  description: "Component Studio local CLI agent and 21st.dev publisher",
  type: "module",
  private: true,
  bin: {
    cstudio: "./dist/index.js"
  },
  main: "./dist/index.js",
  engines: {
    node: ">=18"
  },
  scripts: {
    build: "bun build src/index.ts --outdir dist --target node --format esm",
    typecheck: "tsc --noEmit",
    test: "bun test",
    "version:patch": "bun run ../scripts/bump-version.ts patch --pkg cli/package.json",
    "version:minor": "bun run ../scripts/bump-version.ts minor --pkg cli/package.json",
    "version:major": "bun run ../scripts/bump-version.ts major --pkg cli/package.json"
  }
};

// src/version.ts
var CLI_VERSION = package_default.version || "0.1.0";

// src/config.ts
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
var DEFAULT_DAEMON_PORT = 4821;
function getConfigDir() {
  const override = process.env.CSTUDIO_CONFIG_DIR?.trim();
  if (override)
    return path.resolve(override);
  return path.join(os.homedir(), ".cstudio");
}
function getConfigPath() {
  return path.join(getConfigDir(), "config.json");
}
function generatePairingCode() {
  const hex = randomBytes(8).toString("hex").toUpperCase();
  return `CS-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}
function normalizeOrigin(raw) {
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
function loadConfig() {
  const configPath = getConfigPath();
  if (fs.existsSync(configPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const pairingCode = typeof parsed.pairingCode === "string" && parsed.pairingCode.trim().length >= 8 ? parsed.pairingCode.trim() : generatePairingCode();
      const allowedOrigins = Array.isArray(parsed.allowedOrigins) ? parsed.allowedOrigins.map((o) => typeof o === "string" ? normalizeOrigin(o) : null).filter((o) => Boolean(o)) : [];
      return {
        pairingCode,
        allowedOrigins,
        defaultStudioUrl: typeof parsed.defaultStudioUrl === "string" ? parsed.defaultStudioUrl : undefined
      };
    } catch {}
  }
  const initial = {
    pairingCode: generatePairingCode(),
    allowedOrigins: []
  };
  saveConfig(initial);
  return initial;
}
function saveConfig(config) {
  const dir = getConfigDir();
  fs.mkdirSync(dir, { recursive: true, mode: 448 });
  const configPath = getConfigPath();
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + `
`, {
    encoding: "utf8",
    mode: 384
  });
}
function verifyPairingCode(expected, provided) {
  if (!expected || !provided)
    return false;
  const expectedDigest = createHash("sha256").update(expected.trim()).digest();
  const providedDigest = createHash("sha256").update(provided.trim()).digest();
  return timingSafeEqual(expectedDigest, providedDigest);
}
var TRUSTED_HOST_SUFFIXES = [".workers.dev", ".vercel.app", ".run.app"];
function isOriginAllowed(rawOrigin, extraAllowedOrigins = []) {
  if (!rawOrigin)
    return false;
  const normalized = normalizeOrigin(rawOrigin);
  if (!normalized)
    return false;
  try {
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.toLowerCase();
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1") {
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    }
    if (parsed.protocol === "https:" && TRUSTED_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) {
      return true;
    }
    return extraAllowedOrigins.some((allowed) => normalizeOrigin(allowed) === normalized);
  } catch {
    return false;
  }
}

// src/daemon.ts
import http from "node:http";

// src/publish-runner.ts
import { execFileSync, spawn } from "node:child_process";
import fs2 from "node:fs";
import os2 from "node:os";
import path2 from "node:path";
import { pathToFileURL } from "node:url";
function normalizeDemoImports(demoCode, slug) {
  if (!demoCode.trim())
    return demoCode;
  const target = `./${slug}`;
  return demoCode.replace(/(from\s+)(["'])(?:@\/components\/ui\/component|@\/components\/component|\.{1,2}\/component)\2/g, `$1$2${target}$2`).replace(new RegExp(`(from\\s+)(["'])@\\/components\\/(?:ui\\/)?${slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\2`, "g"), `$1$2${target}$2`);
}
function buildMinimalPackageJson(slug, dependencies = {}) {
  const mergedDeps = {
    react: "^19.0.0",
    "react-dom": "^19.0.0",
    ...dependencies
  };
  return JSON.stringify({
    name: `cstudio-export-${slug}`,
    version: "0.1.0",
    private: true,
    dependencies: mergedDeps
  }, null, 2) + `
`;
}
function resolveTwentyFirstRunner() {
  const envBin = process.env["21ST_CLI_BIN"]?.trim();
  if (envBin && fs2.existsSync(envBin)) {
    return {
      command: process.execPath,
      prefixArgs: [envBin],
      source: "env"
    };
  }
  const candidatePaths = [];
  if (process.platform === "win32" && process.env.APPDATA) {
    candidatePaths.push(path2.join(process.env.APPDATA, "npm", "node_modules", "@21st-dev", "cli", "dist", "index.js"));
  }
  try {
    const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
    const globalRoot = execFileSync(npmCmd, ["root", "-g"], {
      encoding: "utf8",
      timeout: 5000,
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
    if (globalRoot) {
      candidatePaths.push(path2.join(globalRoot, "@21st-dev", "cli", "dist", "index.js"));
    }
  } catch {}
  const nodeBinDir = path2.dirname(process.execPath);
  candidatePaths.push(path2.resolve(nodeBinDir, "..", "lib", "node_modules", "@21st-dev", "cli", "dist", "index.js"));
  for (const candidate of candidatePaths) {
    if (fs2.existsSync(candidate)) {
      return {
        command: process.execPath,
        prefixArgs: [candidate],
        source: "global-js"
      };
    }
  }
  const npxJsCandidates = [
    path2.join(nodeBinDir, "node_modules", "npm", "bin", "npx-cli.js"),
    path2.resolve(nodeBinDir, "..", "lib", "node_modules", "npm", "bin", "npx-cli.js")
  ];
  for (const npxJs of npxJsCandidates) {
    if (fs2.existsSync(npxJs)) {
      return {
        command: process.execPath,
        prefixArgs: [npxJs, "-y", "@21st-dev/cli"],
        source: "npx-js"
      };
    }
  }
  return {
    command: process.platform === "win32" ? "npx.cmd" : "npx",
    prefixArgs: ["-y", "@21st-dev/cli"],
    source: "npx"
  };
}
function buildTwentyFirstPublishArgs(options) {
  const { payload, compFilePath, demoFilePath, apiKey } = options;
  const args = [
    "publish",
    compFilePath,
    "--description",
    payload.description,
    "--name",
    payload.name,
    "--slug",
    payload.slug,
    "--visibility",
    payload.visibility,
    "--registry",
    payload.registry || "ui",
    "--no-open",
    "--json"
  ];
  if (demoFilePath) {
    args.push("--demo", demoFilePath);
  }
  if (payload.tags.length > 0) {
    args.push("--tags", payload.tags.join(","));
  }
  if (payload.librarySlug) {
    args.push("--to", payload.librarySlug);
  }
  if (payload.componentRef) {
    args.push("--component", payload.componentRef);
  }
  if (payload.websiteUrl) {
    args.push("--website", payload.websiteUrl);
  }
  if (payload.mode === "auto") {
    args.push("--auto");
  } else {
    args.push("--prepare");
  }
  if (apiKey) {
    args.push("--api-key", apiKey);
  }
  return args;
}
function parseTwentyFirstOutput(stdout, stderr, exitCode) {
  const lines = stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let jsonDoc = null;
  for (let i = lines.length - 1;i >= 0; i--) {
    const line = lines[i];
    if (line.startsWith("{") && line.endsWith("}")) {
      try {
        jsonDoc = JSON.parse(line);
        break;
      } catch {}
    }
  }
  if (!jsonDoc) {
    const firstBrace = stdout.lastIndexOf(`
{`);
    const candidate = firstBrace >= 0 ? stdout.slice(firstBrace + 1).trim() : stdout.trim();
    if (candidate.startsWith("{") && candidate.endsWith("}")) {
      try {
        jsonDoc = JSON.parse(candidate);
      } catch {}
    }
  }
  const combinedText = `${stdout}
${stderr}`;
  const draftMatch = combinedText.match(/draft:([0-9a-f-]{36})/i);
  const urlMatch = combinedText.match(/https:\/\/21st\.dev\/[^\s"'<>]+/i);
  if (jsonDoc) {
    const stateRaw = jsonDoc.state;
    const url = typeof jsonDoc.url === "string" ? jsonDoc.url : urlMatch?.[0];
    const editorUrl = typeof jsonDoc.editor_url === "string" ? jsonDoc.editor_url : undefined;
    const reviewUrl = typeof jsonDoc.review_url === "string" ? jsonDoc.review_url : undefined;
    const draftId = typeof jsonDoc.draft_id === "string" ? jsonDoc.draft_id : draftMatch?.[1];
    const componentId = typeof jsonDoc.component_id === "number" ? jsonDoc.component_id : undefined;
    const installRef = typeof jsonDoc.install_ref === "string" ? jsonDoc.install_ref : undefined;
    const message = typeof jsonDoc.message === "string" ? jsonDoc.message : typeof jsonDoc.error === "string" ? jsonDoc.error : undefined;
    if (stateRaw === "published") {
      return {
        state: "published",
        url: url || editorUrl || reviewUrl,
        editorUrl,
        reviewUrl,
        draftId,
        componentId,
        installRef,
        message: message || "Published to 21st.dev",
        exitCode
      };
    }
    if (stateRaw === "draft") {
      return {
        state: "draft",
        url: reviewUrl || editorUrl || url,
        editorUrl,
        reviewUrl,
        draftId,
        message: message || "Draft created on 21st.dev",
        exitCode
      };
    }
    if (stateRaw === "failed" || exitCode !== 0) {
      return {
        state: "failed",
        url: editorUrl || reviewUrl,
        editorUrl,
        reviewUrl,
        draftId,
        message: formatFailureMessage(message || stderr || stdout, exitCode),
        exitCode
      };
    }
  }
  if (exitCode === 0) {
    return {
      state: draftMatch && !urlMatch ? "draft" : "published",
      url: urlMatch?.[0],
      draftId: draftMatch?.[1],
      message: "Completed 21st publish.",
      exitCode
    };
  }
  return {
    state: "failed",
    draftId: draftMatch?.[1],
    url: urlMatch?.[0],
    message: formatFailureMessage(stderr || stdout, exitCode),
    exitCode
  };
}
function formatFailureMessage(raw, exitCode) {
  const cleaned = raw.trim();
  if (exitCode === 3 || /unauthorized|not signed in|21st login|api key/i.test(cleaned)) {
    return "21st.dev authentication required. Run `21st login` on your laptop (or set TWENTYFIRST_TOKEN) and try again.";
  }
  const lastLines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(-4).join(" | ");
  return lastLines || `21st publish failed with exit code ${exitCode}.`;
}
async function runPublishJob(payload, options = {}) {
  const usingCustomOut = Boolean(options.outDir?.trim());
  const workDir = usingCustomOut ? path2.resolve(options.outDir.trim()) : fs2.mkdtempSync(path2.join(os2.tmpdir(), "cstudio-publish-"));
  if (usingCustomOut) {
    fs2.mkdirSync(workDir, { recursive: true });
  }
  let cleanedUp = false;
  try {
    options.onStage?.("writing", `Writing component files to ${workDir}`);
    const compFilePath = path2.join(workDir, `${payload.slug}.tsx`);
    fs2.writeFileSync(compFilePath, payload.componentCode, "utf8");
    let demoFilePath;
    if (payload.demoCode.trim().length > 0) {
      demoFilePath = path2.join(workDir, `${payload.slug}-demo.tsx`);
      const normalizedDemo = normalizeDemoImports(payload.demoCode, payload.slug);
      fs2.writeFileSync(demoFilePath, normalizedDemo, "utf8");
    }
    if (payload.cssCode && payload.cssCode.trim().length > 0) {
      fs2.writeFileSync(path2.join(workDir, `${payload.slug}.css`), payload.cssCode, "utf8");
    }
    fs2.writeFileSync(path2.join(workDir, "package.json"), buildMinimalPackageJson(payload.slug, payload.dependencies), "utf8");
    const runner = resolveTwentyFirstRunner();
    const publishArgs = buildTwentyFirstPublishArgs({
      payload,
      compFilePath,
      demoFilePath,
      apiKey: options.apiKey
    });
    options.onStage?.("publishing", `Running @21st-dev/cli (${runner.source}) for "${payload.name}"...`);
    let loaderDir = null;
    const isNodeBinary = path2.basename(runner.command).toLowerCase().replace(/\.exe$/, "") === "node";
    const nodeMajor = isNodeBinary ? Number(process.versions.node.split(".")[0] || "0") : 0;
    const spawnArgs = [...runner.prefixArgs, ...publishArgs];
    if (runner.source === "global-js" && isNodeBinary && nodeMajor >= 20) {
      const loader = createTwentyFirstLoaderFile();
      loaderDir = loader.dir;
      spawnArgs.unshift("--import", pathToFileURL(loader.registerPath).href);
    }
    let stdout = "";
    let stderr = "";
    let exitCode = 1;
    try {
      const procResult = await spawnAndStream(runner.command, spawnArgs, workDir, options.onLog);
      stdout = procResult.stdout;
      stderr = procResult.stderr;
      exitCode = procResult.exitCode;
    } finally {
      if (loaderDir) {
        try {
          fs2.rmSync(loaderDir, { recursive: true, force: true });
        } catch {}
      }
    }
    const result = parseTwentyFirstOutput(stdout, stderr, exitCode);
    if (result.state === "published" && payload.submitToCatalog && payload.visibility === "published") {
      options.onStage?.("submitting", `Submitting "${payload.slug}" to 21st.dev catalog for review...`);
      const submitArgs = ["submit", payload.slug];
      if (options.apiKey) {
        submitArgs.push("--api-key", options.apiKey);
      }
      try {
        const submitProc = await spawnAndStream(runner.command, [...runner.prefixArgs, ...submitArgs], workDir, options.onLog, 60000);
        if (submitProc.exitCode === 0) {
          result.catalogSubmitted = true;
          result.catalogMessage = submitProc.stdout.trim() || "Submitted to 21st.dev catalog for featuring.";
        } else {
          result.catalogSubmitted = false;
          result.catalogMessage = submitProc.stderr.trim() || submitProc.stdout.trim() || `Catalog submit exited with code ${submitProc.exitCode}`;
        }
      } catch (err) {
        result.catalogSubmitted = false;
        result.catalogMessage = err instanceof Error ? err.message : "Catalog submit failed";
      }
    }
    if (!usingCustomOut && !options.keepFiles) {
      try {
        fs2.rmSync(workDir, { recursive: true, force: true });
        cleanedUp = true;
      } catch {}
    }
    return { result, workDir, cleanedUp };
  } finally {
    if (!cleanedUp && !usingCustomOut && !options.keepFiles) {
      try {
        fs2.rmSync(workDir, { recursive: true, force: true });
      } catch {}
    }
  }
}
function createTwentyFirstLoaderFile() {
  const dir = fs2.mkdtempSync(path2.join(os2.tmpdir(), "cstudio-loader-"));
  const hooksSource = `
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export async function load(url, context, nextLoad) {
  const res = await nextLoad(url, context);
  if (
    url.includes("@21st-dev/cli/dist/index.js") ||
    url.includes("%4021st-dev/cli/dist/index.js")
  ) {
    const raw =
      typeof res.source === "string"
        ? res.source
        : Buffer.from(
            res.source ?? readFileSync(fileURLToPath(url))
          ).toString("utf8");
    if (
      raw.includes("const scanJsxElement = (start) => {") &&
      !raw.includes("__cstudioFailedJsx")
    ) {
      const patched = raw
        .replace(
          "const scanJsxElement = (start) => {",
          "const __cstudioFailedJsx = new Set(); const scanJsxElement = (start) => { if (__cstudioFailedJsx.has(start)) return null;"
        )
        .replace(
          "const fail2 = () => {",
          "const fail2 = () => { __cstudioFailedJsx.add(start);"
        );
      return { ...res, format: "module", source: patched, shortCircuit: true };
    }
  }
  return res;
}
`;
  const hooksUrl = "data:text/javascript;base64," + Buffer.from(hooksSource, "utf8").toString("base64");
  const registerPath = path2.join(dir, "register.mjs");
  fs2.writeFileSync(registerPath, `import * as mod from "node:module";
if (typeof mod.register === "function") { mod.register(${JSON.stringify(hooksUrl)}); }
`, "utf8");
  return { dir, registerPath };
}
function spawnAndStream(command, args, cwd, onLog, timeoutMs = 5 * 60000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      shell: false,
      env: { ...process.env },
      stdio: ["ignore", "pipe", "pipe"]
    });
    let settled = false;
    const timer = setTimeout(() => {
      if (settled)
        return;
      settled = true;
      try {
        child.kill("SIGTERM");
      } catch {}
      reject(new Error(`21st publish timed out after ${Math.round(timeoutMs / 1000)}s.`));
    }, timeoutMs);
    let stdout = "";
    let stderr = "";
    let stdoutBuf = "";
    let stderrBuf = "";
    const flushLines = (chunk, buf, stream) => {
      const combined = buf + chunk;
      const parts = combined.split(/\r?\n/);
      const remainder = parts.pop() ?? "";
      for (const line of parts) {
        if (line.trim()) {
          onLog?.(line, stream);
        }
      }
      return remainder;
    };
    child.stdout.on("data", (data) => {
      const text = data.toString("utf8");
      stdout += text;
      stdoutBuf = flushLines(text, stdoutBuf, "stdout");
    });
    child.stderr.on("data", (data) => {
      const text = data.toString("utf8");
      stderr += text;
      stderrBuf = flushLines(text, stderrBuf, "stderr");
    });
    child.on("error", (err) => {
      if (settled)
        return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      if (settled)
        return;
      settled = true;
      clearTimeout(timer);
      if (stdoutBuf.trim())
        onLog?.(stdoutBuf.trim(), "stdout");
      if (stderrBuf.trim())
        onLog?.(stderrBuf.trim(), "stderr");
      resolve({ stdout, stderr, exitCode: code ?? 1 });
    });
  });
}

// src/types.ts
var SLUG_RE = /^[a-z0-9-]+$/;
var LIBRARY_SLUG_RE = /^[a-z0-9-]+$/;
var VALID_REGISTRIES = new Set([
  "ui",
  "hooks",
  "blocks",
  "icons"
]);
function validatePublishPayload(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid publish payload: expected an object.");
  }
  const raw = input;
  const componentCode = typeof raw.componentCode === "string" ? raw.componentCode : "";
  if (!componentCode.trim()) {
    throw new Error("componentCode is required.");
  }
  const rawSlug = typeof raw.slug === "string" ? raw.slug.trim() : "";
  if (!rawSlug || !SLUG_RE.test(rawSlug)) {
    throw new Error("slug must be lowercase alphanumeric with hyphens only (e.g. my-button).");
  }
  const name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : rawSlug;
  const title = typeof raw.title === "string" && raw.title.trim() ? raw.title.trim() : name;
  const rawDescription = typeof raw.description === "string" ? raw.description.trim().replace(/\s+/g, " ") : "";
  const description = rawDescription.length >= 10 ? rawDescription : `Interactive ${name} component built in Component Studio.`;
  const rawTags = Array.isArray(raw.tags) ? raw.tags : typeof raw.tags === "string" ? raw.tags.split(",") : [];
  const tags = [];
  const seenTags = new Set;
  for (const tag of rawTags) {
    if (typeof tag !== "string")
      continue;
    const clean = tag.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    if (clean && !seenTags.has(clean)) {
      seenTags.add(clean);
      tags.push(clean);
      if (tags.length >= 12)
        break;
    }
  }
  const visibility = raw.visibility === "private" ? "private" : "published";
  const registry = typeof raw.registry === "string" && VALID_REGISTRIES.has(raw.registry) ? raw.registry : "ui";
  let librarySlug;
  if (typeof raw.librarySlug === "string" && raw.librarySlug.trim()) {
    const cleanLib = raw.librarySlug.trim();
    if (!LIBRARY_SLUG_RE.test(cleanLib)) {
      throw new Error("librarySlug must be lowercase alphanumeric with hyphens only.");
    }
    librarySlug = cleanLib;
  }
  const mode = raw.mode === "auto" ? "auto" : "draft";
  const submitToCatalog = raw.submitToCatalog === true;
  let componentRef;
  if (typeof raw.componentRef === "string" && raw.componentRef.trim()) {
    const compMatch = /^(?:component:)?([1-9]\d*)$/i.exec(raw.componentRef.trim());
    if (!compMatch) {
      throw new Error("componentRef must be a positive integer or component:<id>.");
    }
    componentRef = `component:${compMatch[1]}`;
  }
  let websiteUrl;
  if (typeof raw.websiteUrl === "string" && raw.websiteUrl.trim()) {
    try {
      const parsedUrl = new URL(raw.websiteUrl.trim());
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        throw new Error("invalid protocol");
      }
      websiteUrl = parsedUrl.toString();
    } catch {
      throw new Error("websiteUrl must be a valid http(s) URL.");
    }
  }
  const demoCode = typeof raw.demoCode === "string" ? raw.demoCode : "";
  const cssCode = typeof raw.cssCode === "string" ? raw.cssCode : "";
  const dependencies = {};
  if (raw.dependencies && typeof raw.dependencies === "object" && !Array.isArray(raw.dependencies)) {
    for (const [pkg, ver] of Object.entries(raw.dependencies)) {
      if (typeof pkg === "string" && typeof ver === "string" && /^[a-z0-9@._/-]+$/i.test(pkg) && ver.trim().length > 0) {
        dependencies[pkg] = ver.trim();
      }
    }
  }
  return {
    name,
    slug: rawSlug,
    title,
    description,
    tags,
    visibility,
    registry,
    librarySlug,
    mode,
    submitToCatalog,
    componentRef,
    websiteUrl,
    componentCode,
    demoCode,
    cssCode,
    dependencies
  };
}

// src/daemon.ts
var MAX_BODY_BYTES = 512 * 1024;
function setCorsAndPnaHeaders(req, res, originAllowed) {
  const origin = req.headers.origin;
  if (origin && (originAllowed || req.url === "/health")) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-CStudio-Pairing-Code");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  res.setHeader("Cache-Control", "no-store");
}
function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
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
function writeNdjson(res, event) {
  if (!res.writableEnded) {
    res.write(JSON.stringify(event) + `
`);
  }
}
function startDaemonServer(options = {}) {
  const port = options.port || DEFAULT_DAEMON_PORT;
  const config = loadConfig();
  if (options.newCode) {
    config.pairingCode = generatePairingCode();
  }
  if (options.allowOrigins && options.allowOrigins.length > 0) {
    const merged = new Set(config.allowedOrigins);
    for (const raw of options.allowOrigins) {
      const normalized = normalizeOrigin(raw);
      if (normalized)
        merged.add(normalized);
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
      res.end(JSON.stringify({
        ok: true,
        cli: "cstudio",
        cliVersion: CLI_VERSION,
        originAllowed: !origin || originAllowed,
        has21stCli: runner.source === "env" || runner.source === "global-js",
        runnerSource: runner.source,
        requiresPairing: true
      }));
      return;
    }
    if (req.method === "POST" && reqPath === "/publish") {
      if (!originAllowed) {
        res.writeHead(403, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          success: false,
          error: `Origin "${origin || "unknown"}" is not allowlisted. Restart with: cstudio listen --allow-origin ${origin || "<origin>"}`
        }));
        return;
      }
      const providedCode = String(req.headers["x-cstudio-pairing-code"] || "").trim();
      if (!verifyPairingCode(config.pairingCode, providedCode)) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          success: false,
          error: "Invalid pairing code. Copy the Pairing Code shown in your `cstudio listen` terminal."
        }));
        return;
      }
      if (isPublishing) {
        res.writeHead(409, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          success: false,
          error: "Another publish job is already running in this CLI agent."
        }));
        return;
      }
      let rawBody;
      try {
        rawBody = await readJsonBody(req, MAX_BODY_BYTES);
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          success: false,
          error: err instanceof Error ? err.message : "Invalid request body"
        }));
        return;
      }
      let payload;
      try {
        payload = validatePublishPayload(rawBody);
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
          success: false,
          error: err instanceof Error ? err.message : "Invalid payload"
        }));
        return;
      }
      isPublishing = true;
      res.writeHead(200, {
        "Content-Type": "application/x-ndjson; charset=utf-8"
      });
      console.log(`
[cstudio] Incoming publish job from ${origin}: "${payload.name}" (${payload.slug}, mode=${payload.mode})`);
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
          }
        });
        writeNdjson(res, { type: "result", result });
        if (result.url) {
          console.log(`[cstudio] Result (${result.state}): ${result.url}`);
        } else {
          console.log(`[cstudio] Result (${result.state}): ${result.message || "done"}`);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected publish error";
        console.error(`[cstudio] Error: ${message}`);
        writeNdjson(res, {
          type: "result",
          result: { state: "failed", message, exitCode: 1 }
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

// src/index.ts
function printHelp() {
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
function parseFlags(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0;i < argv.length; i++) {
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
async function handlePublishCommand(args) {
  const { positional, flags } = parseFlags(args);
  const target = positional[0];
  if (!target) {
    console.error("Usage: cstudio publish <token-or-url> [--url <origin>] [--out <dir>] [--draft]");
    process.exit(1);
  }
  const config = loadConfig();
  let jobUrl;
  if (/^https?:\/\//i.test(target)) {
    jobUrl = target;
  } else {
    const baseRaw = typeof flags.url === "string" ? flags.url : config.defaultStudioUrl || "http://localhost:3000";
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
    headers: { Accept: "application/json" }
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.success || !body.job) {
    console.error(`[cstudio] Failed to fetch publish job (HTTP ${res.status}): ${body.error || "Unknown error"}`);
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
  console.log(`[cstudio] Component: "${payload.name}" (${payload.slug}) | visibility=${payload.visibility} | mode=${payload.mode}`);
  if (payload.tags.length > 0) {
    console.log(`[cstudio] Tags: ${payload.tags.join(", ")}`);
  }
  const { result, workDir, cleanedUp } = await runPublishJob(payload, {
    outDir,
    apiKey,
    onStage: (_stage, message) => console.log(`[cstudio] ${message}`),
    onLog: (line, stream) => {
      if (stream === "stderr")
        console.error(`  ${line}`);
      else
        console.log(`  ${line}`);
    }
  });
  if (!cleanedUp && outDir) {
    console.log(`[cstudio] Files saved to: ${workDir}`);
  }
  if (result.state === "failed") {
    console.error(`
[cstudio] Publish failed: ${result.message}`);
    if (result.url)
      console.error(`[cstudio] Draft/Editor URL: ${result.url}`);
    process.exit(result.exitCode || 1);
  }
  console.log(`
[cstudio] ${result.state === "published" ? "Published!" : "Draft created!"}`);
  if (result.url)
    console.log(`  URL:         ${result.url}`);
  if (result.editorUrl && result.editorUrl !== result.url) {
    console.log(`  Editor URL:  ${result.editorUrl}`);
  }
  if (result.reviewUrl && result.reviewUrl !== result.url) {
    console.log(`  Review URL:  ${result.reviewUrl}`);
  }
  if (result.installRef)
    console.log(`  Install ref: ${result.installRef}`);
  if (result.catalogSubmitted === true) {
    console.log(`  Catalog:     ${result.catalogMessage || "Submitted for featuring"}`);
  } else if (result.catalogSubmitted === false && result.catalogMessage) {
    console.log(`  Catalog:     Not submitted (${result.catalogMessage})`);
  }
}
function handleListenCommand(args) {
  const { flags } = parseFlags(args);
  const portRaw = typeof flags.port === "string" ? Number(flags.port) : DEFAULT_DAEMON_PORT;
  const port = Number.isFinite(portRaw) && portRaw > 0 && portRaw <= 65535 ? portRaw : DEFAULT_DAEMON_PORT;
  const allowOrigins = typeof flags["allow-origin"] === "string" ? [flags["allow-origin"]] : [];
  const newCode = flags["new-code"] === true;
  const apiKey = typeof flags["api-key"] === "string" ? flags["api-key"] : undefined;
  const { server, pairingCode } = startDaemonServer({
    port,
    allowOrigins,
    newCode,
    apiKey
  });
  server.on("listening", () => {
    const runner = resolveTwentyFirstRunner();
    console.log(`
cstudio local agent v${CLI_VERSION} listening on http://127.0.0.1:${port}`);
    console.log(`  Pairing Code : ${pairingCode}`);
    console.log(`  21st CLI     : ${runner.source} (${runner.command})`);
    console.log(`  Config File  : ${getConfigPath()}`);
    console.log(`
Paste the Pairing Code into Component Studio -> Publish to 21st.dev tab once.`);
    console.log(`Waiting for publish requests... (Press Ctrl+C to stop)
`);
  });
  server.on("error", (err) => {
    console.error(`[cstudio] Failed to start daemon on port ${port}: ${err.message}`);
    process.exit(1);
  });
}
function handleDoctorCommand() {
  const runner = resolveTwentyFirstRunner();
  const config = loadConfig();
  console.log(`cstudio v${CLI_VERSION} Diagnostics`);
  console.log(`  Node.js     : ${process.version}`);
  console.log(`  Config Path : ${getConfigPath()}`);
  console.log(`  21st Runner : ${runner.source} -> ${runner.command} ${runner.prefixArgs.join(" ")}`);
  const whoami = spawnSync(runner.command, [...runner.prefixArgs, "whoami"], { encoding: "utf8", shell: false, timeout: 1e4 });
  if (whoami.status === 0 && whoami.stdout.trim()) {
    console.log(`  21st Auth   : Signed in (${whoami.stdout.trim()})`);
  } else {
    console.log("  21st Auth   : Not signed in (run `21st login` or set TWENTYFIRST_TOKEN)");
  }
  console.log(`  Pairing Code: ${config.pairingCode}`);
}
async function main() {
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
