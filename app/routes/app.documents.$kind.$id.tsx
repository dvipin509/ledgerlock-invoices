import { useState } from "react";
import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Form, Link, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { InvoicePreview } from "../components/InvoicePreview";
import { downloadAuthenticatedFile } from "../lib/download.client";
import { polarisFlag } from "../lib/polaris";
import { issueManualCreditNote } from "../services/credit-notes.server";
import { getAppContext } from "../lib/context.server";
import { loadDocument } from "../lib/documents.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const ctx = await getAppContext(request);
  const loaded = await loadDocument(ctx, params.kind ?? "", params.id ?? "");
  if (!loaded) {
    throw new Response("Not found", { status: 404 });
  }
  return { loaded, demo: ctx.demo };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const ctx = await getAppContext(request);
  if (params.kind !== "invoice" || !params.id) {
    throw new Response("Credit notes can only be issued from an invoice", {
      status: 400,
    });
  }
  await issueManualCreditNote(ctx.db, ctx.shopDomain, params.id);
  return { ok: true };
};

export default function DocumentDetail() {
  const { loaded } = useLoaderData<typeof loader>();
  const base = "/app";
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function downloadPdf() {
    if (downloading) return;
    setDownloadError(null);
    setDownloading(true);
    try {
      await downloadAuthenticatedFile(
        `${base}/documents/${loaded.kind}/${loaded.document.id}/pdf`,
        `${loaded.document.number}.pdf`,
      );
    } catch (error) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : "The PDF download failed. Try again.",
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <s-page heading={loaded.document.number}>
      {downloadError ? (
        <s-banner heading="Download failed" tone="critical">
          {downloadError}
        </s-banner>
      ) : null}
      <s-button
        variant="primary"
        loading={polarisFlag(downloading)}
        disabled={polarisFlag(downloading)}
        onClick={() => {
          void downloadPdf();
        }}
      >
        Download PDF
      </s-button>
      <s-section heading="Immutable snapshot">
        <s-paragraph>
          This document was locked at issue time. Refunds and cancellations
          create a separate credit note.
        </s-paragraph>
        <InvoicePreview snapshot={loaded.snapshot} />
      </s-section>
      {loaded.kind === "invoice" ? (
        <s-section heading="Credit note">
          <Form method="post">
            <s-button type="submit">Issue credit note for remaining items</s-button>
          </Form>
        </s-section>
      ) : (
        <s-section heading="Linked invoice">
          <s-paragraph>
            Original invoice {loaded.snapshot.documentType === "credit_note"
              ? loaded.snapshot.originalInvoiceNumber
              : ""}
          </s-paragraph>
        </s-section>
      )}
      <s-link href={base}>Back to documents</s-link>
      <Link to={base}> </Link>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
