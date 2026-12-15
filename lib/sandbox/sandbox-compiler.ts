import { transform } from "sucrase";
import { extractCodeImports } from "@/lib/sandbox/package-utils";
import { SANDBOX_CSP_META } from "@/lib/sandbox/sandbox-security";
import { buildVideoStudioRuntimeScript } from "@/lib/sandbox/video-choreography-runtime";

export type PreviewFitMode = "normal" | "scale" | "crop";

export interface CompileSandboxOptions {
  videoStudio?: boolean;
  initialDemoProps?: Record<string, unknown>;
  fitMode?: PreviewFitMode;
}

export interface CompileResult {
  html: string;
  error: string | null;
  detectedDependencies?: string[];
}

/**
 * Normalizes package URL from esm.sh with React 19 compatibility
 */
function buildPackageUrl(pkg: string): string {
  const clean = pkg.trim();
  if (clean === "lucide-react") return "https://esm.sh/lucide-react@0.475.0?deps=react@19";
  if (clean === "framer-motion" || clean === "motion" || clean === "motion/react")
    return "https://esm.sh/framer-motion@11.11.17?deps=react@19";
  if (clean === "canvas-confetti") return "https://esm.sh/canvas-confetti@1.9.4";
  if (clean === "clsx") return "https://esm.sh/clsx@2.1.1";
  if (clean === "tailwind-merge") return "https://esm.sh/tailwind-merge@3.0.1";
  if (clean === "class-variance-authority") return "https://esm.sh/class-variance-authority@0.7.1";
  if (clean.startsWith("@radix-ui/")) return `https://esm.sh/${clean}?deps=react@19,react-dom@19`;

  return `https://esm.sh/${clean}?deps=react@19`;
}

/**
 * Transpiles user TSX code to browser-compatible ES modules using Sucrase
 */
export function transpileTsx(code: string): { js: string; error: string | null } {
  try {
    const res = transform(code, {
      transforms: ["typescript", "jsx"],
      jsxRuntime: "automatic",
      production: true,
    });
    return { js: res.code, error: null };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { js: "", error: message };
  }
}

/**
 * Compiles files into a complete, standalone, sandboxed HTML document with theme support
 */
