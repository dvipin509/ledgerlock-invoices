import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { PLAN } from "../services/plan";
import { getEntitlements, pricingPagePath } from "../services/billing.server";
import { shopifyAppHandle } from "../services/env.server";
import { getAppContext } from "../lib/context.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  const shop = await ctx.db.shop.findUniqueOrThrow({
    where: { domain: ctx.shopDomain },
  });
  const entitlement = await getEntitlements(ctx.db, shop.id);
  return {
    entitlement,
    plan: PLAN,
    pricingUrl: pricingPagePath(ctx.shopDomain, shopifyAppHandle()),
  };
};

export default function Billing() {
  const { entitlement, plan, pricingUrl } = useLoaderData<typeof loader>();
  return (
    <s-page heading="Plan">
      <s-section heading={plan.name}>
        <s-paragraph>
          US${plan.priceUsdMonthly}/month, unlimited orders, {plan.trialDays} day
          free trial. Credit notes are included. You choose the plan. LedgerLock
          never upgrades the plan automatically.
        </s-paragraph>
        <s-badge tone={entitlement.canIssueDocuments ? "success" : "warning"}>
          {entitlement.planStatus}
        </s-badge>
        {entitlement.trialEndsAt ? (
          <s-paragraph>Trial ends {entitlement.trialEndsAt.slice(0, 10)}</s-paragraph>
        ) : null}
        <s-paragraph>
          Plan status is read-only in LedgerLock. Approve, change, or cancel the
          subscription on Shopify’s hosted pricing page. LedgerLock does not
          change the stored plan from this screen.
        </s-paragraph>
        <s-button variant="primary" href={pricingUrl} target="_top">
          Manage plan on Shopify
        </s-button>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
