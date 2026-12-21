import type { PrismaClient } from "@prisma/client";
import { issueCreditNoteForCancellation, issueCreditNoteForRefund } from "../services/credit-notes.server";
import { issueInvoiceForOrder } from "../services/invoices.server";
import { ensureShop, updateShopSettings } from "../services/shop.server";
import { DEMO_SHOP, demoOrders, demoPartialRefund } from "./fixtures";

export { DEMO_SHOP };

export async function seedDemoShop(db: PrismaClient): Promise<void> {
  await ensureShop(db, DEMO_SHOP, {
    legalName: "LedgerLock Demo Pty Ltd",
    taxIdLabel: "ABN",
    taxId: "51 824 753 556",
    addressLine1: "100 George Street",
    city: "Sydney",
    region: "NSW",
    postcode: "2000",
    country: "Australia",
    taxLabel: "Tax Invoice",
    accentColor: "#1F4B3A",
    footerNote: "Issued by LedgerLock. This document stays exactly as issued.",
    paymentNote: "Payment received. Thank you.",
    invoicePrefix: "INV-",
    creditNotePrefix: "CN-",
    invoiceNextNumber: 1,
    creditNoteNextNumber: 1,
    planHandle: "trial",
    planStatus: "trial",
  });

  const existing = await db.invoice.count({
    where: { shopId: DEMO_SHOP },
  });
  if (existing > 0) return;

  await updateShopSettings(db, DEMO_SHOP, {
    legalName: "LedgerLock Demo Pty Ltd",
    taxIdLabel: "ABN",
    taxId: "51 824 753 556",
    addressLine1: "100 George Street",
    city: "Sydney",
    region: "NSW",
    postcode: "2000",
    country: "Australia",
    footerNote: "Issued by LedgerLock. This document stays exactly as issued.",
  });

  for (const order of demoOrders) {
    await issueInvoiceForOrder(
      db,
      DEMO_SHOP,
      order,
      order.processedAt ? new Date(order.processedAt) : new Date(),
    );
  }
  await issueCreditNoteForRefund(db, DEMO_SHOP, demoPartialRefund);
  await issueCreditNoteForCancellation(
    db,
    DEMO_SHOP,
    "gid://shopify/Order/1004",
  );
}

export function isDemoMode(request?: Request): boolean {
  if (process.env.LEDGERLOCK_DEMO === "true") return true;
  if (!request) return false;
  const url = new URL(request.url);
  return url.pathname === "/demo" || url.pathname.startsWith("/demo/");
}
