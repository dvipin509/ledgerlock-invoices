import type { PrismaClient } from "@prisma/client";
import db from "../db.server";
import { DEMO_SHOP, seedDemoShop, isDemoMode } from "../demo/seed.server";
import { ensureShop } from "../services/shop.server";
import { authenticate } from "../shopify.server";

export type AppContext = {
  db: PrismaClient;
  shopDomain: string;
  demo: boolean;
  admin: {
    graphql: (
      query: string,
      options?: { variables?: Record<string, unknown> },
    ) => Promise<Response>;
  } | null;
};

export async function getAppContext(request: Request): Promise<AppContext> {
  if (isDemoMode(request) || process.env.LEDGERLOCK_DEMO === "true") {
    await seedDemoShop(db);
    return { db, shopDomain: DEMO_SHOP, demo: true, admin: null };
  }

  const { session, admin } = await authenticate.admin(request);
  await ensureShop(db, session.shop);
  return {
    db,
    shopDomain: session.shop,
    demo: false,
    admin,
  };
}

export function appBasePath(demo: boolean): string {
  return demo ? "/demo" : "/app";
}
