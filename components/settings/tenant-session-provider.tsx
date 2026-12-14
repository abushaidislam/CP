"use client";

import React, { createContext, useContext, useState } from "react";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { useTenantSession } from "@/lib/hooks/use-tenant-session";

export type TenantSessionContextValue = ReturnType<typeof useTenantSession> & {
  openAuth: () => void;
};

const TenantSessionContext = createContext<TenantSessionContextValue | null>(
  null
);

/**
 * Provides shared multi-tenant session state and auth dialog trigger across all
 * dedicated settings portal routes.
 */
export function TenantSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = useTenantSession();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <TenantSessionContext.Provider
      value={{
        ...session,
        openAuth: () => setAuthOpen(true),
      }}
    >
      {children}
      <AuthDialog
        open={authOpen}
        onOpenChange={setAuthOpen}
        onAuthenticated={session.refresh}
      />
    </TenantSessionContext.Provider>
  );
}

/**
 * Reads the shared multi-tenant session context inside `/settings/*` routes.
 */
export function useSettingsTenant(): TenantSessionContextValue {
  const ctx = useContext(TenantSessionContext);
  if (!ctx) {
    throw new Error(
      "useSettingsTenant must be used within a TenantSessionProvider."
    );
  }
  return ctx;
}
