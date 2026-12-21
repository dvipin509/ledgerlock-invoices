# LedgerLock Invoices

Immutable GST/VAT tax invoices and automatic credit notes for Shopify merchants in Australia, the UK, the EU, and worldwide.

Issued invoices stay exactly as issued. A cancellation or refund creates a separate sequential credit note linked to the original invoice. Credit notes are included on the flat plan. Merchants search by invoice number, credit note number, Shopify order number, customer name, or email.

## What this MVP includes

- Sequential immutable tax invoices (`INV-00001`) snapshotted at issue time
- Automatic sequential credit notes (`CN-00001`) on `orders/cancelled` and `refunds/create`
- Embedded Polaris admin UI with search, type filters, PDF download, bulk PDF zip, and Xero-friendly CSV
- No-code template customiser with live preview
- Server-side PDF generation with PDFKit (no paid PDF API, no headless Chromium)
- Shopify OAuth / session tokens, `read_orders` and `read_customers`
- Mandatory compliance webhooks with HMAC verification and webhook-id idempotency
- Plan entitlements for Shopify App Pricing: US$9/month, unlimited orders, 14-day trial, merchant-chosen plan, no auto-upgrade
- Local demo sandbox with synthetic AU / UK / EU orders

## Local demo (no Partner store required)

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run demo
```

Open [http://localhost:3000/demo](http://localhost:3000/demo).

The sandbox seeds:

- AU GST tax-inclusive order `#1001`
- UK VAT tax-exclusive order `#1002`
- EU/DE VAT order `#1003` with a partial refund credit note
- AU order `#1004` cancelled with a linked credit note

From the demo you can search, open a locked invoice, download PDFs, export CSV, edit the template preview, and inspect plan states.

## Shopify Partner dev store setup

1. Create a free [Shopify Partner](https://www.shopify.com/partners) account and a development store.
2. Install dependencies and generate Prisma:

   ```bash
   npm install
   npx prisma generate
   npx prisma migrate deploy
   ```

3. Link this codebase to a public app in the Dev Dashboard:

   ```bash
   npm run config:link
   ```

   Shopify CLI writes the real `client_id` into `shopify.app.toml`.

4. Confirm app scopes are only `read_orders,read_customers`. Do not add `write_themes` or storefront scripts.

5. Start the embedded app:

   ```bash
   npm run dev
   ```

6. Install the app on the development store from the CLI preview URL. Open it from Shopify Admin. The embedded UI never asks the merchant to type a `.myshopify.com` domain.

7. Create paid test orders in AUD, GBP, and EUR. Confirm invoices appear. Cancel or refund an order and confirm a new credit note is issued while the original invoice PDF is unchanged.

### Environment

Copy `.env.example` to `.env` for local demo values. `shopify app dev` injects Partner credentials during embedded development.

SQLite is the local default (`DATABASE_URL=file:dev.sqlite`). For production, switch `prisma/schema.prisma` to PostgreSQL and point `DATABASE_URL` at the hosted database.

## Tests

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

The suite covers sequential numbering, immutability after cancel/refund, credit note GST/VAT math, search/filtering, PDF validity, webhook HMAC verification, webhook-id idempotency, and billing entitlement states.

## Architecture

- `app/services/invoices.server.ts` — issue immutable invoice snapshots
- `app/services/credit-notes.server.ts` — line-by-line credit notes
- `app/services/numbering.server.ts` — atomic per-shop sequences
- `app/services/pdf.server.ts` — A4/Letter PDFKit documents
- `app/services/billing.server.ts` — trial / active / expired / cancelled entitlements
- `prisma/schema.prisma` — Postgres-ready models plus SQLite immutability triggers

Invoice snapshots are never updated when an order is edited, refunded, or cancelled. Database triggers abort snapshot rewrites.

## App Store and December 2026 security launch checklist

Complete these before submitting or charging merchants:

1. **Public distribution.** In the Shopify Partner / Dev Dashboard, set the app to public distribution before Billing / Shopify App Pricing tests. Development stores in the same Partner organization can test plans at no charge.
2. **Shopify App Pricing.** Create one public plan: **US$9/month**, unlimited orders, **14-day free trial**. Do not add usage caps or automatic plan changes. Merchants choose the plan on Shopify’s hosted pricing page: `https://admin.shopify.com/store/:store_handle/charges/:app_handle/pricing_plans`.
3. **Protected customer data.** Request Protected Customer Data access for `read_orders` and `read_customers` in the Partner Dashboard. Invoice snapshots store customer name, email, and addresses.
4. **Compliance webhooks.** `shopify.app.toml` declares `customers/data_request`, `customers/redact`, and `shop/redact`. Handlers verify HMAC, return `401` for invalid signatures, and acknowledge with `200`. Duplicate `X-Shopify-Webhook-Id` deliveries are ignored.
5. **IP allowlist (January 2027 enforcement).** Public apps must configure and enforce an IP allowlist in Dev Dashboard → Settings → IP allowlist. Add the production host’s static IPs, CIDR ranges, or hosting ASN, then turn enforcement on. Shopify’s published timeline: public apps without enforcement are uninstalled and removed from the App Store on **15 January 2027**. Custom apps installed outside your organization need an allowlist by **1 January 2027**.
6. **Expiring offline tokens.** This app enables `expiringOfflineAccessTokens` and stores `refreshToken` / `refreshTokenExpires` on `Session`.
7. **Admin API version.** GraphQL Admin API `2026-10`. React Router is pinned to `7.18.2` to avoid the `7.18.3` proxy action-origin issue.
8. **Embedded only.** No storefront scripts, no theme app extension, no `write_themes`. Navigation stays inside the Admin iframe.
9. **Install surface.** Merchants install from a Shopify-owned surface. The app does not ask for manual shop-domain entry (App Store requirement 2.3.1).
10. **Privacy.** Tax invoices are retained as financial records after `customers/redact`. `shop/redact` deletes shop data after uninstall, as required by Shopify.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run demo` | Local sandbox UI on port 3000 |
| `npm run dev` | Embedded development with Shopify CLI |
| `npm test` | Unit and integration tests |
| `npm run build` | Production build |
