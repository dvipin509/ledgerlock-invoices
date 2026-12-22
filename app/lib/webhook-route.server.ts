import type { ActionFunctionArgs } from "react-router";
import db from "../db.server";
import { verifyShopifyHmac, webhookUnauthorizedResponse } from "../services/hmac.server";
import { claimWebhookId } from "../services/webhooks.server";
import {
  credentialsUnavailableResponse,
  shopifyApiSecret,
  shopifyConfigured,
} from "../services/env.server";
import { authenticate } from "../shopify.server";

type WebhookHandler = (args: {
  shop: string;
  topic: string;
  payload: Record<string, unknown>;
  admin: {
    graphql: (
      query: string,
      options?: { variables?: Record<string, unknown> },
    ) => Promise<Response>;
  } | null;
}) => Promise<void>;

export async function handleShopifyWebhook(
  { request }: ActionFunctionArgs,
  handler: WebhookHandler,
): Promise<Response> {
  if (!shopifyConfigured()) {
    return credentialsUnavailableResponse();
  }

  const rawBody = await request.clone().text();
  const hmac = request.headers.get("X-Shopify-Hmac-Sha256");
  const secret = shopifyApiSecret();

  if (!verifyShopifyHmac(rawBody, hmac, secret)) {
    return webhookUnauthorizedResponse();
  }

  try {
    const { shop, topic, payload, admin } = await authenticate.webhook(request);
    const webhookId = request.headers.get("X-Shopify-Webhook-Id");
    const claimed = await claimWebhookId(db, webhookId, shop, topic);
    if (!claimed) {
      return new Response();
    }
    await handler({
      shop,
      topic,
      payload: payload as Record<string, unknown>,
      admin: admin ?? null,
    });
    return new Response();
  } catch (error) {
    if (error instanceof Response) {
      return error;
    }
    throw error;
  }
}
