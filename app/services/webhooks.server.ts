import type { PrismaClient } from "@prisma/client";
import { issueCreditNoteForCancellation, issueCreditNoteForRefund } from "./credit-notes.server";
import { issueInvoiceForOrder } from "./invoices.server";
import {
  mapGraphqlOrder,
  mapGraphqlRefund,
  ORDER_FOR_INVOICE_QUERY,
  orderGidFromWebhook,
  REFUND_FOR_CREDIT_NOTE_QUERY,
  refundGidFromWebhook,
} from "./orders.server";
import { ensureShop } from "./shop.server";
import type { OrderInput, RefundInput } from "./types";

type AdminClient = {
  graphql: (
    query: string,
    options?: { variables?: Record<string, unknown> },
  ) => Promise<Response>;
};

export async function claimWebhookId(
  db: PrismaClient,
  webhookId: string | null | undefined,
  shop: string,
  topic: string,
): Promise<boolean> {
  if (!webhookId) return true;
  try {
    await db.processedWebhook.create({
      data: { id: webhookId, shop, topic },
    });
    return true;
  } catch {
    return false;
  }
}

export async function handleOrderPaid(
  db: PrismaClient,
  shop: string,
  payload: Record<string, unknown>,
  admin?: AdminClient | null,
  fallbackOrder?: OrderInput,
) {
  await ensureShop(db, shop);
  const order = fallbackOrder ?? (await loadOrder(admin, payload));
  if (!order) return null;
  return issueInvoiceForOrder(db, shop, order);
}

export async function handleOrderCancelled(
  db: PrismaClient,
  shop: string,
  payload: Record<string, unknown>,
) {
  const orderId = orderGidFromWebhook(payload);
  if (!orderId) return null;
  return issueCreditNoteForCancellation(db, shop, orderId);
}

export async function handleRefundCreated(
  db: PrismaClient,
  shop: string,
  payload: Record<string, unknown>,
  admin?: AdminClient | null,
  fallbackRefund?: RefundInput,
) {
  const refund = fallbackRefund ?? (await loadRefund(admin, payload));
  if (!refund) return null;
  return issueCreditNoteForRefund(db, shop, refund);
}

async function loadOrder(
  admin: AdminClient | null | undefined,
  payload: Record<string, unknown>,
): Promise<OrderInput | null> {
  if (!admin) return null;
  const id = orderGidFromWebhook(payload);
  if (!id) return null;
  const response = await admin.graphql(ORDER_FOR_INVOICE_QUERY, {
    variables: { id },
  });
  const json = (await response.json()) as {
    data?: { order?: Record<string, unknown> | null };
  };
  if (!json.data?.order) return null;
  return mapGraphqlOrder(json.data.order);
}

async function loadRefund(
  admin: AdminClient | null | undefined,
  payload: Record<string, unknown>,
): Promise<RefundInput | null> {
  if (!admin) {
    return mapRestRefund(payload);
  }
  const id = refundGidFromWebhook(payload);
  if (!id) return mapRestRefund(payload);
  const response = await admin.graphql(REFUND_FOR_CREDIT_NOTE_QUERY, {
    variables: { id },
  });
  const json = (await response.json()) as {
    data?: { refund?: Record<string, unknown> | null };
  };
  if (!json.data?.refund) return mapRestRefund(payload);
  return mapGraphqlRefund(json.data.refund);
}

export function mapRestRefund(payload: Record<string, unknown>): RefundInput | null {
  const orderIdRaw = payload.order_id;
  if (orderIdRaw === undefined || orderIdRaw === null) return null;
  const refundLines = (payload.refund_line_items as Array<Record<string, unknown>>) ?? [];
  return {
    id:
      typeof payload.admin_graphql_api_id === "string"
        ? payload.admin_graphql_api_id
        : `gid://shopify/Refund/${payload.id}`,
    orderId: `gid://shopify/Order/${orderIdRaw}`,
    note: (payload.note as string | null) ?? null,
    refundLineItems: refundLines.map((line) => ({
      lineItemId:
        typeof line.line_item_id === "number" || typeof line.line_item_id === "string"
          ? `gid://shopify/LineItem/${line.line_item_id}`
          : String((line.line_item as { admin_graphql_api_id?: string } | undefined)?.admin_graphql_api_id ?? ""),
      quantity: Number(line.quantity ?? 0),
      subtotal: (line.subtotal as string | number | null) ?? null,
      totalTax: (line.total_tax as string | number | null) ?? null,
    })),
  };
}

export async function handleAppUninstalled(
  db: PrismaClient,
  shop: string,
): Promise<void> {
  await db.session.deleteMany({ where: { shop } });
}

export async function handleCustomersDataRequest(
  db: PrismaClient,
  shopDomain: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const shop = await ensureShop(db, shopDomain);
  await db.gdprRequest.create({
    data: {
      shopId: shop.id,
      topic: "customers/data_request",
      payloadJson: JSON.stringify(payload),
    },
  });
}

export async function handleCustomersRedact(
  db: PrismaClient,
  shopDomain: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const shop = await ensureShop(db, shopDomain);
  await db.gdprRequest.create({
    data: {
      shopId: shop.id,
      topic: "customers/redact",
      payloadJson: JSON.stringify({
        ...payload,
        retention:
          "Tax invoices and credit notes are retained as immutable financial records.",
      }),
    },
  });
}

export async function handleShopRedact(
  db: PrismaClient,
  shopDomain: string,
): Promise<void> {
  await db.session.deleteMany({ where: { shop: shopDomain } });
  await db.processedWebhook.deleteMany({ where: { shop: shopDomain } });
  const shop = await db.shop.findUnique({ where: { domain: shopDomain } });
  if (!shop) return;
  await db.creditNote.deleteMany({ where: { shopId: shop.id } });
  await db.invoice.deleteMany({ where: { shopId: shop.id } });
  await db.numberSequence.deleteMany({ where: { shopId: shop.id } });
  await db.gdprRequest.deleteMany({ where: { shopId: shop.id } });
  await db.shop.delete({ where: { id: shop.id } });
}
