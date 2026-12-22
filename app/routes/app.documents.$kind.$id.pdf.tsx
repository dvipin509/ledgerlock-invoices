import type { LoaderFunctionArgs } from "react-router";
import { getAppContext } from "../lib/context.server";
import { pdfResponse } from "../lib/documents.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  const ctx = await getAppContext(request);
  return pdfResponse(ctx, params.kind ?? "", params.id ?? "");
};
