import type { PrismaClient } from "@prisma/client";
import type { DocumentListItem } from "./types";

export type DocumentFilter = "all" | "invoices" | "credit_notes";

export type SearchQuery = {
  q?: string;
  filter?: DocumentFilter;
};

function normalizeQuery(q: string | undefined): string {
  return (q ?? "").trim();
}

function matches(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

function orderNeedle(q: string): string[] {
  const trimmed = q.trim();
  const withoutHash = trimmed.replace(/^#/, "");
  return [trimmed, withoutHash, `#${withoutHash}`];
}

export async function searchDocuments(
  db: PrismaClient,
  shopId: string,
  query: SearchQuery,
): Promise<DocumentListItem[]> {
  const q = normalizeQuery(query.q);
  const filter = query.filter ?? "all";

  const invoices =
    filter === "credit_notes"
      ? []
      : await db.invoice.findMany({
          where: { shopId },
          orderBy: { issuedAt: "desc" },
        });
  const creditNotes =
    filter === "invoices"
      ? []
      : await db.creditNote.findMany({
          where: { shopId },
          orderBy: { issuedAt: "desc" },
        });

  const invoiceItems: DocumentListItem[] = invoices.map((invoice) => ({
    id: invoice.id,
    kind: "invoice",
    number: invoice.number,
    orderName: invoice.shopifyOrderName,
    customerName: invoice.customerName,
    customerEmail: invoice.customerEmail,
    currency: invoice.currency,
    totalCents: invoice.totalCents,
    issuedAt: invoice.issuedAt.toISOString(),
  }));

  const creditItems: DocumentListItem[] = creditNotes.map((note) => ({
    id: note.id,
    kind: "credit_note",
    number: note.number,
    orderName: note.shopifyOrderName,
    customerName: note.customerName,
    customerEmail: note.customerEmail,
    currency: note.currency,
    totalCents: note.totalCents,
    issuedAt: note.issuedAt.toISOString(),
    originalInvoiceNumber: note.originalInvoiceNumber,
    reason: note.reason,
  }));

  const combined = [...invoiceItems, ...creditItems].sort((a, b) =>
    b.issuedAt.localeCompare(a.issuedAt),
  );

  if (!q) return combined;

  const needles = orderNeedle(q);
  return combined.filter((item) => {
    const fields = [
      item.number,
      item.orderName,
      item.customerName,
      item.customerEmail,
      item.originalInvoiceNumber ?? "",
    ];
    return fields.some((field) => needles.some((needle) => matches(field, needle)));
  });
}
