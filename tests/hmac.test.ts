import { describe, expect, it } from "vitest";
import {
  computeShopifyHmac,
  verifyShopifyHmac,
} from "../app/services/hmac.server";
import { claimWebhookId } from "../app/services/webhooks.server";
import { createTestDb, resetDb } from "./helpers";

describe("webhook HMAC verification", () => {
  it("accepts a valid Shopify HMAC and rejects tampering", () => {
    const body = JSON.stringify({ id: 1001, name: "#1001" });
    const secret = "test-secret";
    const hmac = computeShopifyHmac(body, secret);
    expect(verifyShopifyHmac(body, hmac, secret)).toBe(true);
    expect(verifyShopifyHmac(body + " ", hmac, secret)).toBe(false);
    expect(verifyShopifyHmac(body, "aaaa", secret)).toBe(false);
    expect(verifyShopifyHmac(body, hmac, "")).toBe(false);
    expect(verifyShopifyHmac(body, null, secret)).toBe(false);
  });
});

describe("webhook idempotency", () => {
  it("claims a webhook id only once", async () => {
    const db = createTestDb();
    await resetDb(db);
    const first = await claimWebhookId(db, "wh_1", "shop.myshopify.com", "orders/paid");
    const second = await claimWebhookId(db, "wh_1", "shop.myshopify.com", "orders/paid");
    expect(first).toBe(true);
    expect(second).toBe(false);
    await db.$disconnect();
  });
});
