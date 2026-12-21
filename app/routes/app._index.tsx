import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { DocumentsPage } from "../components/DocumentsPage";
import { getAppContext } from "../lib/context.server";
import { loadDocumentList } from "../lib/documents.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  const { documents } = await loadDocumentList(ctx, request);
  return { documents, demo: ctx.demo };
};

export default function Index() {
  const { documents, demo } = useLoaderData<typeof loader>();
  return <DocumentsPage documents={documents} basePath="/app" demo={demo} />;
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
