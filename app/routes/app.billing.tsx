import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Form, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { PLAN } from "../services/plan";
import { applyMerchantPlanChoice, getEntitlements } from "../services/billing.server";
import { getAppContext } from "../lib/context.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  const shop = await ctx.db.shop.findUniqueOrThrow({
    where: { domain: ctx.shopDomain },
  });
  const entitlement = await getEntitlements(ctx.db, shop.id);
  return { entitlement, demo: ctx.demo, plan: PLAN };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getAppContext(request);
  const form = await request.formData();
  const choice = String(form.get("choice") ?? "");
  const shop = await ctx.db.shop.findUniqueOrThrow({
    where: { domain: ctx.shopDomain },
  });
  if (choice === "flat" || choice === "cancel" || choice === "trial") {
    await applyMerchantPlanChoice(ctx.db, shop.id, choice);
  }
  return { ok: true };
};

export default function Billing() {
  const { entitlement, demo, plan } = useLoaderData<typeof loader>();
  return (
    <s-page heading="Plan">
      <s-section heading="LedgerLock Flat">
        <s-paragraph>
          US${plan.priceUsdMonthly}/month, unlimited orders, {plan.trialDays}-day
          free trial. Credit notes are included. You choose the plan. LedgerLock
          never auto-upgrades.
        </s-paragraph>
        <s-badge tone={entitlement.canIssueDocuments ? "success" : "warning"}>
          {entitlement.planStatus}
        </s-badge>
        {entitlement.trialEndsAt ? (
          <s-paragraph>Trial ends {entitlement.trialEndsAt.slice(0, 10)}</s-paragraph>
        ) : null}
        {demo ? (
          <s-stack direction="inline" gap="base">
            <Form method="post">
              <input type="hidden" name="choice" value="flat" />
              <s-button type="submit" variant="primary">
                Choose US$9 flat plan
              </s-button>
            </Form>
            <Form method="post">
              <input type="hidden" name="choice" value="cancel" />
              <s-button type="submit">Cancel plan</s-button>
            </Form>
          </s-stack>
        ) : (
          <s-paragraph>
            Plan selection is hosted by Shopify App Pricing. Open the pricing
            page from Shopify Admin to approve the US$9 plan after the trial.
          </s-paragraph>
        )}
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
