import { allocateByQuantity, taxFromExclusive, taxFromInclusive, toCents } from "./money";
import type {
  AddressSnapshot,
  CreditNoteLineSnapshot,
  CreditNoteSnapshot,
  InvoiceLineSnapshot,
  InvoiceSnapshot,
  OrderAddressInput,
  OrderInput,
  RefundInput,
  ShopBrandingSnapshot,
  TaxBreakdownLine,
} from "./types";

export function emptyAddress(): AddressSnapshot {
  return {
    name: "",
    company: "",
    address1: "",
    address2: "",
    city: "",
    province: "",
    zip: "",
    country: "",
    phone: "",
  };
}

export function normalizeAddress(input: OrderAddressInput): AddressSnapshot {
  const base = emptyAddress();
  if (!input) return base;
  return {
    name: input.name ?? "",
    company: input.company ?? "",
    address1: input.address1 ?? "",
    address2: input.address2 ?? "",
    city: input.city ?? "",
    province: input.province ?? "",
    zip: input.zip ?? "",
    country: input.country ?? "",
    phone: input.phone ?? "",
  };
}

function taxTitleFromLines(
  lines: Array<{ title?: string | null }> | undefined,
  fallback: string,
): string {
  return lines?.find((line) => line.title)?.title || fallback;
}

function taxRateFromLines(
  lines: Array<{ rate?: number | null }> | undefined,
): number {
  const rate = lines?.find((line) => typeof line.rate === "number")?.rate;
  return typeof rate === "number" ? rate : 0;
}

function sumTax(
  lines: Array<{ amount: string | number }> | undefined,
): number {
  return (lines ?? []).reduce((sum, line) => sum + toCents(line.amount), 0);
}

export function buildInvoiceSnapshot(args: {
  number: string;
  issuedAt: Date;
  branding: ShopBrandingSnapshot;
  order: OrderInput;
}): InvoiceSnapshot {
  const { order, branding } = args;
  const billing = normalizeAddress(order.billingAddress);
  const shipping = normalizeAddress(order.shippingAddress);
  const customerName =
    order.customerName || billing.name || shipping.name || "Customer";
  const customerEmail = order.email ?? "";

  const lineItems: InvoiceLineSnapshot[] = order.lineItems.map((line) => {
    const quantity = line.quantity;
    const unitPriceCents = toCents(line.unitPrice);
    const discountCents = toCents(line.discount);
    const grossBeforeDiscount = unitPriceCents * quantity;
    const lineGross = Math.max(0, grossBeforeDiscount - discountCents);
    const taxRate = taxRateFromLines(line.taxLines);
    const taxTitle = taxTitleFromLines(line.taxLines, branding.taxIdLabel === "ABN" ? "GST" : "VAT");
    let taxCents = sumTax(line.taxLines);
    if (taxCents === 0 && taxRate > 0 && !order.taxExempt) {
      taxCents = order.taxesIncluded
        ? taxFromInclusive(lineGross, taxRate)
        : taxFromExclusive(lineGross, taxRate);
    }
    const lineTotalCents = order.taxesIncluded ? lineGross : lineGross + taxCents;
    return {
      lineItemId: line.id,
      title: line.title,
      sku: line.sku ?? "",
      quantity,
      unitPriceCents,
      discountCents,
      taxCents,
      taxRate,
      taxTitle,
      lineTotalCents,
    };
  });

  const shippingCents = toCents(order.shippingAmount);
  let shippingTaxCents = sumTax(order.shippingTaxLines);
  const shippingRate = taxRateFromLines(order.shippingTaxLines);
  if (shippingTaxCents === 0 && shippingRate > 0 && shippingCents > 0 && !order.taxExempt) {
    shippingTaxCents = order.taxesIncluded
      ? taxFromInclusive(shippingCents, shippingRate)
      : taxFromExclusive(shippingCents, shippingRate);
  }

  const discountCents =
    toCents(order.discountAmount) ||
    lineItems.reduce((sum, line) => sum + line.discountCents, 0);

  const merchandiseCents = lineItems.reduce((sum, line) => {
    const gross = line.unitPriceCents * line.quantity - line.discountCents;
    return sum + Math.max(0, gross);
  }, 0);

  const taxCents =
    toCents(order.totalTax) ||
    lineItems.reduce((sum, line) => sum + line.taxCents, 0) + shippingTaxCents;

  const subtotalCents = order.taxesIncluded
    ? merchandiseCents - taxCents + shippingTaxCents
    : merchandiseCents;

  const computedTotal = order.taxesIncluded
    ? merchandiseCents + shippingCents
    : merchandiseCents + shippingCents + taxCents;
  const totalCents = toCents(order.totalPrice) || computedTotal;

  const taxBreakdown = mergeTaxBreakdown(lineItems, order, shippingTaxCents, branding);

  return {
    documentType: "invoice",
    number: args.number,
    issuedAt: args.issuedAt.toISOString(),
    branding,
    orderId: order.id,
    orderName: order.name,
    processedAt: order.processedAt || order.createdAt || args.issuedAt.toISOString(),
    currency: order.currency,
    taxesIncluded: order.taxesIncluded,
    taxExempt: Boolean(order.taxExempt),
    customerName,
    customerEmail,
    billingAddress: billing,
    shippingAddress: shipping,
    lineItems,
    shippingTitle: order.shippingTitle || "Shipping",
    shippingCents,
    shippingTaxCents,
    discountCents,
    subtotalCents: toCents(order.subtotalPrice) || subtotalCents,
    taxCents,
    totalCents,
    taxBreakdown,
  };
}

