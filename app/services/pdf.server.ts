import PDFDocument from "pdfkit";
import { formatMoney } from "./money";
import type { CreditNoteSnapshot, InvoiceSnapshot } from "./types";

type AnySnapshot = InvoiceSnapshot | CreditNoteSnapshot;

function pageSize(snapshot: AnySnapshot): "A4" | "LETTER" {
  return snapshot.branding.paperSize === "Letter" ? "LETTER" : "A4";
}

function collectPdf(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk as Buffer));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
}

function addressLines(address: InvoiceSnapshot["billingAddress"]): string[] {
  return [
    address.name,
    address.company,
    address.address1,
    address.address2,
    [address.city, address.province, address.zip].filter(Boolean).join(" "),
    address.country,
    address.phone,
  ].filter(Boolean);
}

export async function renderInvoicePdf(snapshot: InvoiceSnapshot): Promise<Buffer> {
  return renderDocumentPdf(snapshot, snapshot.branding.taxLabel.toUpperCase());
}

export async function renderCreditNotePdf(
  snapshot: CreditNoteSnapshot,
): Promise<Buffer> {
  return renderDocumentPdf(snapshot, "CREDIT NOTE");
}

export async function renderDocumentPdf(
  snapshot: AnySnapshot,
  heading: string,
): Promise<Buffer> {
  const doc = new PDFDocument({
    size: pageSize(snapshot),
    margin: 48,
    compress: false,
    info: {
      Title: `${heading} ${snapshot.number}`,
      Author: snapshot.branding.legalName || "LedgerLock Invoices",
    },
  });

  const accent = snapshot.branding.accentColor || "#1F4B3A";
  const left = 48;
  const right = doc.page.width - 48;
  let y = 48;

  doc.rect(0, 0, doc.page.width, 12).fill(accent);

  doc.fillColor(accent).font("Helvetica-Bold").fontSize(20).text(heading, left, y);
  doc
    .fillColor("#111111")
    .font("Helvetica-Bold")
    .fontSize(12)
    .text(snapshot.number, left, y, { align: "right", width: right - left });
  y += 28;

  if (snapshot.documentType === "credit_note") {
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#333333")
      .text(`Original invoice: ${snapshot.originalInvoiceNumber}`, left, y);
    y += 16;
  }

  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#111111")
    .text(snapshot.branding.legalName || "Your business", left, y);
  y += 14;
  doc.font("Helvetica").fontSize(9).fillColor("#333333");
  const shopAddress = [
    snapshot.branding.addressLine1,
    snapshot.branding.addressLine2,
    [snapshot.branding.city, snapshot.branding.region, snapshot.branding.postcode]
      .filter(Boolean)
      .join(" "),
    snapshot.branding.country,
  ].filter(Boolean);
  for (const line of shopAddress) {
    doc.text(line, left, y);
    y += 12;
  }
  if (snapshot.branding.taxId) {
    doc.text(
      `${snapshot.branding.taxIdLabel}: ${snapshot.branding.taxId}`,
      left,
      y,
    );
    y += 12;
  }

  y += 8;
  doc.font("Helvetica-Bold").fontSize(10).fillColor("#111111").text("Bill to", left, y);
  doc.text("Ship to", 320, y);
  y += 14;
  doc.font("Helvetica").fontSize(9).fillColor("#333333");
  const bill = addressLines(snapshot.billingAddress);
  const ship = addressLines(snapshot.shippingAddress);
  const blockHeight = Math.max(bill.length, ship.length, 1);
  for (let i = 0; i < blockHeight; i += 1) {
    if (bill[i]) doc.text(bill[i], left, y);
    if (ship[i]) doc.text(ship[i], 320, y);
    y += 12;
  }

  y += 8;
  doc
    .font("Helvetica")
    .fontSize(9)
    .text(`Order ${snapshot.orderName}`, left, y)
    .text(`Issued ${snapshot.issuedAt.slice(0, 10)}`, left, y, {
      align: "right",
      width: right - left,
    });
  y += 14;
  doc.text(
    snapshot.taxesIncluded
      ? "Prices include tax"
      : "Prices exclude tax",
    left,
    y,
  );
  y += 18;

  doc.rect(left, y, right - left, 18).fill(accent);
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9);
  doc.text("Item", left + 6, y + 5);
  doc.text("Qty", 300, y + 5);
  doc.text("Tax", 350, y + 5);
  doc.text("Amount", 430, y + 5, { width: right - 436, align: "right" });
  y += 24;

  doc.fillColor("#111111").font("Helvetica").fontSize(9);
  for (const line of snapshot.lineItems) {
    const title = line.sku ? `${line.title} (${line.sku})` : line.title;
    doc.text(title, left + 6, y, { width: 240 });
    doc.text(String(line.quantity), 300, y);
    doc.text(formatMoney(line.taxCents, snapshot.currency), 350, y);
    doc.text(formatMoney(line.lineTotalCents, snapshot.currency), 430, y, {
      width: right - 436,
      align: "right",
    });
    y += 16;
  }

  if (snapshot.shippingCents) {
    doc.text(snapshot.documentType === "invoice" ? snapshot.shippingTitle : "Shipping", left + 6, y, {
      width: 240,
    });
    doc.text(formatMoney(snapshot.shippingTaxCents, snapshot.currency), 350, y);
    doc.text(formatMoney(snapshot.shippingCents, snapshot.currency), 430, y, {
      width: right - 436,
      align: "right",
    });
    y += 16;
  }

  y += 10;
  doc.moveTo(left, y).lineTo(right, y).strokeColor("#dddddd").stroke();
  y += 12;

  const totals: Array<[string, number]> = [
    ["Subtotal", snapshot.subtotalCents],
    ...snapshot.taxBreakdown.map(
      (tax) =>
        [`${tax.title} (${(tax.rate * 100).toFixed(tax.rate * 100 % 1 === 0 ? 0 : 2)}%)`, tax.amountCents] as [
          string,
          number,
        ],
    ),
    ["Total", snapshot.totalCents],
  ];
  for (const [label, amount] of totals) {
    const bold = label === "Total";
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 11 : 9);
    doc.text(label, 320, y);
    doc.text(formatMoney(amount, snapshot.currency), 430, y, {
      width: right - 436,
      align: "right",
    });
    y += bold ? 18 : 14;
  }

  y += 16;
  doc.font("Helvetica").fontSize(9).fillColor("#333333");
  if (snapshot.branding.paymentNote) {
    doc.text(snapshot.branding.paymentNote, left, y, { width: right - left });
    y += 24;
  }
  if (snapshot.branding.footerNote) {
    doc.text(snapshot.branding.footerNote, left, y, { width: right - left });
  }

  y += 12;
  doc
    .fontSize(8)
    .fillColor("#666666")
    .text(
      "This document is an immutable snapshot. Later order edits, refunds, or cancellations do not change it.",
      left,
      y,
      { width: right - left },
    );

  return collectPdf(doc);
}

export function isPdfBuffer(buffer: Buffer): boolean {
  return buffer.subarray(0, 4).toString("utf8") === "%PDF";
}
