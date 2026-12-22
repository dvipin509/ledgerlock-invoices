import type { PrismaClient } from "@prisma/client";
import db from "../db.server";
import { ensureShop } from "../services/shop.server";
import {
  credentialsUnavailableResponse,
  shopifyConfigured,
} from "../services/env.server";
import { authenticate } from "../shopify.server";

export type AppContext = {
  db: PrismaClient;
  shopDomain: string;
  shopId: string;
  demo: boolean;
  admin: {
    graphql: (
      query: string,
      options?: { variables?: Record<string, unknown> },
    ) => Promise<Response>;
  } | null;
};

export async function getAppContext(request: Request): Promise<AppContext> {
  if (!shopifyConfigured()) {
    throw credentialsUnavailableResponse();
  }

  const { session, admin } = await authenticate.admin(request);
  const shop = await ensureShop(db, session.shop);
  return {
    db,
    shopDomain: session.shop,
    shopId: shop.id,
    demo: false,
    admin,
  };
}

export function appBasePath(): string {
  return "/app";
}
