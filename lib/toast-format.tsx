import React from "react";

/**
 * Borderless inline monospace pill for slugs, file paths, CLI commands, and identifiers.
 */
export function ToastCode({ children }: { children: React.ReactNode }) {
  return (
    <code className="font-mono text-[12px] font-normal leading-[1.35] tracking-normal [word-spacing:0] text-popover-foreground bg-muted rounded-[4px] px-1.5 py-[1.5px] inline-block align-baseline">
      {children}
    </code>
  );
}

/**
 * Dashed-underline accent for counts, statuses, metadata, and secondary action cues.
 */
export function ToastDashed({
  children,
  mono = false,
}: {
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <span
      className={
        mono
          ? "font-mono text-[11.5px] font-normal tracking-[0.04em] text-popover-foreground underline decoration-dashed decoration-muted-foreground/60 decoration-1 underline-offset-4"
          : "font-medium text-popover-foreground underline decoration-dashed decoration-muted-foreground/60 decoration-1 underline-offset-4"
      }
    >
      {children}
    </span>
  );
}

/**
 * Inline version badge (e.g. v1.2.0 or v1.1.0 -> v1.2.0) for MCP & version updates.
 */
export function ToastVersion({
  version,
  previousVersion,
}: {
  version: string;
  previousVersion?: string;
}) {
  const normalized = version.startsWith("v") ? version : `v${version}`;
  const prevNormalized = previousVersion
    ? previousVersion.startsWith("v")
      ? previousVersion
      : `v${previousVersion}`
    : null;

  return (
    <span className="font-mono text-[11.5px] font-normal leading-[1.35] tracking-normal [word-spacing:0] text-popover-foreground bg-muted rounded-[4px] px-1.5 py-[1.5px] inline-flex items-center gap-1 align-baseline">
      {prevNormalized ? (
        <>
          <span className="text-muted-foreground">{prevNormalized}</span>
          <span className="text-muted-foreground" aria-hidden="true">
            →
          </span>
        </>
      ) : null}
      <span>{normalized}</span>
    </span>
  );
}

export interface McpToastEventLike {
  slug: string;
  action: "create" | "update" | "patch" | "restore" | "delete";
  version?: string;
  message: string;
}

const ACTION_VERBS: Record<McpToastEventLike["action"], string> = {
  create: "Created",
  update: "Synced",
  patch: "Patched",
  restore: "Restored",
  delete: "Removed",
};

/**
 * Formats an MCP live-sync event into editorial changelog-style toast content.
 */
export function formatMcpSyncToast(event: McpToastEventLike): {
  title: React.ReactNode;
  description?: React.ReactNode;
} {
  const verb = ACTION_VERBS[event.action] ?? "Synced";
  const versionNode = event.version ? (
    <>
      {" "}
      <ToastVersion version={event.version} />
    </>
  ) : null;

  const title = (
    <>
      {verb} <ToastCode>{event.slug}</ToastCode>
      {versionNode} via <ToastDashed mono>MCP</ToastDashed>
    </>
  );

  const description = event.message ? (
    <span>{event.message}</span>
  ) : undefined;

  return { title, description };
}

export function formatMcpConflictToast(event: McpToastEventLike): {
  title: React.ReactNode;
  description: React.ReactNode;
} {
  return {
    title: (
      <>
        External <ToastDashed mono>MCP</ToastDashed> update available for{" "}
        <ToastCode>{event.slug}</ToastCode>
        {event.version ? (
          <>
            {" "}
            <ToastVersion version={event.version} />
          </>
        ) : null}
      </>
    ),
    description: (
      <>
        {event.message} Unsaved local edits were preserved.
      </>
    ),
  };
}

export function formatMcpReloadSuccess(event: McpToastEventLike): React.ReactNode {
  return (
    <>
      Loaded <ToastDashed mono>MCP</ToastDashed> update for{" "}
      <ToastCode>{event.slug}</ToastCode>
      {event.version ? (
        <>
          {" "}
          <ToastVersion version={event.version} />
        </>
      ) : null}
    </>
  );
}

export function formatMcpReloadError(slug: string): React.ReactNode {
  return (
    <>
      Failed to reload <ToastCode>{slug}</ToastCode> from server.
    </>
  );
}
