import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { AppContext } from "../app/lib/context.server";
import {
  bulkPdfResponse,
  csvResponse,
  pdfResponse,
} from "../app/lib/documents.server";
import { issueInvoiceForOrder } from "../app/services/invoices.server";
import { resetRateLimits } from "../app/services/rate-limit.server";
import { createTestDb, resetDb, sampleOrder, seedShop, TEST_SHOP } from "./helpers";

const db = createTestDb();

async function testContext(): Promise<AppContext> {
  const shop = await db.shop.findUniqueOrThrow({ where: { domain: TEST_SHOP } });
  return {
    db,
    shopDomain: TEST_SHOP,
    shopId: shop.id,
    demo: false,
    admin: null,
  };
}

describe("document export responses", () => {
  beforeEach(async () => {
    resetRateLimits();
    await resetDb(db);
    await seedShop(db);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it("returns 404 with no-store when CSV or bulk PDF has 0 documents", async () => {
    const ctx = await testContext();
    const request = new Request("https://ledgerlock.test/app/export/csv");
    const csv = await csvResponse(ctx, request);
    const pdf = await bulkPdfResponse(
      ctx,
      new Request("https://ledgerlock.test/app/export/pdf"),
    );

    expect(csv.status).toBe(404);
    expect(csv.headers.get("Cache-Control")).toBe("no-store");
    expect(await csv.text()).toContain("No documents match this export.");
    expect(pdf.status).toBe(404);
    expect(pdf.headers.get("Cache-Control")).toBe("no-store");
  });

  it("returns download headers for CSV, bulk PDF, and a single PDF", async () => {
    const issued = await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const ctx = await testContext();

    const csv = await csvResponse(
      ctx,
      new Request("https://ledgerlock.test/app/export/csv"),
    );
    expect(csv.status).toBe(200);
    expect(csv.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(csv.headers.get("Content-Disposition")).toBe(
      'attachment; filename="ledgerlock-xero.csv"',
    );
    expect(csv.headers.get("Cache-Control")).toBe("no-store");
    expect(await csv.text()).toContain(issued.number);

    const zip = await bulkPdfResponse(
      ctx,
      new Request("https://ledgerlock.test/app/export/pdf"),
    );
    expect(zip.status).toBe(200);
    expect(zip.headers.get("Content-Type")).toBe("application/zip");
    expect(zip.headers.get("Content-Disposition")).toBe(
      'attachment; filename="ledgerlock-documents.zip"',
    );
    expect(zip.headers.get("Cache-Control")).toBe("no-store");
    expect((await zip.arrayBuffer()).byteLength).toBeGreaterThan(0);

    const pdf = await pdfResponse(ctx, "invoice", issued.id);
    expect(pdf.status).toBe(200);
    expect(pdf.headers.get("Content-Type")).toBe("application/pdf");
    expect(pdf.headers.get("Content-Disposition")).toBe(
      `attachment; filename="${issued.number}.pdf"`,
    );
    expect(pdf.headers.get("Cache-Control")).toBe("no-store");
  });
});
