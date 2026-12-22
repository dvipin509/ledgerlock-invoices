import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";
import {
  credentialsUnavailableResponse,
  shopifyConfigured,
} from "../../services/env.server";
import { authenticate } from "../../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  if (!shopifyConfigured()) {
    throw credentialsUnavailableResponse();
  }

  await authenticate.admin(request);
  throw redirect("/app");
};

export default function Index() {
  return null;
}
