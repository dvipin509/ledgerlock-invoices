-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shop" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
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
    "trialStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "trialEndsAt" TIMESTAMP(3),
    "billingUpdatedAt" TIMESTAMP(3),

    CONSTRAINT "Shop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NumberSequence" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "nextNumber" INTEGER NOT NULL,

    CONSTRAINT "NumberSequence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invoice" (
    "id" TEXT NOT NULL,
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
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "snapshotJson" TEXT NOT NULL,
    "snapshotHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditNote" (
    "id" TEXT NOT NULL,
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
    "issuedAt" TIMESTAMP(3) NOT NULL,
    "snapshotJson" TEXT NOT NULL,
    "snapshotHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessedWebhook" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessedWebhook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GdprRequest" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GdprRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Shop_domain_key" ON "Shop"("domain");

-- CreateIndex
CREATE UNIQUE INDEX "NumberSequence_shopId_kind_key" ON "NumberSequence"("shopId", "kind");

-- CreateIndex
CREATE INDEX "Invoice_shopId_shopifyOrderName_idx" ON "Invoice"("shopId", "shopifyOrderName");

-- CreateIndex
CREATE INDEX "Invoice_shopId_customerEmail_idx" ON "Invoice"("shopId", "customerEmail");

-- CreateIndex
CREATE INDEX "Invoice_shopId_customerName_idx" ON "Invoice"("shopId", "customerName");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_shopId_number_key" ON "Invoice"("shopId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Invoice_shopId_shopifyOrderId_key" ON "Invoice"("shopId", "shopifyOrderId");

-- CreateIndex
CREATE INDEX "CreditNote_shopId_shopifyOrderName_idx" ON "CreditNote"("shopId", "shopifyOrderName");

-- CreateIndex
CREATE INDEX "CreditNote_shopId_originalInvoiceNumber_idx" ON "CreditNote"("shopId", "originalInvoiceNumber");

-- CreateIndex
CREATE INDEX "CreditNote_shopId_customerEmail_idx" ON "CreditNote"("shopId", "customerEmail");

-- CreateIndex
CREATE UNIQUE INDEX "CreditNote_shopId_number_key" ON "CreditNote"("shopId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "CreditNote_shopId_shopifyRefundId_key" ON "CreditNote"("shopId", "shopifyRefundId");

-- AddForeignKey
ALTER TABLE "NumberSequence" ADD CONSTRAINT "NumberSequence_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditNote" ADD CONSTRAINT "CreditNote_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditNote" ADD CONSTRAINT "CreditNote_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GdprRequest" ADD CONSTRAINT "GdprRequest_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Issued invoices cannot be rewritten after issue.
CREATE OR REPLACE FUNCTION ledgerlock_prevent_invoice_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW."snapshotJson" IS DISTINCT FROM OLD."snapshotJson"
    OR NEW."snapshotHash" IS DISTINCT FROM OLD."snapshotHash"
    OR NEW."number" IS DISTINCT FROM OLD."number"
    OR NEW."sequence" IS DISTINCT FROM OLD."sequence"
    OR NEW."shopifyOrderId" IS DISTINCT FROM OLD."shopifyOrderId"
    OR NEW."issuedAt" IS DISTINCT FROM OLD."issuedAt"
    OR NEW."totalCents" IS DISTINCT FROM OLD."totalCents"
    OR NEW."taxCents" IS DISTINCT FROM OLD."taxCents"
  THEN
    RAISE EXCEPTION 'Issued invoices are immutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER invoice_immutable_update
BEFORE UPDATE ON "Invoice"
FOR EACH ROW
EXECUTE FUNCTION ledgerlock_prevent_invoice_mutation();

CREATE OR REPLACE FUNCTION ledgerlock_prevent_credit_note_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW."snapshotJson" IS DISTINCT FROM OLD."snapshotJson"
    OR NEW."snapshotHash" IS DISTINCT FROM OLD."snapshotHash"
    OR NEW."number" IS DISTINCT FROM OLD."number"
    OR NEW."originalInvoiceNumber" IS DISTINCT FROM OLD."originalInvoiceNumber"
    OR NEW."issuedAt" IS DISTINCT FROM OLD."issuedAt"
  THEN
    RAISE EXCEPTION 'Issued credit notes are immutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER credit_note_immutable_update
BEFORE UPDATE ON "CreditNote"
FOR EACH ROW
EXECUTE FUNCTION ledgerlock_prevent_credit_note_mutation();
