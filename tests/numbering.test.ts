import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { issueInvoiceForOrder } from "../app/services/invoices.server";
import { issueCreditNoteForCancellation } from "../app/services/credit-notes.server";
import { createTestDb, resetDb, sampleOrder, seedShop, TEST_SHOP } from "./helpers";

const db = createTestDb();

describe("sequential numbering", () => {
  beforeEach(async () => {
    await resetDb(db);
    await seedShop(db);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it("issues gapless sequential invoice numbers per shop", async () => {
    const first = await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const second = await issueInvoiceForOrder(
      db,
      TEST_SHOP,
      sampleOrder({ id: "gid://shopify/Order/1002", name: "#1002" }),
    );
    const third = await issueInvoiceForOrder(
      db,
      TEST_SHOP,
      sampleOrder({ id: "gid://shopify/Order/1003", name: "#1003" }),
    );

    expect(first.number).toBe("INV-00001");
    expect(second.number).toBe("INV-00002");
    expect(third.number).toBe("INV-00003");
  });

  it("does not allocate a second number for the same order", async () => {
    const first = await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const again = await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    expect(again.id).toBe(first.id);
    expect(again.number).toBe("INV-00001");
    const count = await db.invoice.count();
    expect(count).toBe(1);
  });

  it("keeps concurrent paid orders unique and sequential", async () => {
    const orders = Array.from({ length: 8 }, (_, index) =>
      sampleOrder({
        id: `gid://shopify/Order/${2000 + index}`,
        name: `#${2000 + index}`,
      }),
    );
    const issued = await Promise.all(
      orders.map((order) => issueInvoiceForOrder(db, TEST_SHOP, order)),
    );
    const numbers = issued.map((invoice) => invoice.number).sort();
    expect(new Set(numbers).size).toBe(8);
    expect(numbers).toEqual([
      "INV-00001",
      "INV-00002",
      "INV-00003",
      "INV-00004",
      "INV-00005",
      "INV-00006",
      "INV-00007",
      "INV-00008",
    ]);
  });

  it("numbers credit notes on their own sequence", async () => {
    await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const note = await issueCreditNoteForCancellation(
      db,
      TEST_SHOP,
      "gid://shopify/Order/1001",
    );
    expect(note?.number).toBe("CN-00001");
  });
});
