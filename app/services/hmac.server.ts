import { createHmac, timingSafeEqual } from "node:crypto";

export function computeShopifyHmac(rawBody: string | Buffer, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("base64");
}

export function verifyShopifyHmac(
  rawBody: string | Buffer,
  hmacHeader: string | null | undefined,
  secret: string | null | undefined,
): boolean {
  if (!secret) {
    return false;
  }
  if (!hmacHeader) {
    return false;
  }
  const digest = computeShopifyHmac(rawBody, secret);
  const digestBuffer = Buffer.from(digest, "utf8");
  const headerBuffer = Buffer.from(hmacHeader, "utf8");
  if (digestBuffer.length !== headerBuffer.length) {
    return false;
  }
  return timingSafeEqual(digestBuffer, headerBuffer);
}

export function webhookUnauthorizedResponse(): Response {
  return new Response("Unauthorized", { status: 401 });
}
