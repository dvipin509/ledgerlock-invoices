import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  applyMerchantPlanChoice,
  entitlementsForShop,
  getEntitlements,
} from "../app/services/billing.server";
import { PLAN } from "../app/services/plan";
import { createTestDb, resetDb, seedShop, TEST_SHOP } from "./helpers";

const db = createTestDb();

describe("billing entitlements", () => {
  beforeEach(async () => {
    await resetDb(db);
    await seedShop(db);
  });

  afterAll(async () => {
    await db.$disconnect();
  });

  it("starts merchants on a 14-day trial with no auto-upgrade", async () => {
    const shop = await db.shop.findUniqueOrThrow({ where: { domain: TEST_SHOP } });
    const entitlement = entitlementsForShop(shop);
    expect(entitlement.planStatus).toBe("trial");
    expect(entitlement.canIssueDocuments).toBe(true);
    expect(entitlement.autoUpgrade).toBe(false);
    expect(entitlement.merchantChoosesPlan).toBe(true);
    expect(entitlement.priceUsdMonthly).toBe(9);
    expect(PLAN.unlimitedOrders).toBe(true);
    expect(PLAN.trialDays).toBe(14);
  });

  it("lets the merchant choose the flat plan and cancel without hidden upgrades", async () => {
    const shop = await db.shop.findUniqueOrThrow({ where: { domain: TEST_SHOP } });
    const active = await applyMerchantPlanChoice(db, shop.id, "flat");
    expect(active.planStatus).toBe("active");
    expect(active.planHandle).toBe(PLAN.handle);
    const cancelled = await applyMerchantPlanChoice(db, shop.id, "cancel");
    expect(cancelled.planStatus).toBe("cancelled");
    expect(cancelled.canIssueDocuments).toBe(false);
  });

  it("expires a trial without moving the merchant onto a higher plan", async () => {
    const shop = await db.shop.findUniqueOrThrow({ where: { domain: TEST_SHOP } });
    await db.shop.update({
      where: { id: shop.id },
      data: {
        planStatus: "trial",
        trialEndsAt: new Date("2020-01-01T00:00:00.000Z"),
      },
    });
    const entitlement = await getEntitlements(
      db,
      shop.id,
      new Date("2026-12-21T00:00:00.000Z"),
    );
    expect(entitlement.planStatus).toBe("expired");
    expect(entitlement.planHandle).toBe("trial");
    expect(entitlement.canIssueDocuments).toBe(false);
  });
});
