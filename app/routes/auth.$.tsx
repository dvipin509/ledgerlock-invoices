
import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import {
  credentialsUnavailableResponse,
  shopifyConfigured,
} from "../services/env.server";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  if (!shopifyConfigured()) {
    throw credentialsUnavailableResponse();
  }
  await authenticate.admin(request);

  return null;
};

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
