import type { ActionFunctionArgs } from "react-router";
import db from "../db.server";
import { handleShopifyWebhook } from "../lib/webhook-route.server";

export const action = async (args: ActionFunctionArgs) => {
  return handleShopifyWebhook(args, async ({ shop, payload }) => {
    const current = Array.isArray(payload.current)
      ? payload.current.map(String)
      : [];
    await db.session.updateMany({
      where: { shop },
      data: { scope: current.join(",") },
    });
  });
};
