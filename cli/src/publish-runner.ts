import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { CliPublishJobPayload, CliPublishResult } from "./types.js";

export interface TwentyFirstRunner {
  command: string;
  prefixArgs: string[];
  source: "env" | "global-js" | "npx-js" | "npx";
}

/**
 * Rewrites Component Studio demo imports (`@/components/ui/component`, `./component`)
 * so `21st publish <slug>.tsx --demo <slug>-demo.tsx` resolves the sibling component file cleanly.
 */
export function normalizeDemoImports(demoCode: string, slug: string): string {
  if (!demoCode.trim()) return demoCode;
  const target = `./${slug}`;
  return demoCode
    .replace(
      /(from\s+)(["'])(?:@\/components\/ui\/component|@\/components\/component|\.{1,2}\/component)\2/g,
      `$1$2${target}$2`
    )
    .replace(
      new RegExp(
        `(from\\s+)(["'])@\\/components\\/(?:ui\\/)?${slug.replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        )}\\2`,
        "g"
      ),
      `$1$2${target}$2`
    );
}

/**
 * Builds a minimal package.json so `@21st-dev/cli` resolves npm dependency semver ranges cleanly.
 */
export function buildMinimalPackageJson(
  slug: string,
  dependencies: Record<string, string> = {}
): string {
  const mergedDeps: Record<string, string> = {
    react: "^19.0.0",
    "react-dom": "^19.0.0",
    ...dependencies,
  };
  return (
    JSON.stringify(
      {
        name: `cstudio-export-${slug}`,
        version: "0.1.0",
        private: true,
        dependencies: mergedDeps,
      },
      null,
      2
    ) + "\n"
  );
}

/**
 * Locates `@21st-dev/cli`'s JS entrypoint so we can invoke it directly with `node` (`shell: false`).
 * Falls back to `npx` when `@21st-dev/cli` is not globally installed.
 */
export function resolveTwentyFirstRunner(): TwentyFirstRunner {
  const envBin = process.env["21ST_CLI_BIN"]?.trim();
  if (envBin && fs.existsSync(envBin)) {
    return {
      command: process.execPath,
      prefixArgs: [envBin],
      source: "env",
    };
  }

  const candidatePaths: string[] = [];

  if (process.platform === "win32" && process.env.APPDATA) {
    candidatePaths.push(
      path.join(
        process.env.APPDATA,
        "npm",
        "node_modules",
        "@21st-dev",
        "cli",
        "dist",
        "index.js"
      )
    );
  }

  try {
    const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
    const globalRoot = execFileSync(npmCmd, ["root", "-g"], {
      encoding: "utf8",
      timeout: 5000,
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (globalRoot) {
      candidatePaths.push(
        path.join(globalRoot, "@21st-dev", "cli", "dist", "index.js")
      );
    }
  } catch {
    // Ignore npm root probe failures
  }

  const nodeBinDir = path.dirname(process.execPath);
  candidatePaths.push(
    path.resolve(nodeBinDir, "..", "lib", "node_modules", "@21st-dev", "cli", "dist", "index.js")
  );

  for (const candidate of candidatePaths) {
    if (fs.existsSync(candidate)) {
      return {
        command: process.execPath,
        prefixArgs: [candidate],
        source: "global-js",
      };
    }
  }

  // Fallback to npx-cli.js next to node executable to avoid cmd.exe shell quoting bugs
  const npxJsCandidates = [
    path.join(nodeBinDir, "node_modules", "npm", "bin", "npx-cli.js"),
    path.resolve(nodeBinDir, "..", "lib", "node_modules", "npm", "bin", "npx-cli.js"),
  ];
  for (const npxJs of npxJsCandidates) {
    if (fs.existsSync(npxJs)) {
      return {
        command: process.execPath,
        prefixArgs: [npxJs, "-y", "@21st-dev/cli"],
        source: "npx-js",
      };
    }
  }

  return {
    command: process.platform === "win32" ? "npx.cmd" : "npx",
    prefixArgs: ["-y", "@21st-dev/cli"],
    source: "npx",
  };
}

export function buildTwentyFirstPublishArgs(options: {
  payload: CliPublishJobPayload;
  compFilePath: string;
  demoFilePath?: string;
  apiKey?: string;
}): string[] {
  const { payload, compFilePath, demoFilePath, apiKey } = options;

  const args: string[] = [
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
    "--json",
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

/**
 * Extracts structured result & draft/live URLs from `21st publish --json` output.
 */
export function parseTwentyFirstOutput(
  stdout: string,
  stderr: string,
  exitCode: number
): CliPublishResult {
  const lines = stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let jsonDoc: Record<string, unknown> | null = null;
  // Walk backwards to locate the final JSON object emitted by `--json`
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (line.startsWith("{") && line.endsWith("}")) {
      try {
        jsonDoc = JSON.parse(line) as Record<string, unknown>;
        break;
      } catch {
        // Not valid single-line JSON; continue scanning
      }
    }
  }

  if (!jsonDoc) {
    const firstBrace = stdout.lastIndexOf("\n{");
    const candidate =
      firstBrace >= 0 ? stdout.slice(firstBrace + 1).trim() : stdout.trim();
    if (candidate.startsWith("{") && candidate.endsWith("}")) {
      try {
        jsonDoc = JSON.parse(candidate) as Record<string, unknown>;
      } catch {
        // Ignore
      }
    }
  }

  const combinedText = `${stdout}\n${stderr}`;
  const draftMatch = combinedText.match(/draft:([0-9a-f-]{36})/i);
  const urlMatch = combinedText.match(/https:\/\/21st\.dev\/[^\s"'<>]+/i);

  if (jsonDoc) {
    const stateRaw = jsonDoc.state;
    const url = typeof jsonDoc.url === "string" ? jsonDoc.url : urlMatch?.[0];
    const editorUrl =
      typeof jsonDoc.editor_url === "string" ? jsonDoc.editor_url : undefined;
    const reviewUrl =
      typeof jsonDoc.review_url === "string" ? jsonDoc.review_url : undefined;
    const draftId =
      typeof jsonDoc.draft_id === "string"
        ? jsonDoc.draft_id
        : draftMatch?.[1];
    const componentId =
      typeof jsonDoc.component_id === "number"
        ? jsonDoc.component_id
        : undefined;
    const installRef =
      typeof jsonDoc.install_ref === "string" ? jsonDoc.install_ref : undefined;
    const message =
      typeof jsonDoc.message === "string"
        ? jsonDoc.message
        : typeof jsonDoc.error === "string"
        ? jsonDoc.error
        : undefined;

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
        exitCode,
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
        exitCode,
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
        exitCode,
      };
    }
  }

  if (exitCode === 0) {
    return {
      state: draftMatch && !urlMatch ? "draft" : "published",
      url: urlMatch?.[0],
      draftId: draftMatch?.[1],
      message: "Completed 21st publish.",
      exitCode,
    };
  }

  return {
    state: "failed",
    draftId: draftMatch?.[1],
    url: urlMatch?.[0],
    message: formatFailureMessage(stderr || stdout, exitCode),
    exitCode,
  };
}

function formatFailureMessage(raw: string, exitCode: number): string {
  const cleaned = raw.trim();
  if (exitCode === 3 || /unauthorized|not signed in|21st login|api key/i.test(cleaned)) {
    return "21st.dev authentication required. Run `21st login` on your laptop (or set TWENTYFIRST_TOKEN) and try again.";
  }
  const lastLines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(-4)
    .join(" | ");
  return lastLines || `21st publish failed with exit code ${exitCode}.`;
}

export interface RunPublishOptions {
  outDir?: string;
  keepFiles?: boolean;
  apiKey?: string;
  onLog?: (line: string, stream: "stdout" | "stderr") => void;
  onStage?: (stage: string, message: string) => void;
}

export async function runPublishJob(
  payload: CliPublishJobPayload,
  options: RunPublishOptions = {}
): Promise<{ result: CliPublishResult; workDir: string; cleanedUp: boolean }> {
  const usingCustomOut = Boolean(options.outDir?.trim());
  const workDir = usingCustomOut
    ? path.resolve(options.outDir!.trim())
    : fs.mkdtempSync(path.join(os.tmpdir(), "cstudio-publish-"));

  if (usingCustomOut) {
    fs.mkdirSync(workDir, { recursive: true });
  }

  let cleanedUp = false;
  try {
    options.onStage?.("writing", `Writing component files to ${workDir}`);

    const compFilePath = path.join(workDir, `${payload.slug}.tsx`);
    fs.writeFileSync(compFilePath, payload.componentCode, "utf8");

    let demoFilePath: string | undefined;
    if (payload.demoCode.trim().length > 0) {
      demoFilePath = path.join(workDir, `${payload.slug}-demo.tsx`);
      const normalizedDemo = normalizeDemoImports(payload.demoCode, payload.slug);
      fs.writeFileSync(demoFilePath, normalizedDemo, "utf8");
    }

    if (payload.cssCode && payload.cssCode.trim().length > 0) {
      fs.writeFileSync(
        path.join(workDir, `${payload.slug}.css`),
        payload.cssCode,
        "utf8"
      );
    }

    fs.writeFileSync(
      path.join(workDir, "package.json"),
      buildMinimalPackageJson(payload.slug, payload.dependencies),
      "utf8"
    );

    const runner = resolveTwentyFirstRunner();
    const publishArgs = buildTwentyFirstPublishArgs({
      payload,
      compFilePath,
      demoFilePath,
      apiKey: options.apiKey,
    });

    options.onStage?.(
      "publishing",
      `Running @21st-dev/cli (${runner.source}) for "${payload.name}"...`
    );

    let loaderDir: string | null = null;
    const isNodeBinary = path
      .basename(runner.command)
      .toLowerCase()
      .replace(/\.exe$/, "") === "node";
    const nodeMajor = isNodeBinary
      ? Number(process.versions.node.split(".")[0] || "0")
      : 0;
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
      const procResult = await spawnAndStream(
        runner.command,
        spawnArgs,
        workDir,
        options.onLog
      );
      stdout = procResult.stdout;
      stderr = procResult.stderr;
      exitCode = procResult.exitCode;
    } finally {
      if (loaderDir) {
        try {
          fs.rmSync(loaderDir, { recursive: true, force: true });
        } catch {
          // Ignore temp loader cleanup failure
        }
      }
    }

    const result = parseTwentyFirstOutput(stdout, stderr, exitCode);

    if (
      result.state === "published" &&
      payload.submitToCatalog &&
      payload.visibility === "published"
    ) {
      options.onStage?.(
        "submitting",
        `Submitting "${payload.slug}" to 21st.dev catalog for review...`
      );
      const submitArgs = ["submit", payload.slug];
      if (options.apiKey) {
        submitArgs.push("--api-key", options.apiKey);
      }
      try {
        const submitProc = await spawnAndStream(
          runner.command,
          [...runner.prefixArgs, ...submitArgs],
          workDir,
          options.onLog,
          60_000
        );
        if (submitProc.exitCode === 0) {
          result.catalogSubmitted = true;
          result.catalogMessage =
            submitProc.stdout.trim() || "Submitted to 21st.dev catalog for featuring.";
        } else {
          result.catalogSubmitted = false;
          result.catalogMessage =
            submitProc.stderr.trim() ||
            submitProc.stdout.trim() ||
            `Catalog submit exited with code ${submitProc.exitCode}`;
        }
      } catch (err) {
        result.catalogSubmitted = false;
        result.catalogMessage =
          err instanceof Error ? err.message : "Catalog submit failed";
      }
    }

    if (!usingCustomOut && !options.keepFiles) {
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
        cleanedUp = true;
      } catch {
        // Ignore cleanup errors on locked temp files
      }
    }
    return { result, workDir, cleanedUp };
  } finally {
    if (!cleanedUp && !usingCustomOut && !options.keepFiles) {
      try {
        fs.rmSync(workDir, { recursive: true, force: true });
      } catch {
        // Ignore cleanup errors on locked temp files
      }
    }
  }
}

/**
 * Creates a temporary Node ESM loader hook that adds Packrat memoization to
 * `@21st-dev/cli`'s `scanJsxElement` lexer to prevent exponential O(2^N) hangs
 * on TypeScript files with generics and nested JSX.
 */
function createTwentyFirstLoaderFile(): { dir: string; registerPath: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cstudio-loader-"));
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
  const hooksUrl =
    "data:text/javascript;base64," +
    Buffer.from(hooksSource, "utf8").toString("base64");
  const registerPath = path.join(dir, "register.mjs");
  fs.writeFileSync(
    registerPath,
    `import * as mod from "node:module";\nif (typeof mod.register === "function") { mod.register(${JSON.stringify(hooksUrl)}); }\n`,
    "utf8"
  );
  return { dir, registerPath };
}

function spawnAndStream(
  command: string,
  args: string[],
  cwd: string,
  onLog?: (line: string, stream: "stdout" | "stderr") => void,
  timeoutMs = 5 * 60_000
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      shell: false,
      env: { ...process.env },
      stdio: ["ignore", "pipe", "pipe"],
    });

    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        child.kill("SIGTERM");
      } catch {
        // Ignore kill failures
      }
      reject(
        new Error(
          `21st publish timed out after ${Math.round(timeoutMs / 1000)}s.`
        )
      );
    }, timeoutMs);

    let stdout = "";
    let stderr = "";
    let stdoutBuf = "";
    let stderrBuf = "";

    const flushLines = (
      chunk: string,
      buf: string,
      stream: "stdout" | "stderr"
    ): string => {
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

    child.stdout.on("data", (data: Buffer) => {
      const text = data.toString("utf8");
      stdout += text;
      stdoutBuf = flushLines(text, stdoutBuf, "stdout");
    });

    child.stderr.on("data", (data: Buffer) => {
      const text = data.toString("utf8");
      stderr += text;
      stderrBuf = flushLines(text, stderrBuf, "stderr");
    });

    child.on("error", (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });

    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (stdoutBuf.trim()) onLog?.(stdoutBuf.trim(), "stdout");
      if (stderrBuf.trim()) onLog?.(stderrBuf.trim(), "stderr");
      resolve({ stdout, stderr, exitCode: code ?? 1 });
    });
  });
}
