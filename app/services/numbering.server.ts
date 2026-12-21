import type { Prisma, PrismaClient } from "@prisma/client";

export type SequenceKind = "INVOICE" | "CREDIT_NOTE";

type Tx = Prisma.TransactionClient | PrismaClient;

export function formatDocumentNumber(
  prefix: string,
  sequence: number,
  padding: number,
): string {
  const safePadding = Math.max(1, padding);
  return `${prefix}${String(sequence).padStart(safePadding, "0")}`;
}

export async function allocateSequence(
  tx: Tx,
  shopId: string,
  kind: SequenceKind,
): Promise<number> {
  const existing = await tx.numberSequence.findUnique({
    where: { shopId_kind: { shopId, kind } },
  });

  if (!existing) {
    const shop = await tx.shop.findUniqueOrThrow({ where: { id: shopId } });
    const start =
      kind === "INVOICE" ? shop.invoiceNextNumber : shop.creditNoteNextNumber;
    await tx.numberSequence.create({
      data: { shopId, kind, nextNumber: start + 1 },
    });
    return start;
  }

  const allocated = existing.nextNumber;
  await tx.numberSequence.update({
    where: { id: existing.id },
    data: { nextNumber: allocated + 1 },
  });
  return allocated;
}

export async function peekNextNumber(
  db: Tx,
  shopId: string,
  kind: SequenceKind,
): Promise<number> {
  const existing = await db.numberSequence.findUnique({
    where: { shopId_kind: { shopId, kind } },
  });
  if (existing) return existing.nextNumber;
  const shop = await db.shop.findUniqueOrThrow({ where: { id: shopId } });
  return kind === "INVOICE" ? shop.invoiceNextNumber : shop.creditNoteNextNumber;
}
