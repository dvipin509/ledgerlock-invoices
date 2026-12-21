import type { PrismaClient, Shop } from "@prisma/client";
import { brandingFromShop } from "./branding";

export { brandingFromShop };

const TRIAL_DAYS = 14;

export function trialEndFrom(start: Date): Date {
  return new Date(start.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
}

export async function ensureShop(
  db: PrismaClient,
  domain: string,
  defaults?: Partial<Shop>,
): Promise<Shop> {
  const existing = await db.shop.findUnique({ where: { domain } });
  if (existing) return existing;

  const now = new Date();
  return db.shop.create({
    data: {
      id: domain,
      domain,
      trialStartedAt: now,
      trialEndsAt: trialEndFrom(now),
      planHandle: "trial",
      planStatus: "trial",
      ...defaults,
    },
  });
}

export type ShopSettingsInput = {
  invoicePrefix?: string;
  creditNotePrefix?: string;
  invoiceNextNumber?: number;
  creditNoteNextNumber?: number;
  numberPadding?: number;
  legalName?: string;
  taxIdLabel?: string;
  taxId?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  region?: string;
  postcode?: string;
  country?: string;
  logoUrl?: string;
  accentColor?: string;
  taxLabel?: string;
  footerNote?: string;
  paymentNote?: string;
  paperSize?: string;
};

export async function updateShopSettings(
  db: PrismaClient,
  shopId: string,
  input: ShopSettingsInput,
): Promise<Shop> {
  const shop = await db.shop.findUniqueOrThrow({ where: { id: shopId } });
  const invoiceIssued = await db.invoice.count({ where: { shopId } });
  const creditIssued = await db.creditNote.count({ where: { shopId } });

  const data: ShopSettingsInput = { ...input };

  if (invoiceIssued > 0) {
    delete data.invoiceNextNumber;
    delete data.invoicePrefix;
  }
  if (creditIssued > 0) {
    delete data.creditNoteNextNumber;
    delete data.creditNotePrefix;
  }

  if (data.invoiceNextNumber !== undefined) {
    data.invoiceNextNumber = Math.max(1, Math.floor(data.invoiceNextNumber));
  }
  if (data.creditNoteNextNumber !== undefined) {
    data.creditNoteNextNumber = Math.max(1, Math.floor(data.creditNoteNextNumber));
  }

  const updated = await db.shop.update({
    where: { id: shop.id },
    data,
  });

  if (data.invoiceNextNumber !== undefined) {
    await db.numberSequence.upsert({
      where: { shopId_kind: { shopId, kind: "INVOICE" } },
      create: { shopId, kind: "INVOICE", nextNumber: data.invoiceNextNumber },
      update: { nextNumber: data.invoiceNextNumber },
    });
  }
  if (data.creditNoteNextNumber !== undefined) {
    await db.numberSequence.upsert({
      where: { shopId_kind: { shopId, kind: "CREDIT_NOTE" } },
      create: {
        shopId,
        kind: "CREDIT_NOTE",
        nextNumber: data.creditNoteNextNumber,
      },
      update: { nextNumber: data.creditNoteNextNumber },
    });
  }

  return updated;
}
