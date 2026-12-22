import { describe, expect, it } from "vitest";
import {
  bootAppUrl,
  requestOrigin,
  resolveAppUrl,
  resolveDatabaseUrl,
  shopifyApiKey,
  shopifyApiSecret,
  shopifyConfigured,
  shopifyScopes,
} from "../app/services/env.server";

describe("hosted boot configuration", () => {
  it("fails closed when Shopify credentials are unset", () => {
    const previousKey = process.env.SHOPIFY_API_KEY;
    const previousSecret = process.env.SHOPIFY_API_SECRET;
    const previousScopes = process.env.SCOPES;
    delete process.env.SHOPIFY_API_KEY;
    delete process.env.SHOPIFY_API_SECRET;
    delete process.env.SCOPES;

    expect(shopifyConfigured()).toBe(false);
    expect(shopifyApiKey()).toBe("");
    expect(shopifyApiSecret()).toBe("");
    expect(shopifyScopes()).toEqual(["read_orders", "read_customers"]);

    process.env.SHOPIFY_API_KEY = previousKey;
    process.env.SHOPIFY_API_SECRET = previousSecret;
    process.env.SCOPES = previousScopes;
  });

  it("falls back to the request origin when SHOPIFY_APP_URL is unset", () => {
    const previous = process.env.SHOPIFY_APP_URL;
    delete process.env.SHOPIFY_APP_URL;

    const request = new Request("https://ledgerlock.example/app", {
      headers: { origin: "https://ledgerlock.example" },
    });
    expect(resolveAppUrl(request)).toBe("https://ledgerlock.example");
    expect(requestOrigin(request)).toBe("https://ledgerlock.example");
    expect(bootAppUrl()).toMatch(/^http:\/\/127\.0\.0\.1:/);

    process.env.SHOPIFY_APP_URL = previous;
  });

  it("ignores a SQLite DATABASE_URL outside the published host", () => {
    const previousUrl = process.env.DATABASE_URL;
    const previousApp = process.env.CURSOR_APP_ID;
    process.env.DATABASE_URL = "file:dev.sqlite";
    delete process.env.CURSOR_APP_ID;

    expect(resolveDatabaseUrl()).toBe(
      "postgresql://ledgerlock@127.0.0.1:5432/ledgerlock",
    );

    process.env.DATABASE_URL = previousUrl;
    if (previousApp === undefined) delete process.env.CURSOR_APP_ID;
    else process.env.CURSOR_APP_ID = previousApp;
  });
});
