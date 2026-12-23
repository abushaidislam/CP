"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Check,
  Copy,
  Globe,
  Sparkles,
  Terminal,
  RefreshCw,
  Server,
} from "lucide-react";

interface McpConnectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function McpConnectDialog({ open, onOpenChange }: McpConnectDialogProps) {
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);
  const [testStatus, setTestStatus] = React.useState<"idle" | "testing" | "success" | "error">("idle");
  const [testResult, setTestResult] = React.useState<string | null>(null);
  const [origin, setOrigin] = React.useState("");
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const mcpUrl = origin ? `${origin}/api/mcp` : "/api/mcp";
  const geminiFuncUrl = origin
    ? `${origin}/api/mcp?format=gemini`
    : "/api/mcp?format=gemini";

  const copyToClipboard = async (text: string, key: string) => {
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        toast.error("Clipboard is unavailable in this browser.");
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error("Failed to copy to clipboard.");
    }
  };

  const handleTestConnection = async () => {
    setTestStatus("testing");
    setTestResult(null);
    try {
      const res = await fetch("/api/mcp");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      const data = await res.json();
      setTestStatus("success");
      setTestResult(
        `Connected to "${data.server?.name}" v${data.server?.version}. Available tools: ${data.tools?.map((t: { name: string }) => t.name).join(", ")}`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setTestStatus("error");
      setTestResult(`Connection test failed: ${msg}`);
    }
  };

  const antigravityConfig = JSON.stringify(
    {
      mcpServers: {
        "component-studio": {
          command: "bun",
          args: ["run", "scripts/mcp-server.ts"],
        },
      },
    },
    null,
    2
  );

  const claudeDesktopConfig = JSON.stringify(
    {
      mcpServers: {
        "component-studio": {
          command: "bun",
          args: ["run", "<path-to-repo>/scripts/mcp-server.ts"],
        },
      },
    },
    null,
    2
  );

  const cursorConfig = JSON.stringify(
    {
      mcpServers: {
        "component-studio": {
          type: "stdio",
          command: "bun",
          args: ["run", "scripts/mcp-server.ts"],
        },
      },
    },
    null,
    2
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col font-sans">
        <DialogHeader className="gap-1.5 border-b border-border pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle className="font-sans text-base font-semibold text-foreground text-balance">
              Model Context Protocol (MCP) Connector
            </DialogTitle>
            <Badge variant="success" className="font-sans text-[11px] rounded-sm">
              Stdio &amp; HTTP Active
            </Badge>
          </div>
          <DialogDescription className="font-sans text-xs text-muted-foreground text-pretty">
            Connect Google Gemini, Antigravity, Claude, or Cursor to generate and manage components directly in this app.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="gemini" className="w-full flex flex-col gap-4">
          <TabsList className="grid grid-cols-4 w-full h-9 rounded-md bg-muted/40 p-1 border border-border">
            <TabsTrigger value="gemini" className="font-sans text-xs rounded-sm data-[state=active]:bg-background">
              Gemini Web
            </TabsTrigger>
            <TabsTrigger value="antigravity" className="font-sans text-xs rounded-sm data-[state=active]:bg-background">
              Antigravity
            </TabsTrigger>
            <TabsTrigger value="claude" className="font-sans text-xs rounded-sm data-[state=active]:bg-background">
              Claude
            </TabsTrigger>
            <TabsTrigger value="cursor" className="font-sans text-xs rounded-sm data-[state=active]:bg-background">
              Cursor
            </TabsTrigger>
          </TabsList>

          {/* 1. Google Gemini Tab */}
          <TabsContent value="gemini" className="flex flex-col gap-3 font-sans">
            <div className="flex flex-col gap-1.5">
              <span className="font-sans text-xs font-medium text-foreground flex items-center gap-1.5">
                <Globe
                  className="size-3.5 text-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Gemini Custom App &amp; Web Connector Endpoint
              </span>
              <p className="font-sans text-xs text-muted-foreground">
                Use this HTTP/SSE URL to connect your Gemini App, custom agent, or webhook. Supports both standard MCP and Gemini Function Calling.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-md bg-muted/40 border border-border p-2">
              <span className="font-mono text-xs text-foreground flex-1 truncate select-all">
                {mcpUrl}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(mcpUrl, "gemini-url")}
                className="font-sans text-xs rounded-md h-7 px-2.5 gap-1.5 shrink-0"
              >
                {copiedKey === "gemini-url" ? (
                  <>
                    <Check
                      className="size-3.5 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy
                      className="size-3.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Copy URL
                  </>
                )}
              </Button>
            </div>

            <div className="flex flex-col gap-1.5 rounded-md bg-muted/20 border border-border/80 p-3">
              <span className="font-mono text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                Gemini Native Functions Endpoint
              </span>
              <p className="font-sans text-xs text-muted-foreground">
                If your Gemini client requests declarations formatted specifically for <code className="font-mono bg-muted/50 px-1 rounded">@google/genai</code> function calling, use:
              </p>
              <div className="flex items-center justify-between gap-2 mt-1">
                <code className="font-mono text-xs text-foreground truncate select-all">
                  {geminiFuncUrl}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(geminiFuncUrl, "gemini-func-url")}
                  aria-label={
                    copiedKey === "gemini-func-url"
                      ? "Copied Gemini native functions endpoint"
                      : "Copy Gemini native functions endpoint"
                  }
                  className="font-sans text-xs h-6 px-2 gap-1 text-muted-foreground hover:text-foreground shrink-0"
                >
                  {copiedKey === "gemini-func-url" ? (
                    <Check
                      className="size-3 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy
                      className="size-3"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  )}
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* 2. Google Antigravity Tab */}
          <TabsContent value="antigravity" className="flex flex-col gap-3 font-sans">
            <div className="flex flex-col gap-1.5">
              <span className="font-sans text-xs font-medium text-foreground flex items-center gap-1.5">
                <Sparkles
                  className="size-3.5 text-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Google Antigravity MCP Configuration
              </span>
              <p className="font-sans text-xs text-muted-foreground">
                Paste this into your Antigravity MCP configuration to allow this agent or any subagent to push components directly into Component Studio.
              </p>
            </div>

            <div className="relative rounded-md bg-muted/30 border border-border p-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(antigravityConfig, "antigravity-cfg")}
                className="absolute top-2 right-2 font-sans text-xs rounded-md h-7 px-2 gap-1.5"
              >
                {copiedKey === "antigravity-cfg" ? (
                  <>
                    <Check
                      className="size-3.5 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy
                      className="size-3.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Copy JSON
                  </>
                )}
              </Button>
              <pre className="font-mono text-xs text-foreground overflow-x-auto pr-16 select-all">
                {antigravityConfig}
              </pre>
            </div>
          </TabsContent>

          {/* 3. Claude Desktop Tab */}
          <TabsContent value="claude" className="flex flex-col gap-3 font-sans">
            <div className="flex flex-col gap-1.5">
              <span className="font-sans text-xs font-medium text-foreground flex items-center gap-1.5">
                <Terminal
                  className="size-3.5 text-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Claude Desktop Configuration
              </span>
              <p className="font-sans text-xs text-muted-foreground">
                Add this to <code className="font-mono bg-muted/50 px-1 rounded">%APPDATA%\Claude\claude_desktop_config.json</code> and replace <code className="font-mono bg-muted/50 px-1 rounded">&lt;path-to-repo&gt;</code> with your local repository path:
              </p>
            </div>

            <div className="relative rounded-md bg-muted/30 border border-border p-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(claudeDesktopConfig, "claude-cfg")}
                className="absolute top-2 right-2 font-sans text-xs rounded-md h-7 px-2 gap-1.5"
              >
                {copiedKey === "claude-cfg" ? (
                  <>
                    <Check
                      className="size-3.5 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy
                      className="size-3.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Copy JSON
                  </>
                )}
              </Button>
              <pre className="font-mono text-xs text-foreground overflow-x-auto pr-16 select-all">
                {claudeDesktopConfig}
              </pre>
            </div>
          </TabsContent>

          {/* 4. Cursor / Windsurf Tab */}
          <TabsContent value="cursor" className="flex flex-col gap-3 font-sans">
            <div className="flex flex-col gap-1.5">
              <span className="font-sans text-xs font-medium text-foreground flex items-center gap-1.5">
                <Server
                  className="size-3.5 text-muted-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Cursor MCP Configuration
              </span>
              <p className="font-sans text-xs text-muted-foreground">
                Add this to <code className="font-mono bg-muted/50 px-1 rounded">.cursor/mcp.json</code> or Settings &gt; Features &gt; MCP:
              </p>
            </div>

            <div className="relative rounded-md bg-muted/30 border border-border p-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(cursorConfig, "cursor-cfg")}
                className="absolute top-2 right-2 font-sans text-xs rounded-md h-7 px-2 gap-1.5"
              >
                {copiedKey === "cursor-cfg" ? (
                  <>
                    <Check
                      className="size-3.5 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy
                      className="size-3.5"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    Copy JSON
                  </>
                )}
              </Button>
              <pre className="font-mono text-xs text-foreground overflow-x-auto pr-16 select-all">
                {cursorConfig}
              </pre>
            </div>
          </TabsContent>
        </Tabs>

        {/* Live Diagnostics & Health Check */}
        <div className="flex flex-col gap-2 border-t border-border pt-4 mt-2 font-sans">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-sans text-xs font-semibold text-foreground">
                MCP Health &amp; Discovery Test
              </span>
              {testStatus === "success" && (
                <Badge variant="success" className="font-sans text-[11px] rounded-sm">
                  Healthy
                </Badge>
              )}
              {testStatus === "error" && (
                <Badge variant="destructive" className="font-sans text-[11px] rounded-sm">
                  Failed
                </Badge>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={testStatus === "testing"}
              onClick={handleTestConnection}
              className="font-sans text-xs rounded-md h-7 gap-1.5"
            >
              <RefreshCw
                className={testStatus === "testing" ? "size-3 animate-spin" : "size-3"}
                strokeWidth={1.5}
                aria-hidden="true"
              />
              {testStatus === "testing" ? "Testing..." : "Test Endpoint"}
            </Button>
          </div>

          {testResult && (
            <div
              className={`font-mono text-[11px] p-2.5 border rounded-md ${
                testStatus === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                  : "bg-destructive/10 border-destructive/30 text-destructive"
              }`}
            >
              {testResult}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
