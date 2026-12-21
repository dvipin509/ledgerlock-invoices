import type { ActionFunctionArgs } from "react-router";
import db from "../db.server";
import { handleShopifyWebhook } from "../lib/webhook-route.server";
import { handleRefundCreated } from "../services/webhooks.server";

export const action = async (args: ActionFunctionArgs) => {
  return handleShopifyWebhook(args, async ({ shop, payload, admin }) => {
    await handleRefundCreated(db, shop, payload, admin);
  });
};
