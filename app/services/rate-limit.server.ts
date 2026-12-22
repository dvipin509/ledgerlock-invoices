export const BULK_PDF_DOCUMENT_LIMIT = 50;
export const PDF_RATE_LIMIT_PER_MINUTE = 30;
export const CREDIT_NOTE_RATE_LIMIT_PER_MINUTE = 20;

const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

export function resetRateLimits(): void {
  hits.clear();
}

export function assertRateLimit(
  shopId: string,
  kind: "pdf" | "credit_note",
  limit: number,
  now = Date.now(),
): void {
  const key = `${shopId}:${kind}`;
  const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= limit) {
    hits.set(key, recent);
    throw new Response("Too many requests", { status: 429 });
  }
  recent.push(now);
  hits.set(key, recent);
}
