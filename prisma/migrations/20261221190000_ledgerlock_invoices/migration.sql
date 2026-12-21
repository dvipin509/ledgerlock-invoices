-- CreateTable
CREATE TABLE "Shop" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "domain" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "invoicePrefix" TEXT NOT NULL DEFAULT 'INV-',
    "creditNotePrefix" TEXT NOT NULL DEFAULT 'CN-',
    "invoiceNextNumber" INTEGER NOT NULL DEFAULT 1,
    "creditNoteNextNumber" INTEGER NOT NULL DEFAULT 1,
    "numberPadding" INTEGER NOT NULL DEFAULT 5,
    "legalName" TEXT NOT NULL DEFAULT '',
    "taxIdLabel" TEXT NOT NULL DEFAULT 'ABN',
    "taxId" TEXT NOT NULL DEFAULT '',
    "addressLine1" TEXT NOT NULL DEFAULT '',
    "addressLine2" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "region" TEXT NOT NULL DEFAULT '',
    "postcode" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT '',
    "logoUrl" TEXT NOT NULL DEFAULT '',
    "accentColor" TEXT NOT NULL DEFAULT '#1F4B3A',
    "taxLabel" TEXT NOT NULL DEFAULT 'Tax Invoice',
    "footerNote" TEXT NOT NULL DEFAULT 'Thank you for your business.',
    "paymentNote" TEXT NOT NULL DEFAULT '',
    "paperSize" TEXT NOT NULL DEFAULT 'A4',
    "pricesIncludeTaxDefault" BOOLEAN NOT NULL DEFAULT true,
    "planHandle" TEXT NOT NULL DEFAULT 'trial',
    "planStatus" TEXT NOT NULL DEFAULT 'trial',
    "trialStartedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trialEndsAt" DATETIME,
    "billingUpdatedAt" DATETIME
);

-- CreateTable
CREATE TABLE "NumberSequence" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "nextNumber" INTEGER NOT NULL,
    CONSTRAINT "NumberSequence_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "shopifyOrderId" TEXT NOT NULL,
    "shopifyOrderName" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "taxCents" INTEGER NOT NULL,
    "issuedAt" DATETIME NOT NULL,
    "snapshotJson" TEXT NOT NULL,
    "snapshotHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Invoice_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CreditNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "originalInvoiceNumber" TEXT NOT NULL,
    "shopifyOrderId" TEXT NOT NULL,
    "shopifyOrderName" TEXT NOT NULL,
    "shopifyRefundId" TEXT,
    "reason" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "taxCents" INTEGER NOT NULL,
    "issuedAt" DATETIME NOT NULL,
    "snapshotJson" TEXT NOT NULL,
    "snapshotHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CreditNote_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CreditNote_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProcessedWebhook" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shop" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "processedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "GdprRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "shopId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GdprRequest_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Shop_domain_key" ON "Shop"("domain");
CREATE UNIQUE INDEX "NumberSequence_shopId_kind_key" ON "NumberSequence"("shopId", "kind");
CREATE UNIQUE INDEX "Invoice_shopId_number_key" ON "Invoice"("shopId", "number");
CREATE UNIQUE INDEX "Invoice_shopId_shopifyOrderId_key" ON "Invoice"("shopId", "shopifyOrderId");
CREATE INDEX "Invoice_shopId_shopifyOrderName_idx" ON "Invoice"("shopId", "shopifyOrderName");
CREATE INDEX "Invoice_shopId_customerEmail_idx" ON "Invoice"("shopId", "customerEmail");
CREATE INDEX "Invoice_shopId_customerName_idx" ON "Invoice"("shopId", "customerName");
CREATE UNIQUE INDEX "CreditNote_shopId_number_key" ON "CreditNote"("shopId", "number");
CREATE UNIQUE INDEX "CreditNote_shopId_shopifyRefundId_key" ON "CreditNote"("shopId", "shopifyRefundId");
CREATE INDEX "CreditNote_shopId_shopifyOrderName_idx" ON "CreditNote"("shopId", "shopifyOrderName");
CREATE INDEX "CreditNote_shopId_originalInvoiceNumber_idx" ON "CreditNote"("shopId", "originalInvoiceNumber");
CREATE INDEX "CreditNote_shopId_customerEmail_idx" ON "CreditNote"("shopId", "customerEmail");

-- Issued invoices cannot be rewritten after issue.
CREATE TRIGGER invoice_immutable_update
BEFORE UPDATE ON "Invoice"
FOR EACH ROW
WHEN
  NEW."snapshotJson" IS NOT OLD."snapshotJson"
  OR NEW."snapshotHash" IS NOT OLD."snapshotHash"
  OR NEW."number" IS NOT OLD."number"
  OR NEW."sequence" IS NOT OLD."sequence"
  OR NEW."shopifyOrderId" IS NOT OLD."shopifyOrderId"
  OR NEW."issuedAt" IS NOT OLD."issuedAt"
  OR NEW."totalCents" IS NOT OLD."totalCents"
  OR NEW."taxCents" IS NOT OLD."taxCents"
BEGIN
  SELECT RAISE(ABORT, 'Issued invoices are immutable');
END;

CREATE TRIGGER credit_note_immutable_update
BEFORE UPDATE ON "CreditNote"
FOR EACH ROW
WHEN
  NEW."snapshotJson" IS NOT OLD."snapshotJson"
  OR NEW."snapshotHash" IS NOT OLD."snapshotHash"
  OR NEW."number" IS NOT OLD."number"
  OR NEW."originalInvoiceNumber" IS NOT OLD."originalInvoiceNumber"
  OR NEW."issuedAt" IS NOT OLD."issuedAt"
BEGIN
  SELECT RAISE(ABORT, 'Issued credit notes are immutable');
END;
