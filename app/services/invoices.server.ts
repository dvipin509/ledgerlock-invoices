import type { Invoice, PrismaClient } from "@prisma/client";
import { snapshotHash } from "./hash";
import { ImmutableDocumentError, rejectInvoiceMutation } from "./immutability.server";
import { withShopLock } from "./lock.server";
import { allocateSequence, formatDocumentNumber } from "./numbering.server";
import { brandingFromShop, ensureShop } from "./shop.server";
import { buildInvoiceSnapshot } from "./snapshot.server";
import type { InvoiceSnapshot, OrderInput } from "./types";

export type IssuedInvoice = Invoice & { snapshot: InvoiceSnapshot };

export function parseInvoice(invoice: Invoice): IssuedInvoice {
  return {
    ...invoice,
    snapshot: JSON.parse(invoice.snapshotJson) as InvoiceSnapshot,
  };
}

export async function issueInvoiceForOrder(
  db: PrismaClient,
  shopDomain: string,
  order: OrderInput,
  issuedAt = new Date(),
): Promise<IssuedInvoice> {
  const shop = await ensureShop(db, shopDomain);

  return withShopLock(shop.id, async () => {
  const existing = await db.invoice.findUnique({
    where: {
      shopId_shopifyOrderId: { shopId: shop.id, shopifyOrderId: order.id },
    },
  });
  if (existing) {
    return parseInvoice(existing);
  }

  try {
    const created = await db.$transaction(async (tx) => {
      const raced = await tx.invoice.findUnique({
        where: {
          shopId_shopifyOrderId: { shopId: shop.id, shopifyOrderId: order.id },
        },
      });
      if (raced) return raced;

      const sequence = await allocateSequence(tx, shop.id, "INVOICE");
      const freshShop = await tx.shop.findUniqueOrThrow({ where: { id: shop.id } });
      const number = formatDocumentNumber(
        freshShop.invoicePrefix,
        sequence,
        freshShop.numberPadding,
      );
      const snapshot = buildInvoiceSnapshot({
        number,
        issuedAt,
        branding: brandingFromShop(freshShop),
        order,
      });
      const snapshotJson = JSON.stringify(snapshot);
      return tx.invoice.create({
        data: {
          shopId: shop.id,
          number,
          sequence,
          shopifyOrderId: order.id,
          shopifyOrderName: order.name,
          customerName: snapshot.customerName,
          customerEmail: snapshot.customerEmail,
          currency: snapshot.currency,
          totalCents: snapshot.totalCents,
          taxCents: snapshot.taxCents,
          issuedAt,
          snapshotJson,
          snapshotHash: snapshotHash(snapshot),
        },
      });
    });
    return parseInvoice(created);
  } catch (error) {
    const existingAfterRace = await db.invoice.findUnique({
      where: {
        shopId_shopifyOrderId: { shopId: shop.id, shopifyOrderId: order.id },
      },
    });
    if (existingAfterRace) return parseInvoice(existingAfterRace);
    throw error;
  }
  });
}

export async function getInvoice(
  db: PrismaClient,
  shopId: string,
  invoiceId: string,
): Promise<IssuedInvoice | null> {
  const invoice = await db.invoice.findFirst({
    where: { id: invoiceId, shopId },
  });
  return invoice ? parseInvoice(invoice) : null;
}

export async function getInvoiceByOrder(
  db: PrismaClient,
  shopId: string,
  shopifyOrderId: string,
): Promise<IssuedInvoice | null> {
  const invoice = await db.invoice.findUnique({
    where: { shopId_shopifyOrderId: { shopId, shopifyOrderId } },
  });
  return invoice ? parseInvoice(invoice) : null;
}

export async function updateInvoiceSnapshot(): Promise<never> {
  rejectInvoiceMutation();
}

export async function deleteInvoice(): Promise<never> {
  throw new ImmutableDocumentError(
    "Issued invoices cannot be deleted when an order is edited, refunded, or cancelled.",
  );
}

export function invoiceFingerprint(invoice: Invoice): string {
  return JSON.stringify({
    id: invoice.id,
    number: invoice.number,
    sequence: invoice.sequence,
    snapshotJson: invoice.snapshotJson,
    snapshotHash: invoice.snapshotHash,
    issuedAt: invoice.issuedAt.toISOString(),
    totalCents: invoice.totalCents,
    taxCents: invoice.taxCents,
    shopifyOrderId: invoice.shopifyOrderId,
  });
}
