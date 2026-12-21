import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  issueCreditNoteForCancellation,
  issueCreditNoteForRefund,
} from "../app/services/credit-notes.server";
import { issueInvoiceForOrder } from "../app/services/invoices.server";
import { createTestDb, resetDb, sampleOrder, seedShop, TEST_SHOP } from "./helpers";

const db = createTestDb();

describe("automatic credit notes", () => {
  beforeEach(async () => {
    await resetDb(db);
    await seedShop(db);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it("reverses GST on a full cancellation credit note", async () => {
    const invoice = await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const note = await issueCreditNoteForCancellation(
      db,
      TEST_SHOP,
      invoice.shopifyOrderId,
    );
    expect(note).not.toBeNull();
    expect(note?.originalInvoiceNumber).toBe(invoice.number);
    expect(note?.snapshot.taxCents).toBe(invoice.snapshot.taxCents);
    expect(note?.snapshot.totalCents).toBe(invoice.snapshot.totalCents);
    expect(note?.snapshot.lineItems[0]?.quantity).toBe(2);
  });

  it("credits only the refunded quantity and tax on a partial refund", async () => {
    await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const note = await issueCreditNoteForRefund(db, TEST_SHOP, {
      id: "gid://shopify/Refund/55",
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
    expect(note?.snapshot.lineItems).toHaveLength(1);
    expect(note?.snapshot.lineItems[0]?.quantity).toBe(1);
    expect(note?.snapshot.taxCents).toBe(773);
    expect(note?.snapshot.originalInvoiceNumber).toBe("INV-00001");
  });

  it("handles UK VAT exclusive partial refunds", async () => {
    await issueInvoiceForOrder(
      db,
      TEST_SHOP,
      sampleOrder({
        id: "gid://shopify/Order/1002",
        name: "#1002",
        currency: "GBP",
        taxesIncluded: false,
        totalTax: "20.99",
        totalPrice: "125.94",
        subtotalPrice: "100.00",
        shippingAmount: "4.95",
        shippingTaxLines: [{ title: "VAT", rate: 0.2, amount: "0.99" }],
        taxLines: [{ title: "VAT", rate: 0.2, amount: "20.99" }],
        lineItems: [
          {
            id: "gid://shopify/LineItem/10021",
            title: "Ceramic pour-over set",
            quantity: 1,
            unitPrice: "100.00",
            taxLines: [{ title: "VAT", rate: 0.2, amount: "20.00" }],
          },
        ],
      }),
    );

    const note = await issueCreditNoteForRefund(db, TEST_SHOP, {
      id: "gid://shopify/Refund/77",
      orderId: "gid://shopify/Order/1002",
      refundLineItems: [
        {
          lineItemId: "gid://shopify/LineItem/10021",
          quantity: 1,
          subtotal: "100.00",
          totalTax: "20.00",
        },
      ],
    });
    expect(note?.snapshot.taxCents).toBe(2000);
    expect(note?.snapshot.lineItems[0]?.taxTitle).toBe("VAT");
  });

  it("is idempotent for duplicate refund webhook deliveries", async () => {
    await issueInvoiceForOrder(db, TEST_SHOP, sampleOrder());
    const refund = {
      id: "gid://shopify/Refund/55",
      orderId: "gid://shopify/Order/1001",
      refundLineItems: [
        {
          lineItemId: "gid://shopify/LineItem/10011",
          quantity: 1,
          subtotal: "85.00",
          totalTax: "7.73",
        },
      ],
    };
    const first = await issueCreditNoteForRefund(db, TEST_SHOP, refund);
    const second = await issueCreditNoteForRefund(db, TEST_SHOP, refund);
    expect(second?.id).toBe(first?.id);
    expect(await db.creditNote.count()).toBe(1);
  });
});
