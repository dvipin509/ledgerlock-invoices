import { useState } from "react";
import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Form, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { InvoicePreview } from "../components/InvoicePreview";
import { getAppContext } from "../lib/context.server";
import { polarisFlag } from "../lib/polaris";
import { brandingFromShop } from "../services/branding";
import { updateShopSettings } from "../services/shop.server";
import type { InvoiceSnapshot } from "../services/types";

function fieldValue(event: Event): string {
  const target = event.currentTarget as { value?: string } | null;
  return target?.value ?? "";
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  const shop = await ctx.db.shop.findUniqueOrThrow({
    where: { domain: ctx.shopDomain },
  });
  const invoiceCount = await ctx.db.invoice.count({ where: { shopId: shop.id } });
  const creditCount = await ctx.db.creditNote.count({ where: { shopId: shop.id } });
  return { shop, invoiceCount, creditCount, demo: ctx.demo };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getAppContext(request);
  const form = await request.formData();
  const shop = await ctx.db.shop.findUniqueOrThrow({
    where: { domain: ctx.shopDomain },
  });
  await updateShopSettings(ctx.db, shop.id, {
    legalName: String(form.get("legalName") ?? ""),
    taxIdLabel: String(form.get("taxIdLabel") ?? "ABN"),
    taxId: String(form.get("taxId") ?? ""),
    addressLine1: String(form.get("addressLine1") ?? ""),
    addressLine2: String(form.get("addressLine2") ?? ""),
    city: String(form.get("city") ?? ""),
    region: String(form.get("region") ?? ""),
    postcode: String(form.get("postcode") ?? ""),
    country: String(form.get("country") ?? ""),
    logoUrl: String(form.get("logoUrl") ?? ""),
    accentColor: String(form.get("accentColor") ?? "#1F4B3A"),
    taxLabel: String(form.get("taxLabel") ?? "Tax Invoice"),
    footerNote: String(form.get("footerNote") ?? ""),
    paymentNote: String(form.get("paymentNote") ?? ""),
    paperSize: String(form.get("paperSize") ?? "A4"),
    invoicePrefix: String(form.get("invoicePrefix") ?? "INV-"),
    creditNotePrefix: String(form.get("creditNotePrefix") ?? "CN-"),
    invoiceNextNumber: Number(form.get("invoiceNextNumber") ?? 1),
    creditNoteNextNumber: Number(form.get("creditNoteNextNumber") ?? 1),
  });
  return { ok: true };
};

