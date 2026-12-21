import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { issueCreditNoteForCancellation } from "../app/services/credit-notes.server";
import { issueInvoiceForOrder } from "../app/services/invoices.server";
import { searchDocuments } from "../app/services/search.server";
import { createTestDb, resetDb, sampleOrder, seedShop, TEST_SHOP } from "./helpers";

const db = createTestDb();

describe("search and filtering", () => {
  beforeEach(async () => {
    await resetDb(db);
    const shop = await seedShop(db);
    await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    await issueInvoiceForOrder(
      db,
      TEST_SHOP,
      sampleOrder({
        id: "gid://shopify/Order/1002",
        name: "#1002",
        customerName: "Oliver Bennett",
        email: "oliver.bennett@example.com",
      }),
    );
    await issueCreditNoteForCancellation(
      db,
      TEST_SHOP,
      "gid://shopify/Order/1001",
    );
    return shop;
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it("finds documents by invoice number, order number, name, and email", async () => {
    const shop = await db.shop.findUniqueOrThrow({ where: { domain: TEST_SHOP } });
    expect((await searchDocuments(db, shop.id, { q: "INV-00001" })).some((d) => d.number === "INV-00001")).toBe(true);
    expect((await searchDocuments(db, shop.id, { q: "#1002" })).every((d) => d.orderName === "#1002")).toBe(true);
    expect((await searchDocuments(db, shop.id, { q: "1002" })).some((d) => d.orderName === "#1002")).toBe(true);
    expect((await searchDocuments(db, shop.id, { q: "Oliver" })).some((d) => d.customerName.includes("Oliver"))).toBe(true);
    expect((await searchDocuments(db, shop.id, { q: "ava.nguyen@example.com" })).length).toBeGreaterThan(0);
    expect((await searchDocuments(db, shop.id, { q: "CN-00001" }))[0]?.kind).toBe("credit_note");
  });

  it("filters invoices and credit notes", async () => {
    const shop = await db.shop.findUniqueOrThrow({ where: { domain: TEST_SHOP } });
    const invoices = await searchDocuments(db, shop.id, { filter: "invoices" });
    const notes = await searchDocuments(db, shop.id, { filter: "credit_notes" });
    expect(invoices.every((item) => item.kind === "invoice")).toBe(true);
    expect(notes.every((item) => item.kind === "credit_note")).toBe(true);
    expect(invoices).toHaveLength(2);
    expect(notes).toHaveLength(1);
  });
});
