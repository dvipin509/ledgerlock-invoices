import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Form, useLoaderData } from "react-router";
import { InvoicePreview } from "../components/InvoicePreview";
import { getAppContext } from "../lib/context.server";
import { loadDocument } from "../lib/documents.server";
import { issueManualCreditNote } from "../services/credit-notes.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  const loaded = await loadDocument(ctx, params.kind ?? "", params.id ?? "");
  if (!loaded) throw new Response("Not found", { status: 404 });
  return { loaded };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const ctx = await getAppContext(request);
  if (params.kind !== "invoice" || !params.id) {
    throw new Response("Bad request", { status: 400 });
  }
  await issueManualCreditNote(ctx.db, ctx.shopDomain, params.id);
  return { ok: true };
};

export default function DemoDocument() {
  const { loaded } = useLoaderData<typeof loader>();
  return (
    <s-page heading={loaded.document.number}>
      <s-button
        variant="primary"
        href={`/demo/documents/${loaded.kind}/${loaded.document.id}/pdf`}
      >
        Download PDF
      </s-button>
      <s-section heading="Immutable snapshot">
        <InvoicePreview snapshot={loaded.snapshot} />
      </s-section>
      {loaded.kind === "invoice" ? (
        <s-section heading="Credit note">
          <Form method="post">
            <s-button type="submit">Issue credit note for remaining items</s-button>
          </Form>
        </s-section>
      ) : null}
      <s-link href="/demo">Back to documents</s-link>
    </s-page>
  );
}
