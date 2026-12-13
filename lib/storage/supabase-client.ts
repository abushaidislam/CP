import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface SupabaseConfigStatus {
  hasUrl: boolean;
  hasPublishableKey: boolean;
  hasSecretKey: boolean;
  isServerStorageReady: boolean;
  url?: string;
}

/**
 * Resolves the Supabase project URL from standard Next.js or server env vars.
 */
export function getSupabaseUrl(): string | undefined {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim();
  return url || undefined;
}

/**
 * Resolves the server-only Supabase secret/service-role key.
 * Never expose this value to browser bundles or NEXT_PUBLIC_ variables.
 */
export function getSupabaseSecretKey(): string | undefined {
  const key =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key || undefined;
}

/**
 * Resolves the client-safe Supabase publishable/anon key.
 */
export function getSupabasePublishableKey(): string | undefined {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return key || undefined;
}

/**
 * Reports whether Supabase URL and server secret key are configured.
 */
export function getSupabaseConfigStatus(): SupabaseConfigStatus {
  const url = getSupabaseUrl();
  const hasUrl = Boolean(url);
  const hasPublishableKey = Boolean(getSupabasePublishableKey());
  const hasSecretKey = Boolean(getSupabaseSecretKey());
  return {
    hasUrl,
    hasPublishableKey,
    hasSecretKey,
    isServerStorageReady: hasUrl && hasSecretKey,
    ...(url ? { url } : {}),
  };
}

export function isSupabaseStorageConfigured(): boolean {
  return getSupabaseConfigStatus().isServerStorageReady;
}

let cachedAdminClient: {
  url: string;
  key: string;
  client: SupabaseClient;
} | null = null;

/**
 * Creates or returns a cached stateless Supabase admin client for server-side
 * Route Handlers and Cloudflare Workers (`nodejs_compat`, no session persistence).
 */
export function getSupabaseAdminClient(): SupabaseClient {
  const url = getSupabaseUrl();
  const secretKey = getSupabaseSecretKey();

  if (!url) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) for Supabase Storage."
    );
  }
  if (!secretKey) {
    throw new Error(
      "Missing SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) for server-side Supabase Storage."
    );
  }

  if (
    cachedAdminClient &&
    cachedAdminClient.url === url &&
    cachedAdminClient.key === secretKey
  ) {
    return cachedAdminClient.client;
  }

  const client = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  cachedAdminClient = { url, key: secretKey, client };
  return client;
}
