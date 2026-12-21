import { fromCents } from "./money";
import type {
  CreditNoteSnapshot,
  DocumentListItem,
  InvoiceSnapshot,
} from "./types";

const XERO_HEADERS = [
  "ContactName",
  "EmailAddress",
  "InvoiceNumber",
  "InvoiceDate",
  "DueDate",
  "Description",
  "Quantity",
  "UnitAmount",
  "TaxType",
  "TaxAmount",
  "Currency",
  "Reference",
  "DocumentType",
  "OriginalInvoiceNumber",
];

function csvEscape(value: string | number): string {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function taxType(title: string, rate: number): string {
  if (!rate) return "Tax Exempt";
  if (/gst/i.test(title)) return "GST on Income";
  if (/vat/i.test(title)) return "VAT on Income";
  return title || "Tax on Income";
}

export function invoicesToXeroCsv(
  invoices: Array<{ snapshot: InvoiceSnapshot }>,
): string {
  const rows = [XERO_HEADERS.join(",")];
  for (const invoice of invoices) {
    const snap = invoice.snapshot;
    const date = snap.issuedAt.slice(0, 10);
    for (const line of snap.lineItems) {
      rows.push(
        [
          snap.customerName,
          snap.customerEmail,
          snap.number,
          date,
          date,
          line.title,
          line.quantity,
          fromCents(line.unitPriceCents),
          taxType(line.taxTitle, line.taxRate),
          fromCents(line.taxCents),
          snap.currency,
          snap.orderName,
          "Invoice",
          "",
        ]
          .map(csvEscape)
          .join(","),
      );
    }
  }
  return rows.join("\n");
}

export function creditNotesToXeroCsv(
  notes: Array<{ snapshot: CreditNoteSnapshot }>,
): string {
  const rows: string[] = [];
  for (const note of notes) {
    const snap = note.snapshot;
    const date = snap.issuedAt.slice(0, 10);
    for (const line of snap.lineItems) {
      rows.push(
        [
          snap.customerName,
          snap.customerEmail,
          snap.number,
          date,
          date,
          line.title,
          line.quantity,
          fromCents(line.unitPriceCents),
          taxType(line.taxTitle, line.taxRate),
          fromCents(line.taxCents),
          snap.currency,
          snap.orderName,
          "Credit Note",
          snap.originalInvoiceNumber,
        ]
          .map(csvEscape)
          .join(","),
      );
    }
  }
  return rows.join("\n");
}

export function documentsToXeroCsv(
  invoices: Array<{ snapshot: InvoiceSnapshot }>,
  notes: Array<{ snapshot: CreditNoteSnapshot }>,
): string {
  const invoiceCsv = invoicesToXeroCsv(invoices);
  const creditCsv = creditNotesToXeroCsv(notes);
  return creditCsv ? `${invoiceCsv}\n${creditCsv}` : invoiceCsv;
}

export function listItemsToCsv(items: DocumentListItem[]): string {
  const headers = [
    "Type",
    "Number",
    "Order",
    "Customer",
    "Email",
    "Total",
    "Currency",
    "IssuedAt",
    "OriginalInvoice",
  ];
  const rows = [headers.join(",")];
  for (const item of items) {
    rows.push(
      [
        item.kind,
        item.number,
        item.orderName,
        item.customerName,
        item.customerEmail,
        fromCents(item.totalCents),
        item.currency,
        item.issuedAt,
        item.originalInvoiceNumber ?? "",
      ]
        .map(csvEscape)
        .join(","),
    );
  }
  return rows.join("\n");
}
