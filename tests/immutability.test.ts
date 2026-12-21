import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { issueCreditNoteForCancellation, issueCreditNoteForRefund } from "../app/services/credit-notes.server";
import {
  invoiceFingerprint,
  issueInvoiceForOrder,
} from "../app/services/invoices.server";
import { createTestDb, resetDb, sampleOrder, seedShop, TEST_SHOP } from "./helpers";

const db = createTestDb();

describe("invoice immutability", () => {
  beforeEach(async () => {
    await resetDb(db);
    await seedShop(db);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it("leaves the original invoice byte-for-byte intact after cancellation", async () => {
    const issued = await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const before = await db.invoice.findUniqueOrThrow({ where: { id: issued.id } });
    const fingerprint = invoiceFingerprint(before);

    await issueCreditNoteForCancellation(
      db,
      TEST_SHOP,
      "gid://shopify/Order/1001",
    );

    const after = await db.invoice.findUniqueOrThrow({ where: { id: issued.id } });
    expect(invoiceFingerprint(after)).toBe(fingerprint);
    expect(after.snapshotJson).toBe(before.snapshotJson);
    expect(after.snapshotHash).toBe(before.snapshotHash);
  });

  it("leaves the original invoice byte-for-byte intact after a partial refund", async () => {
    const issued = await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const before = await db.invoice.findUniqueOrThrow({ where: { id: issued.id } });

    await issueCreditNoteForRefund(db, TEST_SHOP, {
      id: "gid://shopify/Refund/1",
      orderId: "gid://shopify/Order/1001",
      refundLineItems: [
        {
          lineItemId: "gid://shopify/LineItem/10011",
          quantity: 1,
          subtotal: "85.00",
          totalTax: "7.73",
        },
      ],
    });

    const after = await db.invoice.findUniqueOrThrow({ where: { id: issued.id } });
    expect(after.snapshotJson).toBe(before.snapshotJson);
    expect(after.snapshotHash).toBe(before.snapshotHash);
    expect(after.number).toBe(before.number);
    expect(after.totalCents).toBe(before.totalCents);
  });

  it("rejects database updates to an issued invoice snapshot", async () => {
    const issued = await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    await expect(
      db.invoice.update({
        where: { id: issued.id },
        data: { snapshotJson: '{"tampered":true}' },
      }),
    ).rejects.toThrow();
  });
});
