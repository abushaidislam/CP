const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_XML_TAG_RE = /<\/?[a-zA-Z][^>]{0,200}>/g;

const PROMPT_OVERRIDE_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/gi,
  /disregard\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/gi,
  /(?:system|developer|assistant)\s*(?:prompt|override|instructions?)\s*:/gi,
  /<\|(?:im_start|im_end|system|endoftext)\|>/gi,
  /\[(?:SYSTEM|INST|\/INST)\]/gi,
];

/**
 * Sanitizes untrusted component metadata (`title`, `description`, `usage`) before
 * returning it over MCP to AI coding agents, mitigating prompt injection.
 */
export function sanitizeUntrustedMcpText(
  raw: string | null | undefined,
  maxLength = 500
): string {
  if (!raw) return "";
  let cleaned = String(raw)
    .replace(CONTROL_CHAR_RE, " ")
    .replace(HTML_XML_TAG_RE, " ");

  for (const pattern of PROMPT_OVERRIDE_PATTERNS) {
    cleaned = cleaned.replace(pattern, "[filtered-instruction]");
  }

  cleaned = cleaned.replace(/\s+/g, " ").trim();
  if (cleaned.length > maxLength) {
    return `${cleaned.slice(0, maxLength - 3)}...`;
  }
  return cleaned;
}
