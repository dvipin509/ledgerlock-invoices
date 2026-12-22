import type { LoaderFunctionArgs } from "react-router";
import { getAppContext } from "../lib/context.server";
import { bulkPdfResponse } from "../lib/documents.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  const ctx = await getAppContext(request);
  return bulkPdfResponse(ctx, request);
};
