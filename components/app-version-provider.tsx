"use client";

import React, { createContext, useContext } from "react";
import { APP_VERSION, APP_VERSION_LABEL } from "@/lib/app-version";
import { formatVersionLabel } from "@/lib/version-check";

const AppVersionContext = createContext<string>(APP_VERSION);

/**
 * Provides the live server-resolved app version to client components so
 * badges and update checks stay accurate across dev hot-reloads and refreshes.
 */
export function AppVersionProvider({
  version,
  children,
}: {
  version: string;
  children: React.ReactNode;
}) {
  return (
    <AppVersionContext.Provider value={version || APP_VERSION}>
      {children}
    </AppVersionContext.Provider>
  );
}

export function useAppVersion(): string {
  return useContext(AppVersionContext) || APP_VERSION;
}

export function useAppVersionLabel(): string {
  const version = useAppVersion();
  if (!version) return APP_VERSION_LABEL;
  return formatVersionLabel(version);
}
