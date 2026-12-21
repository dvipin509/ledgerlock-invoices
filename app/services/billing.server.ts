import type { PrismaClient, Shop } from "@prisma/client";
import { PLAN } from "./plan";
import type { Entitlement, PlanState } from "./types";

export { PLAN };

export function resolvePlanStatus(shop: Shop, now = new Date()): PlanState {
  if (shop.planStatus === "cancelled") return "cancelled";
  if (shop.planStatus === "active") return "active";
  if (shop.planStatus === "none") return "none";
  const trialEndsAt = shop.trialEndsAt ?? null;
  if (shop.planStatus === "trial" || shop.planHandle === "trial") {
    if (trialEndsAt && trialEndsAt.getTime() < now.getTime()) {
      return "expired";
    }
    return "trial";
  }
  if (shop.planStatus === "expired") return "expired";
  return "none";
}

export function entitlementsForShop(shop: Shop, now = new Date()): Entitlement {
  const planStatus = resolvePlanStatus(shop, now);
  return {
    planHandle: shop.planHandle,
    planStatus,
    trialEndsAt: shop.trialEndsAt ? shop.trialEndsAt.toISOString() : null,
    canIssueDocuments: planStatus === "trial" || planStatus === "active",
    merchantChoosesPlan: true,
    autoUpgrade: false,
    priceUsdMonthly: 9,
    trialDays: 14,
    unlimitedOrders: true,
  };
}

export async function getEntitlements(
  db: PrismaClient,
  shopId: string,
  now = new Date(),
): Promise<Entitlement> {
  const shop = await db.shop.findUniqueOrThrow({ where: { id: shopId } });
  const entitlement = entitlementsForShop(shop, now);
  if (entitlement.planStatus === "expired" && shop.planStatus === "trial") {
    await db.shop.update({
      where: { id: shopId },
      data: { planStatus: "expired", billingUpdatedAt: now },
    });
  }
  return entitlement;
}

export async function applyMerchantPlanChoice(
  db: PrismaClient,
  shopId: string,
  choice: "trial" | "flat" | "cancel",
  now = new Date(),
): Promise<Entitlement> {
  const shop = await db.shop.findUniqueOrThrow({ where: { id: shopId } });
  if (choice === "flat") {
    await db.shop.update({
      where: { id: shopId },
      data: {
        planHandle: PLAN.handle,
        planStatus: "active",
        billingUpdatedAt: now,
      },
    });
  } else if (choice === "cancel") {
    await db.shop.update({
      where: { id: shopId },
      data: {
        planStatus: "cancelled",
        billingUpdatedAt: now,
      },
    });
  } else {
    await db.shop.update({
      where: { id: shopId },
      data: {
        planHandle: "trial",
        planStatus: resolvePlanStatus({ ...shop, planStatus: "trial" }, now),
        billingUpdatedAt: now,
      },
    });
  }
  return getEntitlements(db, shopId, now);
}

export function pricingPagePath(shopDomain: string, appHandle: string): string {
  const storeHandle = shopDomain.replace(".myshopify.com", "");
  return `https://admin.shopify.com/store/${storeHandle}/charges/${appHandle}/pricing_plans`;
}

export function assertNoAutoUpgrade(entitlement: Entitlement): void {
  if (entitlement.autoUpgrade !== false) {
    throw new Error("LedgerLock never auto-upgrades a merchant plan.");
  }
}