function mergeTaxBreakdown(
  lineItems: InvoiceLineSnapshot[],
  order: OrderInput,
  shippingTaxCents: number,
  branding: ShopBrandingSnapshot,
): TaxBreakdownLine[] {
  const map = new Map<string, TaxBreakdownLine>();
  const add = (title: string, rate: number, amountCents: number) => {
    if (amountCents === 0) return;
    const key = `${title}|${rate}`;
    const existing = map.get(key);
    if (existing) {
      existing.amountCents += amountCents;
    } else {
      map.set(key, { title, rate, amountCents });
    }
  };

  if (order.taxLines?.length) {
    for (const line of order.taxLines) {
      add(line.title || "Tax", line.rate ?? 0, toCents(line.amount));
    }
    return [...map.values()];
  }

  for (const line of lineItems) {
    add(line.taxTitle, line.taxRate, line.taxCents);
  }
  if (shippingTaxCents) {
    add(
      taxTitleFromLines(order.shippingTaxLines, branding.taxIdLabel === "ABN" ? "GST" : "VAT"),
      taxRateFromLines(order.shippingTaxLines),
      shippingTaxCents,
    );
  }
  return [...map.values()];
}

export function creditedQuantities(
  creditNotes: Array<{ snapshot: CreditNoteSnapshot }>,
): Map<string, number> {
  const credited = new Map<string, number>();
  for (const note of creditNotes) {
    for (const line of note.snapshot.lineItems) {
      credited.set(
        line.lineItemId,
        (credited.get(line.lineItemId) ?? 0) + line.quantity,
      );
    }
  }
  return credited;
}

