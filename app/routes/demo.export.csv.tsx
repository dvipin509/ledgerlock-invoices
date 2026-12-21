import type { LoaderFunctionArgs } from "react-router";
import { getAppContext } from "../lib/context.server";
import { csvResponse } from "../lib/documents.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  return csvResponse(ctx, request);
};
