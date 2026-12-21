import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { DocumentsPage } from "../components/DocumentsPage";
import { getAppContext } from "../lib/context.server";
import { loadDocumentList } from "../lib/documents.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  const { documents } = await loadDocumentList(ctx, request);
  return { documents };
};

export default function DemoIndex() {
  const { documents } = useLoaderData<typeof loader>();
  return <DocumentsPage documents={documents} basePath="/demo" demo />;
}
