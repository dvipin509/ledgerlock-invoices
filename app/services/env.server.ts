const PLACEHOLDER_API_KEY = "ledgerlock-unconfigured";
const PLACEHOLDER_API_SECRET = "ledgerlock-unconfigured-secret";
const DEFAULT_SCOPES = ["read_orders", "read_customers"];

export function shopifyApiKey(): string {
  return process.env.SHOPIFY_API_KEY?.trim() || PLACEHOLDER_API_KEY;
}

export function shopifyApiSecret(): string {
  return process.env.SHOPIFY_API_SECRET?.trim() || PLACEHOLDER_API_SECRET;
}

export function shopifyConfigured(): boolean {
  const key = process.env.SHOPIFY_API_KEY?.trim() ?? "";
  const secret = process.env.SHOPIFY_API_SECRET?.trim() ?? "";
  return key !== "" && secret !== "" && key !== PLACEHOLDER_API_KEY;
}

export function shopifyScopes(): string[] {
  const raw = process.env.SCOPES?.trim();
  if (!raw) return [...DEFAULT_SCOPES];
  const scopes = raw
    .split(",")
    .map((scope) => scope.trim())
    .filter(Boolean);
  return scopes.length > 0 ? scopes : [...DEFAULT_SCOPES];
}

export function configuredAppUrl(): string | null {
  const raw = process.env.SHOPIFY_APP_URL?.trim() ?? "";
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

export function bootAppUrl(): string {
  const configured = configuredAppUrl();
  if (configured) return configured;
  const port = process.env.PORT?.trim() || "3000";
  return `http://127.0.0.1:${port}`;
}

export function requestOrigin(request: Request): string | null {
  const originHeader = request.headers.get("origin")?.trim();
  const fromOrigin = httpOrigin(originHeader);
  if (fromOrigin) return fromOrigin;

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  if (forwardedHost) {
    const proto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    const fromForwarded = httpOrigin(`${proto}://${forwardedHost}`);
    if (fromForwarded) return fromForwarded;
  }

  try {
    return new URL(request.url).origin;
  } catch {
    return null;
  }
}

export function resolveAppUrl(request?: Request): string {
  const configured = configuredAppUrl();
  if (configured) return configured;
  if (request) {
    const origin = requestOrigin(request);
    if (origin) return origin;
  }
  return bootAppUrl();
}

export function isPostgresUrl(url: string): boolean {
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL?.trim() ?? "";
  if (isPostgresUrl(raw)) return raw;

  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  const building =
    process.env.npm_lifecycle_event === "build" ||
    process.env.npm_lifecycle_event === "prisma";
  if (published && !building) {
    throw new Error(
      "DATABASE_URL must be a Postgres connection string on the published host",
    );
  }

  return (
    process.env.LEDGERLOCK_LOCAL_DATABASE_URL?.trim() ||
    "postgresql://ledgerlock@127.0.0.1:5432/ledgerlock"
  );
}

function httpOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}
