import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { AppUpdateNotifier } from "@/components/app-update-notifier";
import { AppVersionProvider } from "@/components/app-version-provider";
import { resolveServerAppVersion } from "@/lib/server-version";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_TITLE,
  SITE_NAME,
  getMetadataBase,
} from "@/lib/seo";
import "./globals.css";

const themeInitScript = String.raw`
  try {
    var root = document.documentElement;
    var theme = localStorage.getItem("cp-app-theme");
    if (theme !== "light" && theme !== "dark") {
      var rawStore = localStorage.getItem("21st-component-studio-storage-v3");
      if (rawStore) {
        var parsed = JSON.parse(rawStore);
        var storedTheme = parsed && parsed.state && parsed.state.appTheme;
        if (storedTheme === "light" || storedTheme === "dark") {
          theme = storedTheme;
        }
      }
    }
    var resolvedTheme = theme === "light" ? "light" : "dark";
    if (resolvedTheme === "light") {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    } else {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    }
    var head = document.head;
    if (head) {
      var svgHref = resolvedTheme === "light" ? "/brand/favicon-light.svg" : "/brand/favicon-dark.svg";
      var pngHref = resolvedTheme === "light" ? "/brand/favicon-light-32.png" : "/brand/favicon-dark-32.png";
      var svgLink = document.querySelector('link[data-app-favicon="true"]');
      if (!svgLink) {
        svgLink = document.createElement("link");
        svgLink.setAttribute("data-app-favicon", "true");
        svgLink.setAttribute("rel", "icon");
        svgLink.setAttribute("type", "image/svg+xml");
        head.appendChild(svgLink);
      }
      svgLink.setAttribute("href", svgHref);
      var pngLink = document.querySelector('link[data-app-favicon-png="true"]');
      if (!pngLink) {
        pngLink = document.createElement("link");
        pngLink.setAttribute("data-app-favicon-png", "true");
        pngLink.setAttribute("rel", "icon");
        pngLink.setAttribute("type", "image/png");
        pngLink.setAttribute("sizes", "32x32");
        head.appendChild(pngLink);
      }
      pngLink.setAttribute("href", pngHref);
    }
  } catch (_) {}
`;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  applicationName: SITE_NAME,
  title: {
    default: DEFAULT_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [
    "Component Studio",
    "React components",
    "Tailwind CSS",
    "shadcn/ui",
    "21st.dev",
    "UI sandbox",
    "AST analysis",
  ],
  robots: {
    index: true,
    follow: true,
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      {
        url: "/brand/favicon-light.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/brand/favicon-dark.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/brand/favicon-light-32.png",
        sizes: "32x32",
        type: "image/png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/brand/favicon-dark-32.png",
        sizes: "32x32",
        type: "image/png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/brand/favicon-light-16.png",
        sizes: "16x16",
        type: "image/png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/brand/favicon-dark-16.png",
        sizes: "16x16",
        type: "image/png",
        media: "(prefers-color-scheme: dark)",
      },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      {
        url: "/brand/apple-touch-icon-light.png",
        sizes: "180x180",
        type: "image/png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/brand/apple-touch-icon-dark.png",
        sizes: "180x180",
        type: "image/png",
        media: "(prefers-color-scheme: dark)",
      },
    ],
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const serverVersion = await resolveServerAppVersion();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} dark min-h-full antialiased`}
    >
      <head>
        <script
          type="text/javascript"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <link rel="preconnect" href="https://cdn.tailwindcss.com" crossOrigin="" />
        <link rel="preconnect" href="https://esm.sh" crossOrigin="" />
        <link rel="dns-prefetch" href="https://cdn.tailwindcss.com" />
        <link rel="dns-prefetch" href="https://esm.sh" />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-full bg-background text-foreground flex flex-col font-sans selection:bg-primary/20 selection:text-foreground"
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-md focus:bg-primary focus:text-primary-foreground focus:font-sans focus:text-xs focus:font-medium focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
        >
          Skip to main content
        </a>
        <AppVersionProvider version={serverVersion}>
          <TooltipProvider delayDuration={220} skipDelayDuration={350}>
            {children}
          </TooltipProvider>
          <AppUpdateNotifier currentVersion={serverVersion} />
          <Toaster position="bottom-right" closeButton />
        </AppVersionProvider>
      </body>
    </html>
  );
}
