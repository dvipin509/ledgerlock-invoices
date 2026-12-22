import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";
import {
  credentialsUnavailableResponse,
  shopifyConfigured,
} from "../../services/env.server";
import { login } from "../../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  if (!url.searchParams.get("shop")) {
    throw redirect("/");
  }
  if (!shopifyConfigured()) {
    throw credentialsUnavailableResponse();
  }
  await login(request);
  throw redirect("/");
};

export default function Auth() {
  return (
    <s-page heading="Open LedgerLock from Shopify Admin">
      <s-section>
        <s-paragraph>
          LedgerLock starts from a Shopify-owned surface. Open the app from
          Shopify Admin instead of entering a shop domain.
        </s-paragraph>
      </s-section>
    </s-page>
  );
}