export default function Settings() {
  const { shop, invoiceCount, creditCount } = useLoaderData<typeof loader>();
  const [draft, setDraft] = useState(shop);
  const preview: InvoiceSnapshot = {
    documentType: "invoice",
    number: `${draft.invoicePrefix}${String(draft.invoiceNextNumber).padStart(draft.numberPadding, "0")}`,
    issuedAt: new Date().toISOString(),
    branding: brandingFromShop(draft),
    orderId: "preview",
    orderName: "#1001",
    processedAt: new Date().toISOString(),
    currency: "AUD",
    taxesIncluded: true,
    taxExempt: false,
    customerName: "Ava Nguyen",
    customerEmail: "ava.nguyen@example.com",
    billingAddress: {
      name: "Ava Nguyen",
      company: "Harbour & Co",
      address1: "18 Market Street",
      address2: "",
      city: "Sydney",
      province: "NSW",
      zip: "2000",
      country: "Australia",
      phone: "",
    },
    shippingAddress: {
      name: "Ava Nguyen",
      company: "",
      address1: "18 Market Street",
      address2: "",
      city: "Sydney",
      province: "NSW",
      zip: "2000",
      country: "Australia",
      phone: "",
    },
    lineItems: [
      {
        lineItemId: "preview-1",
        title: "Linen apron",
        sku: "APR-LIN",
        quantity: 2,
        unitPriceCents: 8500,
        discountCents: 0,
        taxCents: 1545,
        taxRate: 0.1,
        taxTitle: "GST",
        lineTotalCents: 17000,
      },
    ],
    shippingTitle: "Standard",
    shippingCents: 1100,
    shippingTaxCents: 100,
    discountCents: 0,
    subtotalCents: 16455,
    taxCents: 1645,
    totalCents: 18100,
    taxBreakdown: [{ title: "GST", rate: 0.1, amountCents: 1645 }],
  };

  return (
    <s-page heading="Invoice template">
      <s-section heading="Business details">
        <Form method="post">
          <s-stack direction="block" gap="base">
            <s-text-field label="Legal business name" name="legalName" value={draft.legalName} onChange={(event) => setDraft({ ...draft, legalName: fieldValue(event) })} onInput={(event) => setDraft({ ...draft, legalName: fieldValue(event) })}></s-text-field>
            <s-grid gridTemplateColumns="1fr 1fr" gap="base">
              <s-text-field label="Tax ID label" name="taxIdLabel" value={draft.taxIdLabel} onChange={(event) => setDraft({ ...draft, taxIdLabel: fieldValue(event) })}></s-text-field>
              <s-text-field label="ABN / VAT / tax ID" name="taxId" value={draft.taxId} onChange={(event) => setDraft({ ...draft, taxId: fieldValue(event) })}></s-text-field>
            </s-grid>
            <s-text-field label="Address" name="addressLine1" value={draft.addressLine1} onChange={(event) => setDraft({ ...draft, addressLine1: fieldValue(event) })}></s-text-field>
            <s-text-field label="Address line 2" name="addressLine2" value={draft.addressLine2} onChange={(event) => setDraft({ ...draft, addressLine2: fieldValue(event) })}></s-text-field>
            <s-grid gridTemplateColumns="1fr 1fr 1fr" gap="base">
              <s-text-field label="City" name="city" value={draft.city} onChange={(event) => setDraft({ ...draft, city: fieldValue(event) })}></s-text-field>
              <s-text-field label="Region" name="region" value={draft.region} onChange={(event) => setDraft({ ...draft, region: fieldValue(event) })}></s-text-field>
              <s-text-field label="Postcode" name="postcode" value={draft.postcode} onChange={(event) => setDraft({ ...draft, postcode: fieldValue(event) })}></s-text-field>
            </s-grid>
            <s-text-field label="Country" name="country" value={draft.country} onChange={(event) => setDraft({ ...draft, country: fieldValue(event) })}></s-text-field>
            <s-url-field label="Store logo URL" name="logoUrl" value={draft.logoUrl} onChange={(event) => setDraft({ ...draft, logoUrl: fieldValue(event) })}></s-url-field>
            <s-color-field label="Accent colour" name="accentColor" value={draft.accentColor} onChange={(event) => setDraft({ ...draft, accentColor: fieldValue(event) })}></s-color-field>
            <s-select label="Tax label" name="taxLabel" value={draft.taxLabel} onChange={(event) => setDraft({ ...draft, taxLabel: fieldValue(event) })}>
              <s-option value="Tax Invoice">Tax Invoice</s-option>
              <s-option value="VAT Invoice">VAT Invoice</s-option>
            </s-select>
            <s-select label="Paper size" name="paperSize" value={draft.paperSize} onChange={(event) => setDraft({ ...draft, paperSize: fieldValue(event) })}>
              <s-option value="A4">A4</s-option>
              <s-option value="Letter">Letter</s-option>
            </s-select>
            <s-text-area label="Footer note" name="footerNote" value={draft.footerNote} onChange={(event) => setDraft({ ...draft, footerNote: fieldValue(event) })}></s-text-area>
            <s-text-area label="Payment note" name="paymentNote" value={draft.paymentNote} onChange={(event) => setDraft({ ...draft, paymentNote: fieldValue(event) })}></s-text-area>
            <s-grid gridTemplateColumns="1fr 1fr" gap="base">
              <s-text-field
                label="Invoice prefix"
                name="invoicePrefix"
                value={shop.invoicePrefix}
                disabled={polarisFlag(invoiceCount > 0)}
              ></s-text-field>
              <s-text-field
                label="Credit note prefix"
                name="creditNotePrefix"
                value={shop.creditNotePrefix}
                disabled={polarisFlag(creditCount > 0)}
              ></s-text-field>
            </s-grid>
            <s-grid gridTemplateColumns="1fr 1fr" gap="base">
              <s-number-field
                label="Starting invoice number"
                name="invoiceNextNumber"
                value={String(shop.invoiceNextNumber)}
                disabled={polarisFlag(invoiceCount > 0)}
              ></s-number-field>
              <s-number-field
                label="Starting credit note number"
                name="creditNoteNextNumber"
                value={String(shop.creditNoteNextNumber)}
                disabled={polarisFlag(creditCount > 0)}
              ></s-number-field>
            </s-grid>
            <s-button type="submit" variant="primary">
              Save template
            </s-button>
          </s-stack>
        </Form>
      </s-section>
      <s-section heading="Live preview">
        <InvoicePreview snapshot={preview} />
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