export function compileSandboxHtml(
  componentCode: string,
  demoCode: string,
  cssCode: string,
  dependencies: string[],
  canvasBg: string = "dark",
  previewTheme: "dark" | "light" = "dark",
  options?: CompileSandboxOptions
): CompileResult {
  const isDark = previewTheme === "dark";
  const isVideoStudio = Boolean(options?.videoStudio);
  const initialDemoPropsJson = JSON.stringify(options?.initialDemoProps || {}).replace(/<\/script>/gi, "<\\/script>");
  const initialFitMode: PreviewFitMode = options?.fitMode || "normal";

  // Transpile component.tsx
  const compTranspiled = transpileTsx(componentCode);
  if (compTranspiled.error) {
    const errHtml = generateErrorHtml(
      "Syntax Error in component.tsx",
      compTranspiled.error,
      canvasBg,
      previewTheme
    );
    return { html: errHtml, error: compTranspiled.error };
  }

  // Transpile demo.tsx
  const demoTranspiled = transpileTsx(demoCode);
  if (demoTranspiled.error) {
    // If demo has an error, we don't crash - we can still render component.tsx!
    console.warn("Error in demo.tsx, will render component.tsx directly:", demoTranspiled.error);
  }

  // Clean CSS imports from JavaScript so browser doesn't try to fetch them as JS modules
  const cleanedComponentJs = compTranspiled.js
    .replace(/import\s+['"][^'"]+\.css['"];?/g, "/* css imported */")
    .replace(/(from\s+['"])(?:(?:\.\.|\.)\/|@\/)+(?:(?:lib|src\/lib)\/)?utils(?:\.ts|\.js|\.tsx|\.jsx)?(['"])/g, "$1@utils$2")
    .replace(/(import\s*\(\s*['"])(?:(?:\.\.|\.)\/|@\/)+(?:(?:lib|src\/lib)\/)?utils(?:\.ts|\.js|\.tsx|\.jsx)?(['"]\s*\))/g, "$1@utils$2");

  // Ensure 100% 21st.dev compatibility: resolve "../components/ui/component", "@/components/ui/component", "./component"
  const cleanedDemoJs = (demoTranspiled.js || "")
    .replace(/import\s+['"][^'"]+.css['"];?/g, "/* css imported */")
    .replace(/(from\s+['"])(?:(?:\.\.|\.)\/|@\/)+(?:(?:components|src\/components)\/)?(?:ui\/)?component(?:\.tsx|\.jsx|\.js)?(['"])/g, "$1@component$2")
    .replace(/(import\s*\(\s*['"])(?:(?:\.\.|\.)\/|@\/)+(?:(?:components|src\/components)\/)?(?:ui\/)?component(?:\.tsx|\.jsx|\.js)?(['"]\s*\))/g, "$1@component$2")
    .replace(/(from\s+['"])(?:(?:\.\.|\.)\/|@\/)+(?:(?:lib|src\/lib)\/)?utils(?:\.ts|\.js|\.tsx|\.jsx)?(['"])/g, "$1@utils$2")
    .replace(/(import\s*\(\s*['"])(?:(?:\.\.|\.)\/|@\/)+(?:(?:lib|src\/lib)\/)?utils(?:\.ts|\.js|\.tsx|\.jsx)?(['"]\s*\))/g, "$1@utils$2");

  // Synthesize default/named exports in component.tsx so both `import Component from ...` and `import { Component } from ...` succeed
  let exportAugmentedComponentJs = cleanedComponentJs;
  if (!/export\s+default\b/.test(cleanedComponentJs)) {
    const namedMatch = cleanedComponentJs.match(/export\s+(?:function|const|class)\s+([A-Za-z0-9_$]+)/);
    if (namedMatch && namedMatch[1]) {
      exportAugmentedComponentJs += `\nexport default ${namedMatch[1]};\nexport { ${namedMatch[1]} as Component };`;
    }
  } else {
    const defMatch = cleanedComponentJs.match(/export\s+default\s+function\s+([A-Za-z0-9_$]+)/);
    if (defMatch && defMatch[1] && defMatch[1] !== "Component") {
      exportAugmentedComponentJs += `\nexport { ${defMatch[1]} as Component };`;
    }
  }

  // Auto-detect any imported dependencies in both files
  const detectedDeps = Array.from(
    new Set([
      ...dependencies,
      ...extractCodeImports(componentCode),
      ...extractCodeImports(demoCode),
    ])
  );

  // In-memory alias for @/lib/utils cn()
  const cnModuleDataUri =
    "data:text/javascript;charset=utf-8," +
    encodeURIComponent(
      'import { clsx } from "clsx";\n' +
      'import { twMerge } from "tailwind-merge";\n' +
      'export function cn(...inputs) { return twMerge(clsx(inputs)); }\n' +
      'export default cn;'
    );

  // In-memory alias for component.tsx
  const componentDataUri =
    "data:text/javascript;charset=utf-8," +
    encodeURIComponent(exportAugmentedComponentJs);

  const demoDataUri =
    "data:text/javascript;charset=utf-8," +
    encodeURIComponent(cleanedDemoJs);

  // Build comprehensive ESM import map
  const importsMap: Record<string, string> = {
    react: "https://esm.sh/react@19",
    "react/": "https://esm.sh/react@19/",
    "react/jsx-runtime": "https://esm.sh/react@19/jsx-runtime",
    "react/jsx-dev-runtime": "https://esm.sh/react@19/jsx-dev-runtime",
    "react-dom": "https://esm.sh/react-dom@19",
    "react-dom/": "https://esm.sh/react-dom@19/",
    "react-dom/client": "https://esm.sh/react-dom@19/client",
    clsx: "https://esm.sh/clsx@2.1.1",
    "tailwind-merge": "https://esm.sh/tailwind-merge@3.0.1",
    "lucide-react": "https://esm.sh/lucide-react@0.475.0?deps=react@19",
    "framer-motion": "https://esm.sh/framer-motion@11.11.17?deps=react@19",
    motion: "https://esm.sh/framer-motion@11.11.17?deps=react@19",
    "motion/react": "https://esm.sh/framer-motion@11.11.17?deps=react@19",
    "canvas-confetti": "https://esm.sh/canvas-confetti@1.9.4",
    "@/lib/utils": cnModuleDataUri,
    "@/utils": cnModuleDataUri,
    "@utils": cnModuleDataUri,
    "./utils": cnModuleDataUri,
    "../utils": cnModuleDataUri,
    "@component": componentDataUri,
    "@demo": demoDataUri,
    "../components/ui/component": componentDataUri,
    "../components/ui/component.tsx": componentDataUri,
    "../../components/ui/component": componentDataUri,
    "@/components/ui/component": componentDataUri,
    "@/components/ui/component.tsx": componentDataUri,
    "@/components/component": componentDataUri,
    "./component": componentDataUri,
    "./component.tsx": componentDataUri,
    "../component": componentDataUri,
  };

  for (const dep of detectedDeps) {
    if (!importsMap[dep]) {
      importsMap[dep] = buildPackageUrl(dep);
    }
  }

  // Safe JSON serialization of the code strings (protects against backticks, ${}, quotes, and </script>)
  const safeCompJs = JSON.stringify(cleanedComponentJs).replace(/<\/script>/gi, "<\\/script>");
  const safeDemoJs = JSON.stringify(cleanedDemoJs).replace(/<\/script>/gi, "<\\/script>");
  const safeDemoDataUri = JSON.stringify(demoDataUri).replace(/<\/script>/gi, "<\\/script>");
  const safeCssCode = (cssCode || "").replace(/<\/style/gi, "<\\/style");

  // Base background attribute inside preview according to canvasBg and previewTheme
  const safeCanvasBg = canvasBg || "dark";

  const html = `<!DOCTYPE html>
<html lang="en" class="h-full ${isDark ? "dark" : ""}" data-fit-mode="${initialFitMode}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${SANDBOX_CSP_META}" />
  <title>21st.dev Component Preview</title>
  <script>
    (function() {
      try {
        if (!HTMLCanvasElement.prototype.__studioPatchedGetContext) {
          var origGetContext = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(type, attributes) {
            if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") {
              attributes = Object.assign({}, attributes || {}, { preserveDrawingBuffer: true });
            }
            return origGetContext.call(this, type, attributes);
          };
          Object.defineProperty(HTMLCanvasElement.prototype, "__studioPatchedGetContext", {
            value: true,
            configurable: true
          });
        }
      } catch (e) {}
      try {
        window.localStorage.getItem("__test__");
      } catch (e) {
        var mem = {};
        var fakeStorage = {
          getItem: function(k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
          setItem: function(k, v) { mem[k] = String(v); },
          removeItem: function(k) { delete mem[k]; },
          clear: function() { mem = {}; },
          key: function(i) { return Object.keys(mem)[i] || null; },
          get length() { return Object.keys(mem).length; }
        };
        try { Object.defineProperty(window, "localStorage", { value: fakeStorage }); } catch (err) {}
        try { Object.defineProperty(window, "sessionStorage", { value: fakeStorage }); } catch (err) {}
      }
    })();
  </script>
  
  <!-- Tailwind CSS CDN with Dynamic MutationObserver scanning -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          colors: {
            border: 'var(--border)',
            input: 'var(--input)',
            ring: 'var(--ring)',
            background: 'var(--background)',
            foreground: 'var(--foreground)',
            primary: {
              DEFAULT: 'var(--primary)',
              foreground: 'var(--primary-foreground)',
            },
            secondary: {
              DEFAULT: 'var(--secondary)',
              foreground: 'var(--secondary-foreground)',
            },
            destructive: {
              DEFAULT: 'var(--destructive)',
              foreground: 'var(--destructive-foreground)',
            },
            muted: {
              DEFAULT: 'var(--muted)',
              foreground: 'var(--muted-foreground)',
            },
            accent: {
              DEFAULT: 'var(--accent)',
              foreground: 'var(--accent-foreground)',
            },
            popover: {
              DEFAULT: 'var(--popover)',
              foreground: 'var(--popover-foreground)',
            },
            card: {
              DEFAULT: 'var(--card)',
              foreground: 'var(--card-foreground)',
            },
            zinc: {
              950: '#09090b',
              900: '#18181b',
              800: '#27272a',
              700: '#3f3f46',
            }
          }
        }
      }
    };
  </script>
  
  <!-- Custom Component CSS & Theme Variables -->
  <style>
    :root {
      --background: #ffffff;
      --foreground: #09090b;
      --card: #ffffff;
      --card-foreground: #09090b;
      --popover: #ffffff;
      --popover-foreground: #09090b;
      --primary: #18181b;
      --primary-foreground: #fafafa;
      --secondary: #f4f4f5;
      --secondary-foreground: #18181b;
      --muted: #f4f4f5;
      --muted-foreground: #71717a;
      --accent: #f4f4f5;
      --accent-foreground: #18181b;
      --destructive: #ef4444;
      --destructive-foreground: #fafafa;
      --border: #e4e4e7;
      --input: #e4e4e7;
      --ring: #18181b;
      --radius: 0.5rem;
    }

    .dark {
      --background: #09090b;
      --foreground: #fafafa;
      --card: #09090b;
      --card-foreground: #fafafa;
      --popover: #09090b;
      --popover-foreground: #fafafa;
      --primary: #fafafa;
      --primary-foreground: #18181b;
      --secondary: #27272a;
      --secondary-foreground: #fafafa;
      --muted: #27272a;
      --muted-foreground: #a1a1aa;
      --accent: #27272a;
      --accent-foreground: #fafafa;
      --destructive: #7f1d1d;
      --destructive-foreground: #fafafa;
      --border: #27272a;
      --input: #27272a;
      --ring: #d4d4d8;
    }

    *, ::before, ::after { box-sizing: border-box; }
    html, body {
      min-height: 100%;
      margin: 0;
      padding: 0;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    #root {
      min-height: 100%;
      width: 100%;
      display: flex;
      flex-direction: column;
    }
    html[data-fit-mode="scale"] #root {
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    html[data-fit-mode="crop"] #root {
      align-items: flex-start;
      justify-content: flex-start;
      overflow: hidden;
      mask-image: linear-gradient(to bottom, black 82%, transparent 100%);
      -webkit-mask-image: linear-gradient(to bottom, black 82%, transparent 100%);
    }
    html[data-fit-mode="scale"] [data-fit-hide],
    html[data-fit-mode="crop"] [data-fit-hide] {
      display: none !important;
    }
    ${isVideoStudio ? "html, body { overflow-x: hidden; }" : ""}

    /* Clean scrollbars */
    ::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    ::-webkit-scrollbar-track {
      background: transparent;
    }
    ::-webkit-scrollbar-thumb {
      background: rgba(140, 140, 140, 0.25);
      border-radius: 9999px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: rgba(140, 140, 140, 0.45);
    }
    
    /* Adaptive Canvas Backgrounds */
    body {
      transition: background-color 0.2s ease, color 0.2s ease;
    }
    
    /* Default / Neutral Dark */
    body[data-canvas-bg="dark"],
    body:not([data-canvas-bg]) {
      background-color: #ffffff;
      color: #09090b;
    }
    .dark body[data-canvas-bg="dark"],
    .dark body:not([data-canvas-bg]) {
      background-color: #09090b;
      color: #fafafa;
    }

    /* Dot Grid */
    body[data-canvas-bg="grid"],
    .canvas-grid-light {
      background-color: #fafafa;
      background-image: radial-gradient(circle, rgba(0, 0, 0, 0.12) 1px, transparent 1px);
      background-size: 20px 20px;
      color: #09090b;
    }
    .dark body[data-canvas-bg="grid"],
    .canvas-grid-dark {
      background-color: #09090b;
      background-image: radial-gradient(circle, rgba(255, 255, 255, 0.13) 1px, transparent 1px);
      background-size: 20px 20px;
      color: #fafafa;
    }

    /* Ambient Mesh */
    body[data-canvas-bg="mesh"],
    .canvas-mesh-light {
      background-color: #fafafa;
      background-image: 
        radial-gradient(at 0% 0%, rgba(99, 102, 241, 0.12) 0px, transparent 50%),
        radial-gradient(at 100% 0%, rgba(168, 85, 247, 0.12) 0px, transparent 50%),
        radial-gradient(at 50% 100%, rgba(236, 72, 153, 0.08) 0px, transparent 50%);
      color: #09090b;
    }
    .dark body[data-canvas-bg="mesh"],
    .canvas-mesh {
      background-color: #09090b;
      background-image: 
        radial-gradient(at 0% 0%, rgba(99, 102, 241, 0.2) 0px, transparent 50%),
        radial-gradient(at 100% 0%, rgba(168, 85, 247, 0.2) 0px, transparent 50%),
        radial-gradient(at 50% 100%, rgba(236, 72, 153, 0.12) 0px, transparent 50%);
      color: #fafafa;
    }

    /* Solid Light */
    body[data-canvas-bg="light"] {
      background-color: #f4f4f5;
      color: #09090b;
    }
    .dark body[data-canvas-bg="light"] {
      background-color: #18181b;
      color: #fafafa;
    }

    /* Pure Black */
    body[data-canvas-bg="black"] {
      background-color: #f4f4f5;
      color: #09090b;
    }
    .dark body[data-canvas-bg="black"] {
      background-color: #000000;
      color: #ffffff;
    }

    ${safeCssCode}
  </style>

  <!-- Import Map -->
  <script type="importmap">
    ${JSON.stringify({ imports: importsMap }, null, 2)}
  </script>
</head>
<body data-canvas-bg="${safeCanvasBg}" class="select-none antialiased min-h-full">
  <div id="root" class="min-h-full w-full flex flex-col"></div>

  <!-- Early Global Error & Lifecycle Handler -->
  <script>
    function notifyParent(data) {
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(data, "*");
        }
      } catch (e) {}
    }

    function escapeHtmlText(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    notifyParent({
      type: "SANDBOX_STAGE",
      stage: "hydrating-deps",
      packages: ${JSON.stringify(detectedDeps)}
    });

    function renderErrorOverlay(title, msg) {
      console.error("[Runtime Error]:", msg);
      const rootEl = document.getElementById("root");
      if (rootEl) {
        rootEl.innerHTML = \`
          <div style="padding: 20px; max-width: 550px; font-family: ui-monospace, monospace; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 12px; color: #fca5a5; font-size: 12px; line-height: 1.6; margin: 20px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);">
            <div style="font-weight: 700; color: #f87171; margin-bottom: 8px; font-size: 13px; display: flex; align-items: center; gap: 6px;">
              <span>⚠️</span>
              <span>\${escapeHtmlText(title)}</span>
            </div>
            <div style="white-space: pre-wrap; word-break: break-word;">\${escapeHtmlText(msg)}</div>
          </div>
        \`;
      }
      notifyParent({ type: "RUNTIME_ERROR", message: msg });
    }

    window.addEventListener("error", function(e) {
      const errMsg = e.error ? (e.error.stack || e.error.message) : e.message;
      renderErrorOverlay("Runtime JavaScript Error", errMsg);
    });

    window.addEventListener("unhandledrejection", function(e) {
      const reason = e.reason ? (e.reason.stack || e.reason.message || String(e.reason)) : "Unknown rejection";
      renderErrorOverlay("Unhandled Promise Rejection", String(reason));
    });
  </script>

  <!-- Runtime Execution Script -->
  <script type="module">
    import React from "react";
    import ReactDOM from "react-dom/client";

    function notifyParent(data) {
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage(data, "*");
        }
      } catch (e) {}
    }

    function serializeArg(arg) {
      if (arg === null) return "null";
      if (arg === undefined) return "undefined";
      if (arg instanceof Error) return arg.stack || arg.message;
      if (typeof arg === "function") return arg.toString();
      if (typeof arg === "object") {
        const seen = new WeakSet();
        try {
          return JSON.stringify(arg, (key, value) => {
            if (typeof value === "object" && value !== null) {
              if (seen.has(value)) return "[Circular]";
              seen.add(value);
            }
            if (typeof value === "function") return "[Function]";
            return value;
          }, 2);
        } catch (e) {
          return Object.prototype.toString.call(arg);
        }
      }
      return String(arg);
    }

    function sendConsoleLog(level, args) {
      try {
        const message = args.map(serializeArg).join(" ");
        notifyParent({
          type: "SANDBOX_CONSOLE",
          level: level,
          message: message,
        });
      } catch (e) {}
    }

    const _origLog = console.log;
    const _origWarn = console.warn;
    const _origError = console.error;
    const _origInfo = console.info;

    console.log = function(...args) {
      _origLog.apply(console, args);
      sendConsoleLog("log", args);
    };
    console.warn = function(...args) {
      _origWarn.apply(console, args);
      sendConsoleLog("warn", args);
    };
    console.error = function(...args) {
      _origError.apply(console, args);
      sendConsoleLog("error", args);
    };
    console.info = function(...args) {
      _origInfo.apply(console, args);
      sendConsoleLog("info", args);
    };

    function escapeModuleHtmlText(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function renderErrorOverlay(title, msg) {
      _origError("[Runtime Error]:", msg);
      const rootEl = document.getElementById("root");
      if (rootEl) {
        rootEl.innerHTML = \`
          <div style="padding: 20px; max-width: 550px; font-family: ui-monospace, monospace; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 12px; color: #fca5a5; font-size: 12px; line-height: 1.6; margin: 20px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);">
            <div style="font-weight: 700; color: #f87171; margin-bottom: 8px; font-size: 13px; display: flex; align-items: center; gap: 6px;">
              <span>⚠️</span>
              <span>\${escapeModuleHtmlText(title)}</span>
            </div>
            <div style="white-space: pre-wrap; word-break: break-word;">\${escapeModuleHtmlText(msg)}</div>
          </div>
        \`;
      }
      notifyParent({ type: "RUNTIME_ERROR", message: msg });
    }

    window.addEventListener("error", (e) => {
      const errMsg = e.error ? (e.error.stack || e.error.message) : e.message;
      sendConsoleLog("error", [errMsg]);
    });

    window.addEventListener("unhandledrejection", (e) => {
      const reason = e.reason ? (e.reason.stack || e.reason.message || String(e.reason)) : "Unknown rejection";
      sendConsoleLog("error", [String(reason)]);
    });

    // Error boundary for React tree
    class ErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
      }
      static getDerivedStateFromError(error) {
        return { hasError: true, error };
      }
      componentDidCatch(error, errorInfo) {
        console.error("ErrorBoundary caught:", error, errorInfo);
        notifyParent({ type: "RUNTIME_ERROR", message: error.message });
      }
      render() {
        if (this.state.hasError) {
          if (this.props.fallback) {
            return this.props.fallback(this.state.error);
          }
          return React.createElement(
            "div",
            { style: { padding: 20, color: "#f87171", fontFamily: "monospace", fontSize: 12 } },
            "Component Render Error: " + (this.state.error ? this.state.error.message : "Unknown error")
          );
        }
        return this.props.children;
      }
    }

    async function bootstrap() {
      try {
        notifyParent({
          type: "SANDBOX_STAGE",
          stage: "mounting",
          packages: ${JSON.stringify(detectedDeps)}
        });

        const createdBlobUrls = [];
        window.addEventListener("beforeunload", () => {
          for (const url of createdBlobUrls) {
            try { URL.revokeObjectURL(url); } catch (e) {}
          }
        });

        // 1. Import component.tsx module (try import map bare specifier first, then relative, fallback to blob)
        let componentModule;
        try {
          componentModule = await import("@component");
        } catch (compErr1) {
          try {
            componentModule = await import("./component");
          } catch (compErr2) {
            try {
              const componentCode = ${safeCompJs};
              const componentBlob = new Blob([componentCode], { type: "text/javascript" });
              const componentUrl = URL.createObjectURL(componentBlob);
              createdBlobUrls.push(componentUrl);
              componentModule = await import(componentUrl);
            } catch (blobErr) {
              renderErrorOverlay("Failed to import component.tsx", blobErr.message);
              return;
            }
          }
        }

        // Find primary component from component.tsx
        const ComponentFromCode =
          componentModule.default ||
          componentModule.Component ||
          Object.values(componentModule).find((v) => typeof v === "function") ||
          null;

        // 2. Prepare and import demo.tsx module directly via import map bare specifier or data URI
        const rawDemoCode = ${safeDemoJs};
        let DemoComponent = null;

        if (rawDemoCode && rawDemoCode.trim().length > 0) {
          try {
            let demoModule;
            try {
              demoModule = await import("@demo");
            } catch (demoErr1) {
              try {
                demoModule = await import(${safeDemoDataUri});
              } catch (demoErr2) {
                const demoBlob = new Blob([rawDemoCode], { type: "text/javascript" });
                const demoUrl = URL.createObjectURL(demoBlob);
                createdBlobUrls.push(demoUrl);
                demoModule = await import(demoUrl);
              }
            }
            DemoComponent =
              demoModule.default ||
              demoModule.Demo ||
              Object.values(demoModule).find((v) => typeof v === "function") ||
              null;
          } catch (demoErr) {
            console.warn("demo.tsx failed to load, falling back to component.tsx:", demoErr);
          }
        }

        // 3. Determine what component to render
        const rootEl = document.getElementById("root");
        if (!rootEl) return;
        const root = ReactDOM.createRoot(rootEl);

        const initialDemoProps = ${initialDemoPropsJson};
        let activeDemoProps = initialDemoProps && typeof initialDemoProps === "object" ? { ...initialDemoProps } : {};
        const demoPropsListeners = new Set();

        window.__STUDIO_SET_DEMO_PROPS__ = (nextProps) => {
          activeDemoProps = nextProps && typeof nextProps === "object" ? { ...nextProps } : {};
          demoPropsListeners.forEach((fn) => fn(activeDemoProps));
        };

        window.__STUDIO_RESET_DEMO_PROPS__ = () => {
          activeDemoProps = {};
          demoPropsListeners.forEach((fn) => fn(activeDemoProps));
        };

        function App() {
          const [demoProps, setDemoProps] = React.useState(activeDemoProps);

          React.useEffect(() => {
            const listener = (next) => setDemoProps(next);
            demoPropsListeners.add(listener);

            let raf1 = 0;
            let raf2 = 0;
            raf1 = requestAnimationFrame(() => {
              raf2 = requestAnimationFrame(() => {
                window.__STUDIO_COMPONENT_MOUNTED__ = true;
                window.dispatchEvent(new CustomEvent("__STUDIO_COMPONENT_MOUNTED__"));
                notifyParent({ type: "RENDER_SUCCESS" });
              });
            });

            return () => {
              cancelAnimationFrame(raf1);
              cancelAnimationFrame(raf2);
              demoPropsListeners.delete(listener);
            };
          }, []);

          const renderFallbackComponent = (err) => {
            if (!ComponentFromCode) {
              return React.createElement(
                "div",
                { style: { padding: 24, textAlign: "center", color: "#a1a1aa", fontSize: 13, fontFamily: "monospace" } },
                "No export found in component.tsx. Export default or named function component."
              );
            }
            return React.createElement(
              ErrorBoundary,
              null,
              React.createElement(
                "div",
                { className: "min-h-full w-full flex flex-col items-center justify-center p-6" },
                React.createElement(ComponentFromCode, demoProps)
              )
            );
          };

          if (!DemoComponent) {
            return renderFallbackComponent();
          }

          return React.createElement(
            ErrorBoundary,
            { fallback: renderFallbackComponent },
            React.createElement(DemoComponent, demoProps)
          );
        }

        root.render(React.createElement(App));
      } catch (err) {
        renderErrorOverlay("Bootstrap Error", err.message);
      }
    }

    bootstrap();

    // Stitch Simulated Interaction, Theme, and Interactive Command REPL Handler
    let simulationTimer = null;
    window.addEventListener("message", (event) => {
      if (event.source !== window.parent) return;
      if (event.data && event.data.type === "TRIGGER_SIMULATED_HOVER") {
        runSimulatedHover(event.data.durationMs || 4000);
      }
      if (event.data && event.data.type === "SET_DEMO_PROPS") {
        if (typeof window.__STUDIO_SET_DEMO_PROPS__ === "function") {
          window.__STUDIO_SET_DEMO_PROPS__(event.data.props || {});
        }
      }
      if (event.data && event.data.type === "RESET_DEMO_PROPS") {
        if (typeof window.__STUDIO_RESET_DEMO_PROPS__ === "function") {
          window.__STUDIO_RESET_DEMO_PROPS__();
        }
      }
      if (event.data && event.data.type === "SET_FIT_MODE") {
        const mode = event.data.fitMode || "normal";
        document.documentElement.setAttribute("data-fit-mode", mode);
      }
      if (event.data && event.data.type === "SET_PREVIEW_THEME") {
        const theme = event.data.theme;
        const html = document.documentElement;
        if (theme === "dark") {
          html.classList.add("dark");
        } else {
          html.classList.remove("dark");
        }
      }
      if (event.data && event.data.type === "SET_CANVAS_BG") {
        const bg = event.data.canvasBg || "dark";
        document.body.setAttribute("data-canvas-bg", bg);
      }
      if (event.data && event.data.type === "EVAL_COMMAND") {
        const { code, id } = event.data;
        try {
          // Evaluate in global context
          const evalResult = (0, eval)(code);
          notifyParent({
            type: "COMMAND_RESULT",
            id: id,
            success: true,
            result: serializeArg(evalResult),
          });
        } catch (err) {
          notifyParent({
            type: "COMMAND_RESULT",
            id: id,
            success: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
      if (event.data && event.data.type === "CAPTURE_PREVIEW") {
        captureLivePreview(event.data.componentId);
      }
      if (event.data && event.data.type === "CAPTURE_IMAGES_RESOLVED") {
        const reqId = event.data.requestId;
        const resolver = pendingImageResolveMap.get(reqId);
        if (resolver) {
          pendingImageResolveMap.delete(reqId);
          resolver(event.data.resolved || {});
        }
      }
    });

    const pendingImageResolveMap = new Map();
    const captureExternalImageCache = new Map();

    function getCaptureScale(width) {
      const targetScale = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
      const maxOutW = 3200;
      return width > 0 ? Math.min(targetScale, maxOutW / width) : 1;
    }

    function createColorNormalizer() {
      let cCanvas = null;
      let cCtx = null;
      const cache = new Map();
      const modernColorRe = /\\b(?:oklch|oklab|lch|lab|color-mix|light-dark|color)\\s*\\(/i;

      function normalizeColor(raw) {
        if (!raw || typeof raw !== "string") return raw;
        const trimmed = raw.trim();
        if (
          !trimmed ||
          trimmed === "none" ||
          trimmed === "transparent" ||
          trimmed === "currentColor" ||
          trimmed === "inherit" ||
          trimmed === "initial" ||
          trimmed.startsWith("url(")
        ) {
          return trimmed;
        }
        if (!modernColorRe.test(trimmed)) {
          return trimmed;
        }
        // Unresolved CSS variables/functions cannot be evaluated on an unattached 1x1 canvas
        if (/\\b(?:var|env)\\s*\\(/i.test(trimmed)) {
          return trimmed;
        }
        const cached = cache.get(trimmed);
        if (cached !== undefined) return cached;
        try {
          if (!cCanvas) {
            cCanvas = document.createElement("canvas");
            cCanvas.width = 1;
            cCanvas.height = 1;
            cCtx = cCanvas.getContext("2d", { willReadFrequently: true });
          }
          if (!cCtx) return trimmed;
          cCtx.clearRect(0, 0, 1, 1);
          cCtx.fillStyle = "#010203";
          cCtx.fillStyle = trimmed;
          if (cCtx.fillStyle === "#010203") {
            return trimmed;
          }
          cCtx.fillRect(0, 0, 1, 1);
          const d = cCtx.getImageData(0, 0, 1, 1).data;
          const a = Math.round((d[3] / 255) * 1000) / 1000;
          const resolved =
            a >= 1
              ? "rgb(" + d[0] + ", " + d[1] + ", " + d[2] + ")"
              : "rgba(" + d[0] + ", " + d[1] + ", " + d[2] + ", " + a + ")";
          cache.set(trimmed, resolved);
          return resolved;
        } catch (e) {
          return trimmed;
        }
      }

      function normalizeValue(val) {
        if (!val || typeof val !== "string" || !modernColorRe.test(val)) return val;
        // Replace nested modern color expressions (supports balanced parens for color-mix/oklch)
        let out = "";
        let i = 0;
        const len = val.length;
        const fnStartRe = /(?:oklch|oklab|lch|lab|color-mix|light-dark|color)\\s*\\(/gi;
        while (i < len) {
          fnStartRe.lastIndex = i;
          const m = fnStartRe.exec(val);
          if (!m) {
            out += val.slice(i);
            break;
          }
          out += val.slice(i, m.index);
          let depth = 0;
          let j = m.index + m[0].length - 1;
          for (; j < len; j++) {
            const ch = val[j];
            if (ch === "(") depth++;
            else if (ch === ")") {
              depth--;
              if (depth === 0) break;
            }
          }
          if (depth === 0 && j < len) {
            const expr = val.slice(m.index, j + 1);
            out += normalizeColor(expr);
            i = j + 1;
          } else {
            out += val.slice(m.index);
            break;
          }
        }
        return out;
      }

      return { normalizeColor, normalizeValue };
    }

    function extractExternalCssUrls(bgVal, outSet) {
      if (!bgVal || bgVal === "none" || bgVal.indexOf("url(") === -1) return;
      const re = /url\\(\\s*['"]?([^'")]+)['"]?\\s*\\)/gi;
      let m;
      while ((m = re.exec(bgVal)) !== null) {
        const raw = (m[1] || "").trim();
        if (raw && !raw.startsWith("data:") && !raw.startsWith("#")) {
          outSet.add(raw);
        }
      }
    }

    function replaceCssUrlsWithData(val, urlMap) {
      if (!val || val === "none" || val.indexOf("url(") === -1) return val;
      return val.replace(/url\\(\\s*['"]?([^'")]+)['"]?\\s*\\)/gi, function (full, inner) {
        const raw = (inner || "").trim();
        if (!raw || raw.startsWith("data:") || raw.startsWith("#")) return full;
        const resolved = urlMap && urlMap.get(raw);
        if (resolved && resolved.startsWith("data:image/")) {
          return 'url("' + resolved + '")';
        }
        return "none";
      });
    }

    function rasterizeImgElementToDataUrl(imgEl) {
      if (!imgEl || !imgEl.complete || !(imgEl.naturalWidth > 0)) return null;
      try {
        const c = document.createElement("canvas");
        const ctx = c.getContext("2d");
        if (!ctx) return null;
        const natW = imgEl.naturalWidth;
        const natH = imgEl.naturalHeight;
        const imgScale = Math.min(1, 800 / Math.max(natW, natH));
        const iw = Math.max(16, Math.round(natW * imgScale));
        const ih = Math.max(16, Math.round(natH * imgScale));
        c.width = iw;
        c.height = ih;
        ctx.clearRect(0, 0, iw, ih);
        ctx.drawImage(imgEl, 0, 0, iw, ih);
        const out = c.toDataURL("image/png");
        return out && out.startsWith("data:image/") ? out : null;
      } catch (e) {
        return null;
      }
    }

    function loadCorsImageInSandbox(url) {
      return new Promise((resolve) => {
        if (!url || (!url.startsWith("http://") && !url.startsWith("https://") && !url.startsWith("//"))) {
          resolve(null);
          return;
        }
        const img = new Image();
        img.crossOrigin = "anonymous";
        const timer = setTimeout(() => {
          img.onload = null;
          img.onerror = null;
          resolve(null);
        }, 900);
        img.onload = () => {
          clearTimeout(timer);
          resolve(rasterizeImgElementToDataUrl(img));
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        img.src = url;
      });
    }

    function requestParentProxyImages(urls) {
      return new Promise((resolve) => {
        if (!urls || urls.length === 0 || !window.parent || window.parent === window) {
          resolve({});
          return;
        }
        const requestId = "imgreq_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
        const timer = setTimeout(() => {
          pendingImageResolveMap.delete(requestId);
          resolve({});
        }, 4500);
        pendingImageResolveMap.set(requestId, (resolvedMap) => {
          clearTimeout(timer);
          resolve(resolvedMap || {});
        });
        try {
          notifyParent({
            type: "RESOLVE_CAPTURE_IMAGES",
            requestId: requestId,
            urls: urls.slice(0, 25),
          });
        } catch (e) {
          clearTimeout(timer);
          pendingImageResolveMap.delete(requestId);
          resolve({});
        }
      });
    }

    async function resolveExternalUrlsForCapture(rawUrls) {
      const resultMap = new Map();
      const missing = [];
      for (const u of rawUrls) {
        if (!u || u.startsWith("data:") || u.startsWith("#")) continue;
        const cached = captureExternalImageCache.get(u);
        if (cached) {
          resultMap.set(u, cached);
        } else {
          missing.push(u);
        }
      }
      if (missing.length === 0) return resultMap;

      const proxyResolved = await requestParentProxyImages(missing);
      const stillMissing = [];
      for (const u of missing) {
        const pUrl = proxyResolved && proxyResolved[u];
        if (typeof pUrl === "string" && pUrl.startsWith("data:image/")) {
          captureExternalImageCache.set(u, pUrl);
          resultMap.set(u, pUrl);
        } else {
          stillMissing.push(u);
        }
      }

      if (stillMissing.length > 0) {
        await Promise.all(
          stillMissing.slice(0, 12).map(async (u) => {
            const corsData = await loadCorsImageInSandbox(u);
            if (corsData) {
              captureExternalImageCache.set(u, corsData);
              resultMap.set(u, corsData);
            }
          })
        );
      }
      return resultMap;
    }

    function bakeSvgElementForStandalone(liveSvg, colorNorm) {
      try {
        const clone = liveSvg.cloneNode(true);
        const svgRect = liveSvg.getBoundingClientRect();
        const svgCs = window.getComputedStyle(liveSvg);
        const sw = Math.max(1, Math.round(svgRect.width || parseFloat(svgCs.width) || 24));
        const sh = Math.max(1, Math.round(svgRect.height || parseFloat(svgCs.height) || 24));
        clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        if (!clone.getAttribute("viewBox")) {
          const attrW = parseFloat(liveSvg.getAttribute("width") || "") || sw;
          const attrH = parseFloat(liveSvg.getAttribute("height") || "") || sh;
          if (attrW > 0 && attrH > 0) {
            clone.setAttribute("viewBox", "0 0 " + attrW + " " + attrH);
          }
        }
        clone.setAttribute("width", String(sw));
        clone.setAttribute("height", String(sh));
        if (svgCs.color) {
          clone.style.color = colorNorm.normalizeColor(svgCs.color);
        }

        const lq = [liveSvg];
        const cq = [clone];
        let count = 0;
        let usesXlink = false;
        while (lq.length > 0 && count < 1500) {
          const le = lq.shift();
          const ce = cq.shift();
          if (!le || !ce || !(le instanceof Element) || !(ce instanceof Element)) continue;
          count++;
          if (ce.hasAttribute("xlink:href")) usesXlink = true;
          try {
            const cs = window.getComputedStyle(le);
            const tag = le.tagName.toUpperCase();
            if (tag === "STOP") {
              if (cs.stopColor) {
                const sc = colorNorm.normalizeColor(cs.stopColor);
                ce.setAttribute("stop-color", sc);
                ce.style.stopColor = sc;
              }
              if (cs.stopOpacity) {
                ce.setAttribute("stop-opacity", cs.stopOpacity);
              }
            } else if (tag !== "DEFS" && tag !== "LINEARGRADIENT" && tag !== "RADIALGRADIENT" && tag !== "FILTER" && tag !== "CLIPPATH" && tag !== "MASK") {
              if (cs.fill && !cs.fill.startsWith("url(")) {
                ce.style.fill = colorNorm.normalizeColor(cs.fill);
              }
              if (cs.stroke && !cs.stroke.startsWith("url(")) {
                ce.style.stroke = colorNorm.normalizeColor(cs.stroke);
              }
              if (cs.strokeWidth) ce.style.strokeWidth = cs.strokeWidth;
              if (cs.fillOpacity) ce.style.fillOpacity = cs.fillOpacity;
              if (cs.strokeOpacity) ce.style.strokeOpacity = cs.strokeOpacity;
              if (cs.opacity) ce.style.opacity = cs.opacity;
              if (cs.color) ce.style.color = colorNorm.normalizeColor(cs.color);
            }
          } catch (e) {}
          const lc = le.children;
          const cc = ce.children;
          const n = Math.min(lc.length, cc.length);
          for (let i = 0; i < n; i++) {
            lq.push(lc[i]);
            cq.push(cc[i]);
          }
        }
        if (usesXlink) {
          clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
        }
        return { svgMarkup: new XMLSerializer().serializeToString(clone), width: sw, height: sh };
      } catch (e) {
        return null;
      }
    }

    async function renderDomFallbackToPng(root, width, height, baseBgColor) {
      try {
        const canvas = document.createElement("canvas");
        const scale = getCaptureScale(width);
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;

        const colorNorm = createColorNormalizer();

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.save();
        ctx.scale(scale, scale);
        ctx.fillStyle = colorNorm.normalizeColor(baseBgColor || "#09090b");
        ctx.fillRect(0, 0, width, height);

        function isTransparent(c) {
          return !c || c === "transparent" || c === "rgba(0, 0, 0, 0)" || c === "rgba(0,0,0,0)";
        }

        function roundedRect(c, x, y, w, h, tl, tr, br, bl) {
          const maxR = Math.min(w, h) * 0.5;
          const rTL = Math.max(0, Math.min(maxR, tl || 0));
          const rTR = Math.max(0, Math.min(maxR, tr || 0));
          const rBR = Math.max(0, Math.min(maxR, br || 0));
          const rBL = Math.max(0, Math.min(maxR, bl || 0));
          c.beginPath();
          if (rTL === 0 && rTR === 0 && rBR === 0 && rBL === 0) {
            c.rect(x, y, w, h);
            return;
          }
          c.moveTo(x + rTL, y);
          c.lineTo(x + w - rTR, y);
          if (rTR > 0) c.arcTo(x + w, y, x + w, y + rTR, rTR);
          c.lineTo(x + w, y + h - rBR);
          if (rBR > 0) c.arcTo(x + w, y + h, x + w - rBR, y + h, rBR);
          c.lineTo(x + rBL, y + h);
          if (rBL > 0) c.arcTo(x, y + h, x, y + h - rBL, rBL);
          c.lineTo(x, y + rTL);
          if (rTL > 0) c.arcTo(x, y, x + rTL, y, rTL);
          c.closePath();
        }

        const rootRect = root.getBoundingClientRect();
        const items = [];
        let order = 0;
        function collect(el, op, z) {
          if (!el || !(el instanceof Element)) return;
          if (el.id === "__video_studio_overlay__") return;
          const tag = el.tagName.toUpperCase();
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK" || tag === "META" || tag === "HEAD" || tag === "DEFS" || tag === "CLIPPATH") return;
          let cs;
          try { cs = window.getComputedStyle(el); } catch (e) { return; }
          if (!cs || cs.display === "none" || cs.visibility === "hidden") return;
          const curOp = parseFloat(cs.opacity || "1") * op;
          if (curOp <= 0.01) return;
          let curZ = z;
          if (cs.position !== "static" && cs.zIndex && cs.zIndex !== "auto") {
            const pz = parseInt(cs.zIndex, 10);
            if (!Number.isNaN(pz)) curZ = pz;
          }
          const rawR = el.getBoundingClientRect();
          const r = {
            left: rawR.left - rootRect.left,
            top: rawR.top - rootRect.top,
            right: rawR.right - rootRect.left,
            bottom: rawR.bottom - rootRect.top,
            width: rawR.width,
            height: rawR.height,
          };
          if (r.width >= 0.5 && r.height >= 0.5 && r.bottom >= -4 && r.top <= height + 4 && r.right >= -4 && r.left <= width + 4) {
            items.push({ el, tag, cs, rect: r, opacity: curOp, z: curZ, order: order++ });
          }
          if (tag === "SVG") return;
          for (let i = 0; i < el.children.length; i++) {
            collect(el.children[i], curOp, curZ);
          }
        }
        collect(root, 1, 0);
        items.sort((a, b) => (a.z !== b.z ? a.z - b.z : a.order - b.order));

        // Pre-rasterize inline <svg> items so the fallback canvas faithfully draws SVG graphics too
        const svgImageMap = new Map();
        const svgItems = items.filter((item) => item.tag === "SVG").slice(0, 200);
        await Promise.all(
          svgItems.map((item) => new Promise((resolve) => {
            const baked = bakeSvgElementForStandalone(item.el, colorNorm);
            if (!baked) { resolve(); return; }
            const sImg = new Image();
            const timer = setTimeout(() => { sImg.onload = null; sImg.onerror = null; resolve(); }, 350);
            sImg.onload = () => { clearTimeout(timer); svgImageMap.set(item.el, sImg); resolve(); };
            sImg.onerror = () => { clearTimeout(timer); resolve(); };
            sImg.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(baked.svgMarkup);
          }))
        );

        const textRange = typeof document.createRange === "function" ? document.createRange() : null;

        for (let i = 0; i < items.length; i++) {
          const { el, tag, cs, rect, opacity } = items[i];
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
          const rTL = parseFloat(cs.borderTopLeftRadius) || 0;
          const rTR = parseFloat(cs.borderTopRightRadius) || 0;
          const rBR = parseFloat(cs.borderBottomRightRadius) || 0;
          const rBL = parseFloat(cs.borderBottomLeftRadius) || 0;

          if (cs.backgroundColor && !isTransparent(cs.backgroundColor)) {
            roundedRect(ctx, rect.left, rect.top, rect.width, rect.height, rTL, rTR, rBR, rBL);
            ctx.fillStyle = colorNorm.normalizeColor(cs.backgroundColor);
            ctx.fill();
          }

          const bTop = parseFloat(cs.borderTopWidth) || 0;
          if (bTop > 0 && cs.borderTopStyle !== "none" && !isTransparent(cs.borderTopColor)) {
            roundedRect(ctx, rect.left + bTop * 0.5, rect.top + bTop * 0.5, Math.max(0, rect.width - bTop), Math.max(0, rect.height - bTop), rTL, rTR, rBR, rBL);
            ctx.strokeStyle = colorNorm.normalizeColor(cs.borderTopColor);
            ctx.lineWidth = bTop;
            ctx.stroke();
          }

          if (tag === "CANVAS" && el.width > 0 && el.height > 0) {
            try {
              ctx.save();
              if (rTL > 0 || rTR > 0 || rBR > 0 || rBL > 0) {
                roundedRect(ctx, rect.left, rect.top, rect.width, rect.height, rTL, rTR, rBR, rBL);
                ctx.clip();
              }
              ctx.drawImage(el, rect.left, rect.top, rect.width, rect.height);
              ctx.restore();
            } catch (e) {}
          } else if (tag === "IMG" && el.complete && el.naturalWidth > 0) {
            try {
              ctx.save();
              if (rTL > 0 || rTR > 0 || rBR > 0 || rBL > 0) {
                roundedRect(ctx, rect.left, rect.top, rect.width, rect.height, rTL, rTR, rBR, rBL);
                ctx.clip();
              }
              ctx.drawImage(el, rect.left, rect.top, rect.width, rect.height);
              ctx.restore();
            } catch (e) {}
          } else if (tag === "SVG") {
            const svgImg = svgImageMap.get(el);
            if (svgImg) {
              try {
                ctx.drawImage(svgImg, rect.left, rect.top, rect.width, rect.height);
              } catch (e) {}
            }
          }

          if (textRange && tag !== "SVG" && el.childNodes && el.childNodes.length > 0) {
            const fontSizePx = parseFloat(cs.fontSize) || 14;
            ctx.font = (cs.fontStyle || "normal") + " " + (cs.fontWeight || "400") + " " + (cs.fontSize || "14px") + " " + (cs.fontFamily || "sans-serif");
            ctx.fillStyle = colorNorm.normalizeColor(cs.color || "#fafafa");
            ctx.textBaseline = "alphabetic";
            for (let c = 0; c < el.childNodes.length; c++) {
              const node = el.childNodes[c];
              if (!node || node.nodeType !== 3) continue;
              let str = (node.nodeValue || "").replace(/\\s+/g, " ").trim();
              if (!str) continue;
              if (cs.textTransform === "uppercase") str = str.toUpperCase();
              else if (cs.textTransform === "lowercase") str = str.toLowerCase();
              try {
                textRange.selectNodeContents(node);
                const rects = textRange.getClientRects();
                if (rects && rects.length > 0) {
                  const r0 = rects[0];
                  if (r0.width >= 1 && r0.height >= 1) {
                    ctx.fillText(
                      str,
                      r0.left - rootRect.left,
                      r0.top - rootRect.top + (r0.height + fontSizePx * 0.72) * 0.5
                    );
                  }
                }
              } catch (e) {}
            }
          }
          ctx.restore();
        }
        ctx.restore();
        return canvas.toDataURL("image/png");
      } catch (e) {
        return null;
      }
    }

    async function captureLivePreview(componentId) {
      try {
        const root = document.getElementById("root");
        if (!root) {
          notifyParent({
            type: "PREVIEW_CAPTURED",
            dataUrl: null,
            error: "Root element not found",
            componentId: componentId,
          });
          return;
        }
        const rootText = root.textContent || "";
        if (
          rootText.includes("Runtime JavaScript Error") ||
          rootText.includes("Component Render Error") ||
          rootText.includes("Bootstrap Error")
        ) {
          notifyParent({
            type: "PREVIEW_CAPTURED",
            dataUrl: null,
            error: "Skipped preview capture because an error overlay is displayed",
            componentId: componentId,
          });
          return;
        }

        // Wait for web fonts & two animation frames so Tailwind CDN styles, canvases, and Framer Motion settle
        if (document.fonts && document.fonts.ready) {
          try {
            await Promise.race([
              document.fonts.ready,
              new Promise((r) => setTimeout(r, 150)),
            ]);
          } catch (e) {}
        }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

        const colorNorm = createColorNormalizer();

        // 1. Snapshot any live <canvas> inside #root as a fallback
        const innerCanvas = root.querySelector("canvas");
        let fallbackSingleCanvasUrl = null;
        if (innerCanvas) {
          try {
            const dataUrl = innerCanvas.toDataURL("image/png");
            if (dataUrl && dataUrl.startsWith("data:image/png")) {
              fallbackSingleCanvasUrl = dataUrl;
            }
          } catch (canvasErr) {
            // Canvas export failed or tainted, continue to SVG pipeline
          }
        }

        // 2. Compute exact responsive viewport dimensions without aggressively slicing narrow mobile/responsive heights
        const rect = root.getBoundingClientRect();
        if (window.innerWidth <= 0 && rect.width <= 0) {
          notifyParent({
            type: "PREVIEW_CAPTURED",
            dataUrl: null,
            error: "Preview viewport is hidden (0x0)",
            componentId: componentId,
          });
          return;
        }
        const vw = window.innerWidth || Math.ceil(rect.width) || 800;
        const vh = window.innerHeight || Math.ceil(rect.height) || 600;
        const width = Math.max(Math.round(vw || Math.ceil(rect.width) || 800), 320);
        const rawHeight = Math.max(Math.ceil(rect.height) || 0, Math.round(vh) || 0) || 600;
        const maxFrameHeight = Math.min(1600, Math.max(Math.round(vh), Math.round(width * 0.85)));
        const height = Math.max(Math.min(rawHeight, maxFrameHeight), 240);

        // 3. Advanced CSSOM & Responsive @media Resolution Engine
        // Evaluates every @media query against the LIVE iframe viewport & theme so HiDPI 2x-3x SVG scaling
        // NEVER triggers wrong responsive breakpoints (sm:, md:, lg:, xl:) or host OS prefers-color-scheme.
        function rewriteRootSelectors(selectorText) {
          return selectorText
            .replace(/:root\\b/g, ".__capture_root__")
            .replace(/(^|[},\\s])html(?=\\.|\\[|:|\\s|,|>|$)/gi, "$1.__capture_root__")
            .replace(/(^|[},\\s])body(?=\\.|\\[|:|\\s|,|>|$)/gi, "$1.__capture_root__")
            .replace(/\\.__capture_root__\\s*(?:>\\s*)?\\.__capture_root__/g, ".__capture_root__")
            .replace(/\\.dark\\s+\\.__capture_root__/g, ".__capture_root__.dark");
        }

        function rewriteRawCssSelectors(cssText) {
          return cssText.replace(/(^|\\})([^{}]+)\\{/g, function (match, boundary, sel) {
            if (/^\\s*@/.test(sel)) return match;
            return boundary + rewriteRootSelectors(sel) + "{";
          });
        }

        function serializeCssRuleList(rules) {
          let out = "";
          if (!rules) return out;
          for (let i = 0; i < rules.length; i++) {
            const rule = rules[i];
            if (!rule) continue;
            // CSSMediaRule (4): unwrap ONLY rules matching the live responsive viewport right now
            if (rule.type === 4) {
              const cond = rule.conditionText || (rule.media && rule.media.mediaText) || "";
              let matches = true;
              if (cond && typeof window.matchMedia === "function") {
                try {
                  // Never let host OS prefers-color-scheme override the studio's explicit light/dark class theme
                  if (/prefers-color-scheme\\s*:\\s*dark/i.test(cond)) {
                    matches = document.documentElement.classList.contains("dark");
                  } else if (/prefers-color-scheme\\s*:\\s*light/i.test(cond)) {
                    matches = !document.documentElement.classList.contains("dark");
                  } else {
                    matches = window.matchMedia(cond).matches;
                  }
                } catch (e) {
                  matches = true;
                }
              }
              if (matches && rule.cssRules) {
                out += serializeCssRuleList(rule.cssRules);
              }
              continue;
            }
            // CSSSupportsRule (12): unwrap matching @supports rules
            if (rule.type === 12) {
              let supported = true;
              try {
                if (rule.conditionText && typeof CSS !== "undefined" && typeof CSS.supports === "function") {
                  supported = CSS.supports(rule.conditionText);
                }
              } catch (e) {
                supported = true;
              }
              if (supported && rule.cssRules) {
                out += serializeCssRuleList(rule.cssRules);
              }
              continue;
            }
            // Skip @import (3), @charset (2), @font-face (5 with external urls), @keyframes (7/8)
            if (rule.type === 2 || rule.type === 3 || rule.type === 7 || rule.type === 8) {
              continue;
            }
            if (rule.type === 5) {
              if (rule.cssText && /url\\(\\s*['"]?data:/i.test(rule.cssText)) {
                out += rule.cssText + "\\n";
              }
              continue;
            }
            // Handle @layer / @container / nested grouping rules
            if (rule.cssRules && rule.cssRules.length > 0 && rule.type !== 1) {
              out += serializeCssRuleList(rule.cssRules);
              continue;
            }
            if (rule.cssText) {
              if (rule.type === 1) {
                const braceIdx = rule.cssText.indexOf("{");
                if (braceIdx !== -1) {
                  const selPart = rewriteRootSelectors(rule.cssText.slice(0, braceIdx));
                  const bodyPart = colorNorm.normalizeValue(rule.cssText.slice(braceIdx));
                  out += selPart + bodyPart + "\\n";
                  continue;
                }
              }
              out += colorNorm.normalizeValue(rule.cssText) + "\\n";
            }
          }
          return out;
        }

        let stylesText = "";
        const processedStyleNodes = new Set();
        try {
          const sheets = document.styleSheets || [];
          for (let s = 0; s < sheets.length; s++) {
            const sheet = sheets[s];
            const owner = sheet && sheet.ownerNode;
            if (owner && (owner.id === "__video_studio_styles__" || owner.id === "__video_studio_hover_mirror__")) {
              processedStyleNodes.add(owner);
              continue;
            }
            try {
              if (sheet && sheet.cssRules && sheet.cssRules.length > 0) {
                stylesText += serializeCssRuleList(sheet.cssRules);
                if (owner) processedStyleNodes.add(owner);
              }
            } catch (e) {
              // Cross-origin stylesheet; fallback handled below for <style> nodes
            }
          }
        } catch (e) {}

        const styleElements = document.querySelectorAll("style");
        for (const el of styleElements) {
          if (processedStyleNodes.has(el)) continue;
          if (el.id === "__video_studio_styles__" || el.id === "__video_studio_hover_mirror__") continue;
          if (el.sheet && el.sheet.cssRules && el.sheet.cssRules.length > 0) {
            try {
              stylesText += serializeCssRuleList(el.sheet.cssRules);
              continue;
            } catch (e) {}
          }
          if (el.innerHTML) {
            stylesText += rewriteRawCssSelectors(colorNorm.normalizeValue(el.innerHTML)) + "\\n";
          }
        }

        // Sanitize external @import / @charset and resolve background-image url(...) to inline data URLs
        const externalUrlSet = new Set();
        const liveImgsForPreload = root.querySelectorAll("img");
        const directImgDataMap = new Map();
        for (let i = 0; i < liveImgsForPreload.length; i++) {
          const lImg = liveImgsForPreload[i];
          const activeSrc = lImg.currentSrc || lImg.getAttribute("src") || "";
          if (!activeSrc || activeSrc.startsWith("data:")) continue;
          const direct = rasterizeImgElementToDataUrl(lImg);
          if (direct) {
            directImgDataMap.set(activeSrc, direct);
            const attrSrc = lImg.getAttribute("src") || "";
            if (attrSrc) directImgDataMap.set(attrSrc, direct);
          } else {
            externalUrlSet.add(activeSrc);
          }
        }
        const liveSvgImages = root.querySelectorAll("image");
        for (let i = 0; i < liveSvgImages.length; i++) {
          const svgImgEl = liveSvgImages[i];
          const hrefVal =
            svgImgEl.getAttribute("href") ||
            svgImgEl.getAttribute("xlink:href") ||
            "";
          if (hrefVal && !hrefVal.startsWith("data:") && !hrefVal.startsWith("#")) {
            externalUrlSet.add(hrefVal);
          }
        }
        try {
          extractExternalCssUrls(window.getComputedStyle(document.body).backgroundImage, externalUrlSet);
          const allLiveEls = root.querySelectorAll("*");
          const maxCssScan = Math.min(allLiveEls.length, 600);
          for (let i = 0; i < maxCssScan; i++) {
            const elCs = window.getComputedStyle(allLiveEls[i]);
            if (elCs && elCs.backgroundImage && elCs.backgroundImage !== "none") {
              extractExternalCssUrls(elCs.backgroundImage, externalUrlSet);
            }
          }
        } catch (e) {}
        extractExternalCssUrls(stylesText, externalUrlSet);

        const resolvedUrlMap =
          externalUrlSet.size > 0
            ? await resolveExternalUrlsForCapture(Array.from(externalUrlSet))
            : new Map();
        for (const [k, v] of directImgDataMap.entries()) {
          if (!resolvedUrlMap.has(k)) resolvedUrlMap.set(k, v);
        }

        stylesText = replaceCssUrlsWithData(
          stylesText
            .replace(/\\]\\]>/g, "")
            .replace(/@import\\s+[^;]+;/gi, "")
            .replace(/@charset\\s+[^;]+;/gi, ""),
          resolvedUrlMap
        );
        stylesText += "\\n*, *::before, *::after { animation-play-state: paused !important; transition: none !important; }\\n";

        // 4. Snapshot active CSS Custom Properties (--*) from :root and body so var(--*) resolves identically
        let rootVarsCss = "";
        try {
          const seenVars = new Set();
          const collectCustomProps = (sourceEl) => {
            if (!sourceEl) return;
            const cs = window.getComputedStyle(sourceEl);
            for (let i = 0; i < cs.length; i++) {
              const prop = cs[i];
              if (prop && prop.startsWith("--") && !seenVars.has(prop)) {
                const rawVal = cs.getPropertyValue(prop).trim();
                if (rawVal) {
                  seenVars.add(prop);
                  rootVarsCss += prop + ":" + colorNorm.normalizeValue(rawVal) + ";";
                }
              }
            }
          };
          collectCustomProps(document.body);
          collectCustomProps(document.documentElement);
        } catch (e) {}

        const clonedRoot = root.cloneNode(true);

        // 5. Composite all live <canvas> bitmaps into clonedRoot (same child count kept during lockstep walk)
        const liveCanvases = root.querySelectorAll("canvas");
        const clonedCanvases = clonedRoot.querySelectorAll("canvas");
        const canvasReplacements = [];
        for (let i = 0; i < liveCanvases.length && i < clonedCanvases.length; i++) {
          const liveC = liveCanvases[i];
          const cloneC = clonedCanvases[i];
          if (liveC && liveC.width > 0 && liveC.height > 0) {
            try {
              const cDataUrl = liveC.toDataURL("image/png");
              if (cDataUrl && cDataUrl.startsWith("data:image/png")) {
                const imgRep = document.createElement("img");
                imgRep.setAttribute("src", cDataUrl);
                if (liveC.className) {
                  imgRep.setAttribute("class", liveC.className);
                }
                const cRect = liveC.getBoundingClientRect();
                const prevStyle = liveC.getAttribute("style") || "";
                imgRep.setAttribute(
                  "style",
                  prevStyle +
                    (prevStyle && !prevStyle.endsWith(";") ? ";" : "") +
                    (cRect.width > 0 ? "width:" + Math.round(cRect.width) + "px;" : "") +
                    (cRect.height > 0 ? "height:" + Math.round(cRect.height) + "px;" : "")
                );
                canvasReplacements.push([cloneC, imgRep]);
              }
            } catch (e) {}
          }
        }

        // 6. Lockstep 1-to-1 Paired DOM & Deep Inline SVG Fidelity Pass
        // CRITICAL: Never remove <style>/<script> nodes BEFORE walking root & clonedRoot in parallel,
        // otherwise sibling indices shift and styles/display:none get applied to the wrong elements!
        const removableTags = new Set([
          "SCRIPT",
          "STYLE",
          "LINK",
          "META",
          "NOSCRIPT",
          "TEMPLATE",
          "IFRAME",
          "OBJECT",
          "EMBED",
          "VIDEO",
          "AUDIO",
          "SOURCE",
          "TRACK",
        ]);
        const svgPaintTags = new Set([
          "PATH",
          "CIRCLE",
          "ELLIPSE",
          "RECT",
          "LINE",
          "POLYLINE",
          "POLYGON",
          "TEXT",
          "TSPAN",
          "G",
          "USE",
        ]);
        const svgSkipPaintTags = new Set([
          "DEFS",
          "LINEARGRADIENT",
          "RADIALGRADIENT",
          "FILTER",
          "CLIPPATH",
          "MASK",
          "PATTERN",
          "MARKER",
          "SYMBOL",
          "METADATA",
          "TITLE",
          "DESC",
        ]);
        const validXmlAttrRe = /^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/;
        const nodesToRemove = [];
        const liveQueue = [root];
        const cloneQueue = [clonedRoot];
        let visited = 0;

        while (liveQueue.length > 0 && visited < 4000) {
          const liveEl = liveQueue.shift();
          const cloneEl = cloneQueue.shift();
          if (!liveEl || !cloneEl || !(liveEl instanceof Element) || !(cloneEl instanceof Element)) continue;
          visited++;

          const tag = liveEl.tagName.toUpperCase();
          if (removableTags.has(tag) || liveEl.id === "__video_studio_overlay__") {
            nodesToRemove.push(cloneEl);
            continue;
          }

          // Sanitize attributes for strict XHTML/XML serialization
          if (cloneEl.attributes) {
            for (let a = cloneEl.attributes.length - 1; a >= 0; a--) {
              const attr = cloneEl.attributes[a];
              if (!attr) continue;
              const name = attr.name || "";
              const lower = name.toLowerCase();
              if (!validXmlAttrRe.test(name) || lower.startsWith("on")) {
                try { cloneEl.removeAttribute(name); } catch (e) {}
              } else if (lower === "style" && attr.value && attr.value.indexOf("url(") !== -1) {
                try {
                  cloneEl.setAttribute(
                    "style",
                    replaceCssUrlsWithData(attr.value, resolvedUrlMap)
                  );
                } catch (e) {}
              }
            }
          }

          let cs = null;
          try { cs = window.getComputedStyle(liveEl); } catch (e) {}

          if (cs) {
            if (cs.display === "none" && !svgSkipPaintTags.has(tag) && tag !== "STOP" && !tag.startsWith("FE")) {
              cloneEl.style.display = "none";
              continue;
            }

            // Copy any element-scoped CSS custom properties (--*) with resolved/normalized values
            try {
              if (liveEl.style && liveEl.style.length > 0) {
                for (let p = 0; p < liveEl.style.length; p++) {
                  const propName = liveEl.style[p];
                  if (propName && propName.startsWith("--")) {
                    const resolvedVar = cs.getPropertyValue(propName).trim();
                    if (resolvedVar) {
                      cloneEl.style.setProperty(propName, colorNorm.normalizeValue(resolvedVar));
                    }
                  }
                }
              }
            } catch (e) {}

            const isSvgNode = liveEl.namespaceURI === "http://www.w3.org/2000/svg";

            if (tag === "SVG") {
              cloneEl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
              if (cloneEl.querySelector && cloneEl.querySelector("[*|href]")) {
                cloneEl.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
              }
              const svgRect = liveEl.getBoundingClientRect();
              const rawSw = svgRect.width || parseFloat(cs.width) || 0;
              const rawSh = svgRect.height || parseFloat(cs.height) || 0;
              const sw = rawSw > 0 ? Number(rawSw.toFixed(2)) : 0;
              const sh = rawSh > 0 ? Number(rawSh.toFixed(2)) : 0;
              if (!cloneEl.getAttribute("viewBox")) {
                const origW = parseFloat(liveEl.getAttribute("width") || "") || sw;
                const origH = parseFloat(liveEl.getAttribute("height") || "") || sh;
                if (origW > 0 && origH > 0) {
                  cloneEl.setAttribute("viewBox", "0 0 " + origW + " " + origH);
                }
              }
              if (sw > 0 && sh > 0) {
                cloneEl.setAttribute("width", String(sw));
                cloneEl.setAttribute("height", String(sh));
                cloneEl.style.width = sw + "px";
                cloneEl.style.height = sh + "px";
              }
              if (cs.color) cloneEl.style.color = colorNorm.normalizeColor(cs.color);
              if (cs.opacity && cs.opacity !== "1") cloneEl.style.opacity = cs.opacity;
              if (cs.overflow) cloneEl.style.overflow = cs.overflow;
              if (cs.filter && cs.filter !== "none") cloneEl.style.filter = colorNorm.normalizeValue(cs.filter);
              if (cs.transform && cs.transform !== "none") cloneEl.style.transform = cs.transform;
            } else if (isSvgNode) {
              if (tag === "STOP") {
                if (cs.stopColor) {
                  const normStop = colorNorm.normalizeColor(cs.stopColor);
                  cloneEl.setAttribute("stop-color", normStop);
                  cloneEl.style.stopColor = normStop;
                }
                if (cs.stopOpacity) {
                  cloneEl.setAttribute("stop-opacity", cs.stopOpacity);
                  cloneEl.style.stopOpacity = cs.stopOpacity;
                }
              } else if (svgPaintTags.has(tag)) {
                if (cs.color) cloneEl.style.color = colorNorm.normalizeColor(cs.color);
                if (cs.fill) {
                  if (cs.fill.startsWith("url(")) {
                    cloneEl.style.fill = cs.fill;
                  } else {
                    cloneEl.style.fill = colorNorm.normalizeColor(cs.fill);
                  }
                }
                if (cs.stroke) {
                  if (cs.stroke.startsWith("url(")) {
                    cloneEl.style.stroke = cs.stroke;
                  } else {
                    cloneEl.style.stroke = colorNorm.normalizeColor(cs.stroke);
                  }
                }
                if (cs.strokeWidth) cloneEl.style.strokeWidth = cs.strokeWidth;
                if (cs.fillOpacity && cs.fillOpacity !== "1") cloneEl.style.fillOpacity = cs.fillOpacity;
                if (cs.strokeOpacity && cs.strokeOpacity !== "1") cloneEl.style.strokeOpacity = cs.strokeOpacity;
                if (cs.opacity && cs.opacity !== "1") cloneEl.style.opacity = cs.opacity;
                if (cs.strokeLinecap && cs.strokeLinecap !== "butt") cloneEl.style.strokeLinecap = cs.strokeLinecap;
                if (cs.strokeLinejoin && cs.strokeLinejoin !== "miter") cloneEl.style.strokeLinejoin = cs.strokeLinejoin;
                if (cs.strokeDasharray && cs.strokeDasharray !== "none") cloneEl.style.strokeDasharray = cs.strokeDasharray;
                if (cs.vectorEffect && cs.vectorEffect !== "none") cloneEl.style.vectorEffect = cs.vectorEffect;
                if (cs.mixBlendMode && cs.mixBlendMode !== "normal") cloneEl.style.mixBlendMode = cs.mixBlendMode;
                if (cs.filter && cs.filter !== "none") cloneEl.style.filter = colorNorm.normalizeValue(cs.filter);
                if (cs.clipPath && cs.clipPath !== "none") cloneEl.style.clipPath = cs.clipPath;
                if (cs.transform && cs.transform !== "none") cloneEl.style.transform = cs.transform;
                if (tag === "TEXT" || tag === "TSPAN") {
                  if (cs.fontFamily) cloneEl.style.fontFamily = cs.fontFamily;
                  if (cs.fontSize) cloneEl.style.fontSize = cs.fontSize;
                  if (cs.fontWeight) cloneEl.style.fontWeight = cs.fontWeight;
                  if (cs.textAnchor) cloneEl.style.textAnchor = cs.textAnchor;
                  if (cs.dominantBaseline) cloneEl.style.dominantBaseline = cs.dominantBaseline;
                }
              }
            } else {
              if (tag === "IMG" && liveEl.currentSrc) {
                const curAttrSrc = cloneEl.getAttribute("src") || "";
                if (curAttrSrc !== liveEl.currentSrc) {
                  cloneEl.setAttribute("src", liveEl.currentSrc);
                }
              }
              // HTML element: lock live responsive colors, gradients, borders, shadows, and layout
              if (cs.color) cloneEl.style.color = colorNorm.normalizeColor(cs.color);
              if (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") {
                cloneEl.style.backgroundColor = colorNorm.normalizeColor(cs.backgroundColor);
              }
              if (cs.backgroundImage && cs.backgroundImage !== "none") {
                const safeBgImg = colorNorm.normalizeValue(
                  replaceCssUrlsWithData(cs.backgroundImage, resolvedUrlMap)
                );
                if (safeBgImg && safeBgImg !== "none") {
                  cloneEl.style.backgroundImage = safeBgImg;
                }
              }
              const bgClip = cs.webkitBackgroundClip || cs.backgroundClip;
              if (bgClip === "text") {
                cloneEl.style.backgroundClip = "text";
                cloneEl.style.webkitBackgroundClip = "text";
                if (cs.webkitTextFillColor) {
                  cloneEl.style.webkitTextFillColor = colorNorm.normalizeColor(cs.webkitTextFillColor);
                }
              }
              if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopColor) {
                cloneEl.style.borderTopColor = colorNorm.normalizeColor(cs.borderTopColor);
              }
              if (parseFloat(cs.borderRightWidth) > 0 && cs.borderRightColor) {
                cloneEl.style.borderRightColor = colorNorm.normalizeColor(cs.borderRightColor);
              }
              if (parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomColor) {
                cloneEl.style.borderBottomColor = colorNorm.normalizeColor(cs.borderBottomColor);
              }
              if (parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftColor) {
                cloneEl.style.borderLeftColor = colorNorm.normalizeColor(cs.borderLeftColor);
              }
              if (cs.boxShadow && cs.boxShadow !== "none") {
                cloneEl.style.boxShadow = colorNorm.normalizeValue(cs.boxShadow);
              }
              if (cs.textShadow && cs.textShadow !== "none") {
                cloneEl.style.textShadow = colorNorm.normalizeValue(cs.textShadow);
              }
              if (cs.opacity && cs.opacity !== "1") {
                cloneEl.style.opacity = cs.opacity;
              }
              if (cs.filter && cs.filter !== "none") {
                cloneEl.style.filter = colorNorm.normalizeValue(cs.filter);
              }
              const backdropF = cs.backdropFilter || cs.webkitBackdropFilter;
              if (backdropF && backdropF !== "none") {
                cloneEl.style.backdropFilter = colorNorm.normalizeValue(backdropF);
                cloneEl.style.webkitBackdropFilter = colorNorm.normalizeValue(backdropF);
              }
              if (cs.mixBlendMode && cs.mixBlendMode !== "normal") {
                cloneEl.style.mixBlendMode = cs.mixBlendMode;
              }
              if (cs.clipPath && cs.clipPath !== "none") {
                cloneEl.style.clipPath = cs.clipPath;
              }
              if (cs.display === "grid" || cs.display === "inline-grid") {
                cloneEl.style.display = cs.display;
                if (cs.gridTemplateColumns && cs.gridTemplateColumns !== "none") {
                  cloneEl.style.gridTemplateColumns = cs.gridTemplateColumns;
                }
                if (cs.gridTemplateRows && cs.gridTemplateRows !== "none") {
                  cloneEl.style.gridTemplateRows = cs.gridTemplateRows;
                }
                if (cs.gap && cs.gap !== "normal") {
                  cloneEl.style.gap = cs.gap;
                }
              } else if (cs.display === "flex" || cs.display === "inline-flex") {
                cloneEl.style.display = cs.display;
                if (cs.flexDirection) cloneEl.style.flexDirection = cs.flexDirection;
                if (cs.gap && cs.gap !== "normal") cloneEl.style.gap = cs.gap;
              }
              const hasAnim =
                (cs.animationName && cs.animationName !== "none") ||
                (typeof liveEl.getAnimations === "function" && liveEl.getAnimations().length > 0);
              if (hasAnim) {
                if (cs.transform && cs.transform !== "none") cloneEl.style.transform = cs.transform;
                if (cs.opacity) cloneEl.style.opacity = cs.opacity;
                if (cs.filter && cs.filter !== "none") cloneEl.style.filter = colorNorm.normalizeValue(cs.filter);
                cloneEl.style.animation = "none";
              }
            }
          }

          const lChildren = liveEl.children;
          const cChildren = cloneEl.children;
          const count = Math.min(lChildren.length, cChildren.length);
          for (let i = 0; i < count; i++) {
            liveQueue.push(lChildren[i]);
            cloneQueue.push(cChildren[i]);
          }
        }

        // Apply deferred removals and canvas->img swaps AFTER lockstep walk completes
        for (let i = 0; i < nodesToRemove.length; i++) {
          try { nodesToRemove[i].remove(); } catch (e) {}
        }
        for (let i = 0; i < canvasReplacements.length; i++) {
          try {
            const origClone = canvasReplacements[i][0];
            const imgRep = canvasReplacements[i][1];
            if (origClone && origClone.style) {
              if (origClone.style.opacity) imgRep.style.opacity = origClone.style.opacity;
              if (origClone.style.transform) imgRep.style.transform = origClone.style.transform;
              if (origClone.style.filter) imgRep.style.filter = origClone.style.filter;
              if (origClone.style.boxShadow) imgRep.style.boxShadow = origClone.style.boxShadow;
              if (origClone.style.clipPath) imgRep.style.clipPath = origClone.style.clipPath;
              if (origClone.style.mixBlendMode) imgRep.style.mixBlendMode = origClone.style.mixBlendMode;
            }
            origClone.replaceWith(imgRep);
          } catch (e) {}
        }

        // Inline SVG <image> elements
        const clonedSvgImages = clonedRoot.querySelectorAll("image");
        for (let i = 0; i < clonedSvgImages.length; i++) {
          const sImg = clonedSvgImages[i];
          const hrefAttr = sImg.getAttribute("href") || sImg.getAttribute("xlink:href") || "";
          if (hrefAttr && !hrefAttr.startsWith("data:") && !hrefAttr.startsWith("#")) {
            const resolvedHref = resolvedUrlMap.get(hrefAttr);
            if (resolvedHref && resolvedHref.startsWith("data:image/")) {
              sImg.setAttribute("href", resolvedHref);
              if (sImg.hasAttribute("xlink:href")) {
                sImg.setAttribute("xlink:href", resolvedHref);
              }
            }
          }
        }

        // Inline any non-data: <img> elements so <foreignObject> never taints or shows broken images
        const liveImgs = root.querySelectorAll("img");
        const clonedImgs = clonedRoot.querySelectorAll("img");
        for (let i = 0; i < clonedImgs.length; i++) {
          const cloneImg = clonedImgs[i];
          const src = cloneImg.getAttribute("src") || "";
          cloneImg.removeAttribute("crossorigin");
          cloneImg.removeAttribute("loading");
          cloneImg.removeAttribute("decoding");
          cloneImg.removeAttribute("srcset");
          if (src && src.startsWith("data:")) continue;

          let inlinedUrl = src ? resolvedUrlMap.get(src) || null : null;
          if (!inlinedUrl) {
            for (let j = 0; j < liveImgs.length; j++) {
              const lImg = liveImgs[j];
              const lSrc = lImg.getAttribute("src") || "";
              const lCurSrc = lImg.currentSrc || "";
              if ((lSrc === src || lCurSrc === src) && lImg.complete && lImg.naturalWidth > 0) {
                inlinedUrl =
                  resolvedUrlMap.get(lCurSrc) ||
                  resolvedUrlMap.get(lSrc) ||
                  rasterizeImgElementToDataUrl(lImg);
                break;
              }
            }
          }
          if (inlinedUrl && inlinedUrl.startsWith("data:image/")) {
            cloneImg.setAttribute("src", inlinedUrl);
          } else {
            cloneImg.setAttribute(
              "src",
              "data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Crect width='100%25' height='100%25' fill='%2327272a' fill-opacity='0.35'/%3E%3C/svg%3E"
            );
          }
        }

        const isDark = document.documentElement.classList.contains("dark");
        const bodyCs = window.getComputedStyle(document.body);
        const stageBgColor = colorNorm.normalizeColor(
          bodyCs.backgroundColor &&
            bodyCs.backgroundColor !== "rgba(0, 0, 0, 0)" &&
            bodyCs.backgroundColor !== "transparent"
            ? bodyCs.backgroundColor
            : isDark
            ? "#09090b"
            : "#ffffff"
        );
        const stageTextColor = colorNorm.normalizeColor(
          bodyCs.color || (isDark ? "#fafafa" : "#09090b")
        );
        const stageBgImage =
          bodyCs.backgroundImage && bodyCs.backgroundImage !== "none"
            ? colorNorm.normalizeValue(
                replaceCssUrlsWithData(bodyCs.backgroundImage, resolvedUrlMap)
              )
            : "";
        const stageBgExtras = stageBgImage
          ? "background-image:" +
            stageBgImage +
            ";background-size:" +
            (bodyCs.backgroundSize || "auto") +
            ";background-position:" +
            (bodyCs.backgroundPosition || "0% 0%") +
            ";background-repeat:" +
            (bodyCs.backgroundRepeat || "repeat") +
            ";"
          : "";

        const wrapperClasses = (document.documentElement.className + " " + document.body.className)
          .replace(/__vs_hide_native_cursor__/g, "")
          .replace(/["<>]/g, "")
          .trim();
        const canvasBgAttr = (document.body.getAttribute("data-canvas-bg") || "").replace(/["<>]/g, "");
        const fitModeAttr = (document.documentElement.getAttribute("data-fit-mode") || "").replace(/["<>]/g, "");
        const bodyStyles = document.body.style.cssText ? document.body.style.cssText + ";" : "";
        const centerAlignStyle =
          rect.height > 0 && rect.height < height
            ? "display:flex;flex-direction:column;justify-content:center;"
            : "";

        // Lock clonedRoot dimensions to live viewport width so responsive layouts never reflow inside <foreignObject>
        clonedRoot.style.width = width + "px";
        clonedRoot.style.minHeight = height + "px";

        const captureScale = getCaptureScale(width);
        const outWidth = Math.max(1, Math.round(width * captureScale));
        const outHeight = Math.max(1, Math.round(height * captureScale));

        function escapeXmlAttr(str) {
          return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/"/g, "'")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        }

        const wrapperStyleAttr = escapeXmlAttr(
          "width:" + width + "px;height:" + height + "px;overflow:hidden;background-color:" + stageBgColor + ";color:" + stageTextColor + ";" + stageBgExtras + centerAlignStyle + rootVarsCss + bodyStyles
        );

        function buildForeignObjectSvg(targetClone) {
          const rawSerialized = new XMLSerializer().serializeToString(targetClone);
          const serializedHtml = String(rawSerialized || "")
            .replace(/&nbsp;/g, "&#160;")
            .replace(/[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]/g, "");

          const svgString =
            '<svg xmlns="http://www.w3.org/2000/svg" width="' + outWidth + '" height="' + outHeight + '" viewBox="0 0 ' + width + ' ' + height + '">' +
            '<foreignObject width="100%" height="100%">' +
            '<div xmlns="http://www.w3.org/1999/xhtml" data-canvas-bg="' + canvasBgAttr + '" data-fit-mode="' + fitModeAttr + '" class="__capture_root__ ' + wrapperClasses + '" style="' + wrapperStyleAttr + '">' +
            '<style>/* <![CDATA[ */\\n' + stylesText + '\\n/* ]]> */</style>' +
            serializedHtml +
            '</div>' +
            '</foreignObject>' +
            '</svg>';

          return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgString);
        }

        function isCanvasBlank(canvas) {
          try {
            const c = canvas.getContext("2d", { willReadFrequently: true });
            if (!c || canvas.width < 4 || canvas.height < 4) return true;
            const sw = Math.min(120, canvas.width);
            const sh = Math.min(90, canvas.height);
            const probe = document.createElement("canvas");
            probe.width = sw;
            probe.height = sh;
            const pCtx = probe.getContext("2d", { willReadFrequently: true });
            if (!pCtx) return false;
            pCtx.drawImage(canvas, 0, 0, sw, sh);
            const data = pCtx.getImageData(0, 0, sw, sh).data;
            const r0 = data[0], g0 = data[1], b0 = data[2], a0 = data[3];
            let maxDelta = 0;
            for (let i = 4; i < data.length; i += 4) {
              const d =
                Math.abs(data[i] - r0) +
                Math.abs(data[i + 1] - g0) +
                Math.abs(data[i + 2] - b0) +
                Math.abs(data[i + 3] - a0);
              if (d > maxDelta) maxDelta = d;
              if (maxDelta > 10) return false;
            }
            return true;
          } catch (e) {
            return false;
          }
        }

        function rasterizeSvgDataUrl(svgDataUrl, timeoutMs) {
          return new Promise((resolve) => {
            const img = new Image();
            const timer = setTimeout(() => {
              img.onload = null;
              img.onerror = null;
              resolve(null);
            }, timeoutMs || 1800);

            img.onload = () => {
              clearTimeout(timer);
              try {
                const offCanvas = document.createElement("canvas");
                offCanvas.width = outWidth;
                offCanvas.height = outHeight;
                const ctx = offCanvas.getContext("2d");
                if (!ctx) {
                  resolve(null);
                  return;
                }
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = "high";
                ctx.fillStyle = stageBgColor;
                ctx.fillRect(0, 0, outWidth, outHeight);
                ctx.drawImage(img, 0, 0, outWidth, outHeight);
                if (isCanvasBlank(offCanvas)) {
                  resolve(null);
                  return;
                }
                const pngDataUrl = offCanvas.toDataURL("image/png");
                resolve(pngDataUrl);
              } catch (e) {
                resolve(null);
              }
            };

            img.onerror = () => {
              clearTimeout(timer);
              resolve(null);
            };

            img.src = svgDataUrl;
          });
        }

        // 7. Two-pass SVG rasterization:
        // Pass 1 keeps all SVG filters (including <feTurbulence>) for full visual fidelity.
        // Pass 2 retries without heavy turbulence filters if the browser drops or times out on Pass 1.
        let pngResult = await rasterizeSvgDataUrl(buildForeignObjectSvg(clonedRoot), 1800);
        if (!pngResult) {
          const heavyFilters = clonedRoot.querySelectorAll("feTurbulence");
          if (heavyFilters.length > 0) {
            for (let i = 0; i < heavyFilters.length; i++) {
              try { heavyFilters[i].remove(); } catch (e) {}
            }
            pngResult = await rasterizeSvgDataUrl(buildForeignObjectSvg(clonedRoot), 1500);
          }
        }

        if (!pngResult) {
          pngResult = await renderDomFallbackToPng(root, width, height, stageBgColor);
        }
        const finalDataUrl = pngResult || fallbackSingleCanvasUrl || null;

        notifyParent({
          type: "PREVIEW_CAPTURED",
          dataUrl: finalDataUrl,
          componentId: componentId,
        });
      } catch (err) {
        console.warn("Failed to capture preview snapshot:", err);
        notifyParent({
          type: "PREVIEW_CAPTURED",
          dataUrl: null,
          error: err instanceof Error ? err.message : String(err),
          componentId: componentId,
        });
      }
    }

    function runSimulatedHover(totalDuration) {
      if (simulationTimer) clearInterval(simulationTimer);
      const root = document.getElementById("root");
      if (!root) return;

      const target = root.firstElementChild || root;
      const rect = target.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let elapsed = 0;
      const interval = 25;

      simulationTimer = setInterval(() => {
        elapsed += interval;
        const progress = Math.min(1, elapsed / (totalDuration * 0.85));
        const angle = progress * Math.PI * 4;
        const currentX = centerX + Math.cos(angle) * (rect.width * 0.35);
        const currentY = centerY + Math.sin(angle * 2) * (rect.height * 0.25);

        const elemUnder = document.elementFromPoint(currentX, currentY) || target;

        elemUnder.dispatchEvent(new MouseEvent("mousemove", {
          bubbles: true,
          cancelable: true,
          clientX: currentX,
          clientY: currentY,
        }));

        if (Math.abs(progress - 0.5) < 0.02) {
          elemUnder.dispatchEvent(new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            clientX: currentX,
            clientY: currentY,
          }));
        }

        if (elapsed >= totalDuration) {
          clearInterval(simulationTimer);
        }
      }, interval);
    }
  </script>
  ${isVideoStudio ? `<script>${buildVideoStudioRuntimeScript()}</script>` : ""}
</body>
</html>`;

  return { html, error: null, detectedDependencies: detectedDeps };
}

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Creates visual error preview instead of a blank white/dark screen
 */
function generateErrorHtml(
  title: string,
  message: string,
  canvasBg: string,
  previewTheme: "dark" | "light" = "dark"
): string {
  const isDark = previewTheme === "dark";
  const bgClass = isDark ? "bg-zinc-950 text-zinc-100" : "bg-zinc-50 text-zinc-900";
  const cardBorder = isDark ? "border-red-500/30 bg-red-500/10" : "border-red-400/40 bg-red-50/90";
  const titleColor = isDark ? "text-red-400" : "text-red-600";
  const descColor = isDark ? "text-red-300" : "text-red-700";
  const hintColor = isDark ? "text-zinc-500 border-red-500/20" : "text-zinc-600 border-red-200";
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message);

  return `<!DOCTYPE html>
<html lang="en" class="h-full ${isDark ? "dark" : ""}">
<head>
  <meta charset="UTF-8" />
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="h-full ${bgClass} flex items-center justify-center p-6 font-mono select-none">
  <div class="max-w-md w-full rounded-2xl border ${cardBorder} p-5 shadow-2xl backdrop-blur-md">
    <div class="flex items-center gap-2 ${titleColor} font-semibold text-sm mb-2">
      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
      </svg>
      <span>${safeTitle}</span>
    </div>
    <p class="text-xs ${descColor} leading-relaxed whitespace-pre-wrap break-all">${safeMessage}</p>
    <div class="mt-4 pt-3 border-t ${hintColor} text-[11px] font-sans">
      Fix the syntax in your editor panel to restore live preview.
    </div>
  </div>
</body>
</html>`;
}
