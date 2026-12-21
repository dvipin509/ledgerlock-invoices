export class ImmutableDocumentError extends Error {
  constructor(message = "Issued tax documents are immutable and cannot be changed or deleted.") {
    super(message);
    this.name = "ImmutableDocumentError";
  }
}

const LOCKED_INVOICE_FIELDS = [
  "shopId",
  "number",
  "sequence",
  "shopifyOrderId",
  "shopifyOrderName",
  "customerName",
  "customerEmail",
  "currency",
  "totalCents",
  "taxCents",
  "issuedAt",
  "snapshotJson",
  "snapshotHash",
] as const;

const LOCKED_CREDIT_NOTE_FIELDS = [
  "shopId",
  "invoiceId",
  "number",
  "sequence",
  "originalInvoiceNumber",
  "shopifyOrderId",
  "shopifyOrderName",
  "shopifyRefundId",
  "reason",
  "customerName",
  "customerEmail",
  "currency",
  "totalCents",
  "taxCents",
  "issuedAt",
  "snapshotJson",
  "snapshotHash",
] as const;

export function assertInvoiceUnchanged(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): void {
  for (const field of LOCKED_INVOICE_FIELDS) {
    if (serialize(before[field]) !== serialize(after[field])) {
      throw new ImmutableDocumentError(
        `Invoice ${String(before.number)} is immutable; field ${field} cannot change.`,
      );
    }
  }
}

export function assertCreditNoteUnchanged(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): void {
  for (const field of LOCKED_CREDIT_NOTE_FIELDS) {
    if (serialize(before[field]) !== serialize(after[field])) {
      throw new ImmutableDocumentError(
        `Credit note ${String(before.number)} is immutable; field ${field} cannot change.`,
      );
    }
  }
}

export function rejectInvoiceMutation(): never {
  throw new ImmutableDocumentError();
}

function serialize(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return JSON.stringify(value);
}
