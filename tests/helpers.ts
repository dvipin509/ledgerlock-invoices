import { PrismaClient } from "@prisma/client";
import { ensureShop } from "../app/services/shop.server";
import type { OrderInput } from "../app/services/types";

export const TEST_SHOP = "ledgerlock-test.myshopify.com";

export function createTestDb() {
  return new PrismaClient({
    datasources: {
      db: {
        url:
          process.env.DATABASE_URL ||
          "postgresql://ledgerlock@127.0.0.1:5432/ledgerlock_test",
      },
    },
  });
}

export async function resetDb(db: PrismaClient) {
  await db.creditNote.deleteMany();
  await db.invoice.deleteMany();
  await db.numberSequence.deleteMany();
  await db.gdprRequest.deleteMany();
  await db.processedWebhook.deleteMany();
  await db.session.deleteMany();
  await db.shop.deleteMany();
}

export async function seedShop(db: PrismaClient) {
  return ensureShop(db, TEST_SHOP, {
    legalName: "Test Merchant Pty Ltd",
    taxId: "12 345 678 901",
    taxIdLabel: "ABN",
    country: "Australia",
    invoicePrefix: "INV-",
    creditNotePrefix: "CN-",
    invoiceNextNumber: 1,
    creditNoteNextNumber: 1,
  });
}

export function sampleOrder(overrides: Partial<OrderInput> = {}): OrderInput {
  return {
    id: "gid://shopify/Order/1001",
    name: "#1001",
    processedAt: "2026-12-01T00:00:00.000Z",
    currency: "AUD",
    taxesIncluded: true,
    email: "ava.nguyen@example.com",
    customerName: "Ava Nguyen",
    billingAddress: {
      name: "Ava Nguyen",
      address1: "18 Market Street",
      city: "Sydney",
      zip: "2000",
      country: "Australia",
    },
    shippingAddress: {
      name: "Ava Nguyen",
      address1: "18 Market Street",
      city: "Sydney",
      zip: "2000",
      country: "Australia",
    },
    shippingAmount: "11.00",
    shippingTaxLines: [{ title: "GST", rate: 0.1, amount: "1.00" }],
    totalTax: "16.45",
    totalPrice: "181.00",
    subtotalPrice: "164.55",
    taxLines: [{ title: "GST", rate: 0.1, amount: "16.45" }],
    lineItems: [
      {
        id: "gid://shopify/LineItem/10011",
        title: "Linen apron",
        sku: "APR-LIN",
        quantity: 2,
        unitPrice: "85.00",
        taxLines: [{ title: "GST", rate: 0.1, amount: "15.45" }],
      },
    ],
    ...overrides,
  };
}