export function buildCreditNoteSnapshot(args: {
  number: string;
  issuedAt: Date;
  invoice: InvoiceSnapshot;
  invoiceId: string;
  reason: CreditNoteSnapshot["reason"];
  refund?: RefundInput;
  alreadyCredited: Map<string, number>;
}): CreditNoteSnapshot {
  const { invoice } = args;
  const lines: CreditNoteLineSnapshot[] = [];

  if (args.reason === "cancellation" || (args.refund && args.refund.refundLineItems.length === 0)) {
    for (const line of invoice.lineItems) {
      const remaining = line.quantity - (args.alreadyCredited.get(line.lineItemId) ?? 0);
      if (remaining <= 0) continue;
      lines.push(creditLineFromInvoice(line, remaining));
    }
  } else if (args.refund) {
    for (const refundLine of args.refund.refundLineItems) {
      const original = invoice.lineItems.find(
        (line) => line.lineItemId === refundLine.lineItemId,
      );
      if (!original) continue;
      const remaining =
        original.quantity - (args.alreadyCredited.get(original.lineItemId) ?? 0);
      const quantity = Math.min(refundLine.quantity, remaining);
      if (quantity <= 0) continue;
      const taxCents =
        refundLine.totalTax !== undefined && refundLine.totalTax !== null
          ? toCents(refundLine.totalTax)
          : allocateByQuantity(original.taxCents, quantity, original.quantity);
      const lineTotalCents =
        refundLine.subtotal !== undefined && refundLine.subtotal !== null
          ? toCents(refundLine.subtotal) + (invoice.taxesIncluded ? 0 : taxCents)
          : allocateByQuantity(original.lineTotalCents, quantity, original.quantity);
      lines.push({
        lineItemId: original.lineItemId,
        title: original.title,
        sku: original.sku,
        quantity,
        unitPriceCents: original.unitPriceCents,
        taxCents,
        taxRate: original.taxRate,
        taxTitle: original.taxTitle,
        lineTotalCents,
      });
    }
  }

  let shippingCents = 0;
  let shippingTaxCents = 0;
  if (args.reason === "cancellation") {
    shippingCents = invoice.shippingCents;
    shippingTaxCents = invoice.shippingTaxCents;
  } else if (args.refund) {
    shippingCents = args.refund.shippingRefundCents ?? 0;
    shippingTaxCents = args.refund.shippingTaxRefundCents ?? 0;
  }

  const taxCents =
    lines.reduce((sum, line) => sum + line.taxCents, 0) + shippingTaxCents;
  const totalCents =
    lines.reduce((sum, line) => sum + line.lineTotalCents, 0) +
    (invoice.taxesIncluded ? shippingCents : shippingCents + shippingTaxCents);
  const subtotalCents = invoice.taxesIncluded
    ? totalCents - taxCents
    : lines.reduce((sum, line) => sum + (line.lineTotalCents - line.taxCents), 0) +
      shippingCents;

  const taxBreakdown = mergeCreditTax(lines, shippingTaxCents, invoice);

  return {
    documentType: "credit_note",
    number: args.number,
    issuedAt: args.issuedAt.toISOString(),
    originalInvoiceNumber: invoice.number,
    originalInvoiceId: args.invoiceId,
    reason: args.reason,
    branding: invoice.branding,
    orderId: invoice.orderId,
    orderName: invoice.orderName,
    currency: invoice.currency,
    taxesIncluded: invoice.taxesIncluded,
    customerName: invoice.customerName,
    customerEmail: invoice.customerEmail,
    billingAddress: invoice.billingAddress,
    shippingAddress: invoice.shippingAddress,
    lineItems: lines,
    shippingCents,
    shippingTaxCents,
    subtotalCents,
    taxCents,
    totalCents,
    taxBreakdown,
  };
}

function creditLineFromInvoice(
  line: InvoiceLineSnapshot,
  quantity: number,
): CreditNoteLineSnapshot {
  return {
    lineItemId: line.lineItemId,
    title: line.title,
    sku: line.sku,
    quantity,
    unitPriceCents: line.unitPriceCents,
    taxCents: allocateByQuantity(line.taxCents, quantity, line.quantity),
    taxRate: line.taxRate,
    taxTitle: line.taxTitle,
    lineTotalCents: allocateByQuantity(line.lineTotalCents, quantity, line.quantity),
  };
}

function mergeCreditTax(
  lines: CreditNoteLineSnapshot[],
  shippingTaxCents: number,
  invoice: InvoiceSnapshot,
): TaxBreakdownLine[] {
  const map = new Map<string, TaxBreakdownLine>();
  const add = (title: string, rate: number, amountCents: number) => {
    if (!amountCents) return;
    const key = `${title}|${rate}`;
    const existing = map.get(key);
    if (existing) existing.amountCents += amountCents;
    else map.set(key, { title, rate, amountCents });
  };
  for (const line of lines) {
    add(line.taxTitle, line.taxRate, line.taxCents);
  }
  if (shippingTaxCents) {
    const shippingTax = invoice.taxBreakdown[0];
    add(shippingTax?.title || "Tax", shippingTax?.rate || 0, shippingTaxCents);
  }
  return [...map.values()];
}
