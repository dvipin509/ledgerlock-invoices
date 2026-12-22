import JSZip from "jszip";
import { getCreditNote, parseCreditNote } from "../services/credit-notes.server";
import { documentsToXeroCsv } from "../services/csv.server";
import { getInvoice, parseInvoice } from "../services/invoices.server";
import { renderCreditNotePdf, renderInvoicePdf } from "../services/pdf.server";
import { searchDocuments, type DocumentFilter } from "../services/search.server";
import type { AppContext } from "./context.server";
import {
  assertRateLimit,
  BULK_PDF_DOCUMENT_LIMIT,
  PDF_RATE_LIMIT_PER_MINUTE,
} from "../services/rate-limit.server";

export async function loadDocumentList(ctx: AppContext, request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q") ?? "";
  const filter = (url.searchParams.get("filter") ?? "all") as DocumentFilter;
  const shop = await ctx.db.shop.findUniqueOrThrow({
    where: { domain: ctx.shopDomain },
  });
  const documents = await searchDocuments(ctx.db, shop.id, { q, filter });
  return { documents, shop, q, filter };
}

export async function loadDocument(
  ctx: AppContext,
  kind: string,
  id: string,
) {
  const shop = await ctx.db.shop.findUniqueOrThrow({
    where: { domain: ctx.shopDomain },
  });
  if (kind === "credit_note") {
    const note = await getCreditNote(ctx.db, shop.id, id);
    return note
      ? { kind: "credit_note" as const, document: note, snapshot: note.snapshot }
      : null;
  }
  const invoice = await getInvoice(ctx.db, shop.id, id);
  return invoice
    ? { kind: "invoice" as const, document: invoice, snapshot: invoice.snapshot }
    : null;
}

export async function pdfResponse(
  ctx: AppContext,
  kind: string,
  id: string,
): Promise<Response> {
  assertRateLimit(ctx.shopId, "pdf", PDF_RATE_LIMIT_PER_MINUTE);
  const loaded = await loadDocument(ctx, kind, id);
  if (!loaded) {
    return new Response("Not found", { status: 404 });
  }
  const buffer =
    loaded.kind === "credit_note"
      ? await renderCreditNotePdf(loaded.snapshot)
      : await renderInvoicePdf(loaded.snapshot);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${loaded.document.number}.pdf"`,
    },
  });
}

export async function csvResponse(ctx: AppContext, request: Request) {
  const { documents } = await loadDocumentList(ctx, request);
  const shop = await ctx.db.shop.findUniqueOrThrow({
    where: { domain: ctx.shopDomain },
  });
  const invoiceIds = documents.filter((d) => d.kind === "invoice").map((d) => d.id);
  const creditIds = documents
    .filter((d) => d.kind === "credit_note")
    .map((d) => d.id);
  const invoices = (
    await ctx.db.invoice.findMany({
      where: { shopId: shop.id, id: { in: invoiceIds } },
    })
  ).map(parseInvoice);
  const notes = (
    await ctx.db.creditNote.findMany({
      where: { shopId: shop.id, id: { in: creditIds } },
    })
  ).map(parseCreditNote);
  const csv = documentsToXeroCsv(invoices, notes);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ledgerlock-xero.csv"',
    },
  });
}

export async function bulkPdfResponse(ctx: AppContext, request: Request) {
  assertRateLimit(ctx.shopId, "pdf", PDF_RATE_LIMIT_PER_MINUTE);
  const { documents } = await loadDocumentList(ctx, request);
  if (documents.length > BULK_PDF_DOCUMENT_LIMIT) {
    return new Response(
      `Bulk PDF export is limited to ${BULK_PDF_DOCUMENT_LIMIT} documents per request.`,
      { status: 413 },
    );
  }
  const zip = new JSZip();
  for (const item of documents) {
    const loaded = await loadDocument(ctx, item.kind, item.id);
    if (!loaded) continue;
    const buffer =
      loaded.kind === "credit_note"
        ? await renderCreditNotePdf(loaded.snapshot)
        : await renderInvoicePdf(loaded.snapshot);
    zip.file(`${loaded.document.number}.pdf`, buffer);
  }
  const content = await zip.generateAsync({ type: "nodebuffer" });
  return new Response(new Uint8Array(content), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="ledgerlock-documents.zip"',
    },
  });
}
