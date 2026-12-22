import type { CreditNote, PrismaClient } from "@prisma/client";
import { snapshotHash } from "./hash";
import {
  assertRateLimit,
  CREDIT_NOTE_RATE_LIMIT_PER_MINUTE,
} from "./rate-limit.server";
import { ImmutableDocumentError, rejectInvoiceMutation } from "./immutability.server";
import { getInvoiceByOrder, parseInvoice } from "./invoices.server";
import { withShopLock } from "./lock.server";
import { allocateSequence, formatDocumentNumber } from "./numbering.server";
import {
  buildCreditNoteSnapshot,
  creditedQuantities,
} from "./snapshot.server";
import type { CreditNoteSnapshot, RefundInput } from "./types";

export type IssuedCreditNote = CreditNote & { snapshot: CreditNoteSnapshot };

export function parseCreditNote(note: CreditNote): IssuedCreditNote {
  return {
    ...note,
    snapshot: JSON.parse(note.snapshotJson) as CreditNoteSnapshot,
  };
}

async function existingCreditNotesForInvoice(
  db: PrismaClient,
  invoiceId: string,
): Promise<IssuedCreditNote[]> {
  const notes = await db.creditNote.findMany({ where: { invoiceId } });
  return notes.map(parseCreditNote);
}

export async function issueCreditNoteForRefund(
  db: PrismaClient,
  shopDomain: string,
  refund: RefundInput,
): Promise<IssuedCreditNote | null> {
  const shop = await db.shop.findUnique({ where: { domain: shopDomain } });
  if (!shop) return null;

  if (refund.id) {
    const existing = await db.creditNote.findUnique({
      where: {
        shopId_shopifyRefundId: { shopId: shop.id, shopifyRefundId: refund.id },
      },
    });
    if (existing) return parseCreditNote(existing);
  }

  const invoice = await getInvoiceByOrder(db, shop.id, refund.orderId);
  if (!invoice) return null;

  return createCreditNote(db, shop.id, invoice.id, {
    reason: "refund",
    refund,
    shopifyRefundId: refund.id,
  });
}

export async function issueCreditNoteForCancellation(
  db: PrismaClient,
  shopDomain: string,
  shopifyOrderId: string,
): Promise<IssuedCreditNote | null> {
  const shop = await db.shop.findUnique({ where: { domain: shopDomain } });
  if (!shop) return null;
  const invoice = await getInvoiceByOrder(db, shop.id, shopifyOrderId);
  if (!invoice) return null;

  const existing = await db.creditNote.findFirst({
    where: {
      shopId: shop.id,
      invoiceId: invoice.id,
      reason: "cancellation",
    },
  });
  if (existing) return parseCreditNote(existing);

  return createCreditNote(db, shop.id, invoice.id, {
    reason: "cancellation",
    shopifyRefundId: `cancel:${shopifyOrderId}`,
  });
}

export async function issueManualCreditNote(
  db: PrismaClient,
  shopDomain: string,
  invoiceId: string,
  refund?: RefundInput,
): Promise<IssuedCreditNote | null> {
  const shop = await db.shop.findUnique({ where: { domain: shopDomain } });
  if (!shop) return null;
  return createCreditNote(db, shop.id, invoiceId, {
    reason: refund ? "manual" : "cancellation",
    refund,
    shopifyRefundId: refund?.id ?? `manual:${invoiceId}:${Date.now()}`,
  });
}

async function createCreditNote(
  db: PrismaClient,
  shopId: string,
  invoiceId: string,
  args: {
    reason: CreditNoteSnapshot["reason"];
    refund?: RefundInput;
    shopifyRefundId: string | null;
  },
): Promise<IssuedCreditNote | null> {
  const created = await withShopLock(shopId, () => db.$transaction(async (tx) => {
    if (args.shopifyRefundId) {
      const duplicate = await tx.creditNote.findUnique({
        where: {
          shopId_shopifyRefundId: {
            shopId,
            shopifyRefundId: args.shopifyRefundId,
          },
        },
      });
      if (duplicate) return duplicate;
    }

    assertRateLimit(shopId, "credit_note", CREDIT_NOTE_RATE_LIMIT_PER_MINUTE);

    const invoiceRow = await tx.invoice.findFirst({
      where: { id: invoiceId, shopId },
    });
    if (!invoiceRow) return null;
    const invoice = parseInvoice(invoiceRow);
    const prior = (await tx.creditNote.findMany({ where: { invoiceId } })).map(
      parseCreditNote,
    );
    const alreadyCredited = creditedQuantities(prior);

    const remainingQty = invoice.snapshot.lineItems.reduce((sum, line) => {
      return sum + Math.max(0, line.quantity - (alreadyCredited.get(line.lineItemId) ?? 0));
    }, 0);
    if (remainingQty <= 0 && args.reason !== "refund") {
      return prior[0] ? await tx.creditNote.findUnique({ where: { id: prior[0].id } }) : null;
    }

    const sequence = await allocateSequence(tx, shopId, "CREDIT_NOTE");
    const shop = await tx.shop.findUniqueOrThrow({ where: { id: shopId } });
    const number = formatDocumentNumber(
      shop.creditNotePrefix,
      sequence,
      shop.numberPadding,
    );
    const issuedAt = new Date();
    const snapshot = buildCreditNoteSnapshot({
      number,
      issuedAt,
      invoice: invoice.snapshot,
      invoiceId: invoice.id,
      reason: args.reason,
      refund: args.refund,
      alreadyCredited,
    });

    if (snapshot.lineItems.length === 0 && snapshot.totalCents === 0) {
      return null;
    }

    const snapshotJson = JSON.stringify(snapshot);
    return tx.creditNote.create({
      data: {
        shopId,
        invoiceId: invoice.id,
        number,
        sequence,
        originalInvoiceNumber: invoice.number,
        shopifyOrderId: invoice.shopifyOrderId,
        shopifyOrderName: invoice.shopifyOrderName,
        shopifyRefundId: args.shopifyRefundId,
        reason: args.reason,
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
  }));

  return created ? parseCreditNote(created) : null;
}

export async function getCreditNote(
  db: PrismaClient,
  shopId: string,
  creditNoteId: string,
): Promise<IssuedCreditNote | null> {
  const note = await db.creditNote.findFirst({
    where: { id: creditNoteId, shopId },
  });
  return note ? parseCreditNote(note) : null;
}

export async function updateCreditNoteSnapshot(): Promise<never> {
  rejectInvoiceMutation();
}

export async function deleteCreditNote(): Promise<never> {
  throw new ImmutableDocumentError("Issued credit notes cannot be deleted.");
}

export { existingCreditNotesForInvoice };
