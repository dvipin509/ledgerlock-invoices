import type { LoaderFunctionArgs } from "react-router";
import { getAppContext } from "../lib/context.server";
import { pdfResponse } from "../lib/documents.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  return pdfResponse(ctx, params.kind ?? "", params.id ?? "");
};
