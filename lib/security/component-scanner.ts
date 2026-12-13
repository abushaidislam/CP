export interface SecurityScanFinding {
  rule: string;
  severity: "error" | "warning";
  message: string;
}

export interface SecurityScanResult {
  passed: boolean;
  status: "passed" | "flagged" | "rejected";
  findings: SecurityScanFinding[];
}

const BLOCKED_PATTERNS: ReadonlyArray<{
  rule: string;
  pattern: RegExp;
  message: string;
}> = [
  {
    rule: "no-eval",
    pattern: /\beval\s*\(/,
    message: "Direct eval() calls are disallowed in published components.",
  },
  {
    rule: "no-new-function",
    pattern: /\bnew\s+Function\s*\(/,
    message: "Dynamic new Function() execution is disallowed.",
  },
  {
    rule: "no-document-cookie",
    pattern: /\bdocument\.cookie\b/,
    message: "Accessing document.cookie is disallowed.",
  },
  {
    rule: "no-parent-window",
    pattern: /\bwindow\.(parent|top)\b/,
    message: "Escaping iframe via window.parent or window.top is disallowed.",
  },
  {
    rule: "no-node-fs",
    pattern: /from\s+["'](?:node:)?(?:fs|child_process)["']|require\(\s*["'](?:node:)?(?:fs|child_process)["']\s*\)/,
    message: "Server filesystem and child_process imports are disallowed in UI components.",
  },
];

const FLAGGED_PATTERNS: ReadonlyArray<{
  rule: string;
  pattern: RegExp;
  message: string;
}> = [
  {
    rule: "warn-web-storage",
    pattern: /\b(?:localStorage|sessionStorage)\b/,
    message: "Browser storage access detected; ensure tenant-safe preview behavior.",
  },
  {
    rule: "warn-dangerously-set-html",
    pattern: /\bdangerouslySetInnerHTML\b/,
    message: "dangerouslySetInnerHTML usage flagged for manual review.",
  },
];

/**
 * Performs static security scanning on component source before publishing to a registry.
 */
export function scanComponentSourceSecurity(source: string): SecurityScanResult {
  const findings: SecurityScanFinding[] = [];

  for (const check of BLOCKED_PATTERNS) {
    if (check.pattern.test(source)) {
      findings.push({
        rule: check.rule,
        severity: "error",
        message: check.message,
      });
    }
  }

  for (const check of FLAGGED_PATTERNS) {
    if (check.pattern.test(source)) {
      findings.push({
        rule: check.rule,
        severity: "warning",
        message: check.message,
      });
    }
  }

  const hasError = findings.some((f) => f.severity === "error");
  const hasWarning = findings.some((f) => f.severity === "warning");

  return {
    passed: !hasError,
    status: hasError ? "rejected" : hasWarning ? "flagged" : "passed",
    findings,
  };
}

/**
 * Computes a lowercase hex SHA-256 digest using Web Crypto (Workers-safe).
 */
export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  const bytes = new Uint8Array(hashBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Generates a prefixed scoped API key (`cs_live_...`) and its SHA-256 hash.
 */
export async function generateScopedApiKey(): Promise<{
  plaintextKey: string;
  keyPrefix: string;
  keyHash: string;
}> {
  const randomBytes = new Uint8Array(24);
  crypto.getRandomValues(randomBytes);
  const secretPart = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const plaintextKey = `cs_live_${secretPart}`;
  const keyPrefix = plaintextKey.slice(0, 14);
  const keyHash = await sha256Hex(plaintextKey);
  return { plaintextKey, keyPrefix, keyHash };
}
