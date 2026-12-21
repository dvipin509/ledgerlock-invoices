import { describe, expect, it } from "vitest";
import { brandingFromShop } from "../app/services/branding";
import { buildCreditNoteSnapshot, buildInvoiceSnapshot } from "../app/services/snapshot.server";
import { isPdfBuffer, renderCreditNotePdf, renderInvoicePdf } from "../app/services/pdf.server";
import { sampleOrder } from "./helpers";

const branding = brandingFromShop({
  id: "shop",
  domain: "shop",
  createdAt: new Date(),
  updatedAt: new Date(),
  invoicePrefix: "INV-",
  creditNotePrefix: "CN-",
  invoiceNextNumber: 1,
  creditNoteNextNumber: 1,
  numberPadding: 5,
  legalName: "LedgerLock Demo Pty Ltd",
  taxIdLabel: "ABN",
  taxId: "51 824 753 556",
  addressLine1: "100 George Street",
  addressLine2: "",
  city: "Sydney",
  region: "NSW",
  postcode: "2000",
  country: "Australia",
  logoUrl: "",
  accentColor: "#1F4B3A",
  taxLabel: "Tax Invoice",
  footerNote: "Thank you",
  paymentNote: "Paid",
  paperSize: "A4",
  pricesIncludeTaxDefault: true,
  planHandle: "trial",
  planStatus: "trial",
  trialStartedAt: new Date(),
  trialEndsAt: new Date(),
  billingUpdatedAt: null,
});

describe("PDF generation", () => {
  it("renders a valid tax invoice PDF", async () => {
    const snapshot = buildInvoiceSnapshot({
      number: "INV-00001",
      issuedAt: new Date("2026-12-01T00:00:00.000Z"),
      branding,
      order: sampleOrder(),
    });
    const pdf = await renderInvoicePdf(snapshot);
    expect(isPdfBuffer(pdf)).toBe(true);
    expect(pdf.length).toBeGreaterThan(500);
    const text = pdfVisibleText(pdf);
    expect(text).toContain("INV-00001");
    expect(text).toContain("TAX INVOICE");
  });

  it("renders a credit note PDF linked to the original invoice", async () => {
    const invoice = buildInvoiceSnapshot({
      number: "INV-00001",
      issuedAt: new Date("2026-12-01T00:00:00.000Z"),
      branding,
      order: sampleOrder(),
    });
    const credit = buildCreditNoteSnapshot({
      number: "CN-00001",
      issuedAt: new Date("2026-12-08T00:00:00.000Z"),
      invoice,
      invoiceId: "inv_1",
      reason: "cancellation",
      alreadyCredited: new Map(),
    });
    const pdf = await renderCreditNotePdf(credit);
    expect(isPdfBuffer(pdf)).toBe(true);
    const text = pdfVisibleText(pdf);
    expect(text).toContain("CREDIT NOTE");
    expect(text).toContain("CN-00001");
    expect(text).toContain("INV-00001");
  });
});

function pdfVisibleText(buffer: Buffer): string {
  const raw = buffer.toString("latin1");
  const chunks = [...raw.matchAll(/<([0-9A-Fa-f]+)>/g)].map((match) =>
    Buffer.from(match[1], "hex").toString("latin1"),
  );
  return `${raw}\n${chunks.join("")}`;
}
