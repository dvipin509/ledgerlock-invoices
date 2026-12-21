import type { OrderInput, RefundInput } from "./types";

export const ORDER_FOR_INVOICE_QUERY = `#graphql
  query LedgerLockOrderForInvoice($id: ID!) {
    order(id: $id) {
      id
      name
      createdAt
      processedAt
      cancelledAt
      email
      currencyCode
      taxesIncluded
      taxExempt
      displayFinancialStatus
      subtotalPriceSet {
        shopMoney {
          amount
        }
      }
      totalPriceSet {
        shopMoney {
          amount
        }
      }
      totalTaxSet {
        shopMoney {
          amount
        }
      }
      totalDiscountsSet {
        shopMoney {
          amount
        }
      }
      totalShippingPriceSet {
        shopMoney {
          amount
        }
      }
      taxLines {
        title
        rate
        priceSet {
          shopMoney {
            amount
          }
        }
      }
      customer {
        displayName
        defaultEmailAddress {
          emailAddress
        }
      }
      billingAddress {
        name
        company
        address1
        address2
        city
        province
        zip
        country
        phone
      }
      shippingAddress {
        name
        company
        address1
        address2
        city
        province
        zip
        country
        phone
      }
      shippingLine {
        title
        originalPriceSet {
          shopMoney {
            amount
          }
        }
        taxLines {
          title
          rate
          priceSet {
            shopMoney {
              amount
            }
          }
        }
      }
      lineItems(first: 100) {
        nodes {
          id
          title
          sku
          quantity
          originalUnitPriceSet {
            shopMoney {
              amount
            }
          }
          discountAllocations {
            allocatedAmountSet {
              shopMoney {
                amount
              }
            }
          }
          taxLines {
            title
            rate
            priceSet {
              shopMoney {
                amount
              }
            }
          }
        }
      }
    }
  }
`;

export const REFUND_FOR_CREDIT_NOTE_QUERY = `#graphql
  query LedgerLockRefundForCreditNote($id: ID!) {
    refund(id: $id) {
      id
      note
      createdAt
      order {
        id
      }
      refundLineItems(first: 100) {
        nodes {
          quantity
          lineItem {
            id
          }
          subtotalSet {
            shopMoney {
              amount
            }
          }
          totalTaxSet {
            shopMoney {
              amount
            }
          }
        }
      }
    }
  }
`;

type GraphqlMoney = { shopMoney?: { amount?: string | null } | null } | null;

function money(set: GraphqlMoney): string {
  return set?.shopMoney?.amount ?? "0";
}

export function mapGraphqlOrder(order: Record<string, unknown>): OrderInput {
  const lineItems = ((order.lineItems as { nodes?: Array<Record<string, unknown>> })?.nodes ??
    []) as Array<Record<string, unknown>>;
  const customer = order.customer as
    | {
        displayName?: string | null;
        defaultEmailAddress?: { emailAddress?: string | null } | null;
      }
    | null
    | undefined;
  const shippingLine = order.shippingLine as
    | {
        title?: string | null;
        originalPriceSet?: GraphqlMoney;
        taxLines?: Array<{
          title?: string | null;
          rate?: number | null;
          priceSet?: GraphqlMoney;
        }>;
      }
    | null
    | undefined;

  return {
    id: String(order.id),
    name: String(order.name ?? ""),
    createdAt: (order.createdAt as string | null) ?? null,
    processedAt: (order.processedAt as string | null) ?? null,
    currency: String(order.currencyCode ?? "USD"),
    taxesIncluded: Boolean(order.taxesIncluded),
    taxExempt: Boolean(order.taxExempt),
    email:
      (order.email as string | null) ||
      customer?.defaultEmailAddress?.emailAddress ||
      "",
    customerName: customer?.displayName || "",
    billingAddress: (order.billingAddress as OrderInput["billingAddress"]) ?? null,
    shippingAddress: (order.shippingAddress as OrderInput["shippingAddress"]) ?? null,
    discountAmount: money(order.totalDiscountsSet as GraphqlMoney),
    subtotalPrice: money(order.subtotalPriceSet as GraphqlMoney),
    totalPrice: money(order.totalPriceSet as GraphqlMoney),
    totalTax: money(order.totalTaxSet as GraphqlMoney),
    shippingTitle: shippingLine?.title ?? "Shipping",
    shippingAmount: money(shippingLine?.originalPriceSet ?? (order.totalShippingPriceSet as GraphqlMoney)),
    shippingTaxLines: (shippingLine?.taxLines ?? []).map((line) => ({
      title: line.title,
      rate: line.rate,
      amount: money(line.priceSet ?? null),
    })),
    taxLines: ((order.taxLines as Array<Record<string, unknown>>) ?? []).map((line) => ({
      title: (line.title as string | null) ?? "Tax",
      rate: (line.rate as number | null) ?? 0,
      amount: money(line.priceSet as GraphqlMoney),
    })),
    lineItems: lineItems.map((line) => {
      const discounts = (line.discountAllocations as Array<{ allocatedAmountSet?: GraphqlMoney }>) ?? [];
      const discount = discounts.reduce(
        (sum, allocation) => sum + Number.parseFloat(money(allocation.allocatedAmountSet ?? null)),
        0,
      );
      return {
        id: String(line.id),
        title: String(line.title ?? "Item"),
        sku: (line.sku as string | null) ?? "",
        quantity: Number(line.quantity ?? 0),
        unitPrice: money(line.originalUnitPriceSet as GraphqlMoney),
        discount,
        taxLines: ((line.taxLines as Array<Record<string, unknown>>) ?? []).map((tax) => ({
          title: (tax.title as string | null) ?? "Tax",
          rate: (tax.rate as number | null) ?? 0,
          amount: money(tax.priceSet as GraphqlMoney),
        })),
      };
    }),
  };
}

export function mapGraphqlRefund(refund: Record<string, unknown>): RefundInput {
  const order = refund.order as { id?: string } | undefined;
  const nodes =
    ((refund.refundLineItems as { nodes?: Array<Record<string, unknown>> })?.nodes ??
      []) as Array<Record<string, unknown>>;
  return {
    id: String(refund.id),
    orderId: String(order?.id ?? ""),
    note: (refund.note as string | null) ?? null,
    refundLineItems: nodes.map((node) => ({
      lineItemId: String((node.lineItem as { id?: string } | undefined)?.id ?? ""),
      quantity: Number(node.quantity ?? 0),
      subtotal: money(node.subtotalSet as GraphqlMoney),
      totalTax: money(node.totalTaxSet as GraphqlMoney),
    })),
  };
}

export function orderGidFromWebhook(payload: Record<string, unknown>): string {
  if (typeof payload.admin_graphql_api_id === "string") {
    return payload.admin_graphql_api_id;
  }
  if (typeof payload.id === "number" || typeof payload.id === "string") {
    return `gid://shopify/Order/${payload.id}`;
  }
  return "";
}

export function refundGidFromWebhook(payload: Record<string, unknown>): string {
  if (typeof payload.admin_graphql_api_id === "string") {
    return payload.admin_graphql_api_id;
  }
  if (typeof payload.id === "number" || typeof payload.id === "string") {
    return `gid://shopify/Refund/${payload.id}`;
  }
  return "";
}
