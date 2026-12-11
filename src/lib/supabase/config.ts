const PLACEHOLDER_URLS = new Set([
  "https://your-project-ref.supabase.co",
  "http://your-project-ref.supabase.co",
]);

const PLACEHOLDER_KEYS = new Set([
  "your-supabase-anon-key",
  "your-supabase-publishable-key",
  "your-supabase-service-role-key",
  "your-supabase-secret-key",
]);

export function getSupabaseUrl(): string | null {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!value || PLACEHOLDER_URLS.has(value)) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return value;
  } catch {
    return null;
  }
}

export function getSupabaseAnonKey(): string | null {
  const value =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!value || PLACEHOLDER_KEYS.has(value)) return null;
  return value;
}

export function getSupabaseServiceRoleKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("Service role key must never be accessed on the client.");
  }
  const value =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();
  if (!value || PLACEHOLDER_KEYS.has(value)) return null;
  return value;
}

export function getSupabaseDatabaseUrl(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("Database connection string must never be accessed on the client.");
  }
  const value = process.env.DATABASE_URL?.trim();
  if (!value || value.includes("[YOUR-DATABASE-PASSWORD]")) return null;
  if (!value.startsWith("postgresql://") && !value.startsWith("postgres://")) {
    return null;
  }
  return value;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function hasServiceRoleKey(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}

export function getSiteUrl(overrideCanonical?: string | null): string {
  const candidate =
    overrideCanonical?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
    "http://localhost:3000";

  try {
    const url = new URL(candidate);
    return url.origin;
  } catch {
    return "http://localhost:3000";
  }
}
