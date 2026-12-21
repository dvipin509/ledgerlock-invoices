import type { ActionFunctionArgs } from "react-router";
import db from "../db.server";
import { handleShopifyWebhook } from "../lib/webhook-route.server";
import { handleCustomersDataRequest } from "../services/webhooks.server";

export const action = async (args: ActionFunctionArgs) => {
  return handleShopifyWebhook(args, async ({ shop, payload }) => {
    await handleCustomersDataRequest(db, shop, payload);
  });
};
