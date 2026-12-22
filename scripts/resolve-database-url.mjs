export function isPostgresUrl(url) {
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function resolveDatabaseUrl({ test = false } = {}) {
  const raw = (process.env.DATABASE_URL || "").trim();
  if (isPostgresUrl(raw)) return raw;

  const published = (process.env.CURSOR_APP_ID || "").trim() !== "";
  if (published) {
    throw new Error("DATABASE_URL must be a Postgres connection string");
  }

  if (test) {
    return (
      process.env.LEDGERLOCK_TEST_DATABASE_URL?.trim() ||
      "postgresql://ledgerlock@127.0.0.1:5432/ledgerlock_test"
    );
  }

  return (
    process.env.LEDGERLOCK_LOCAL_DATABASE_URL?.trim() ||
    "postgresql://ledgerlock@127.0.0.1:5432/ledgerlock"
  );
}
