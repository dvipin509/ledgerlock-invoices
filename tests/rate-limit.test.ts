import { afterEach, describe, expect, it } from "vitest";
import {
  assertRateLimit,
  BULK_PDF_DOCUMENT_LIMIT,
  resetRateLimits,
} from "../app/services/rate-limit.server";

describe("document generation limits", () => {
  afterEach(() => {
    resetRateLimits();
  });

  it("caps bulk PDF exports at 50 documents", () => {
    expect(BULK_PDF_DOCUMENT_LIMIT).toBe(50);
  });

  it("rejects PDF generation after the per-shop minute limit", () => {
    for (let i = 0; i < 2; i += 1) {
      assertRateLimit("shop-1", "pdf", 2, 1_000);
    }
    expect(() => assertRateLimit("shop-1", "pdf", 2, 1_500)).toThrow(Response);
  });

  it("rejects credit-note creation after the per-shop minute limit", () => {
    assertRateLimit("shop-1", "credit_note", 1, 2_000);
    try {
      assertRateLimit("shop-1", "credit_note", 1, 2_100);
      throw new Error("expected rate limit");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      expect((error as Response).status).toBe(429);
    }
  });
});
