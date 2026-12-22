import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { downloadAuthenticatedFile } from "../lib/download.client";
import { polarisFlag } from "../lib/polaris";
import { formatMoney } from "../services/money";
import type { DocumentListItem } from "../services/types";

type Props = {
  documents: DocumentListItem[];
  basePath: string;
  demo: boolean;
};

type DownloadKind = "csv" | "pdf";

function fieldValue(event: Event): string {
  const target = event.currentTarget as { value?: string } | null;
  return target?.value ?? "";
}

export function DocumentsPage({ documents, basePath, demo }: Props) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [filter, setFilter] = useState(params.get("filter") || "all");
  const [q, setQ] = useState(params.get("q") || "");
  const [downloading, setDownloading] = useState<DownloadKind | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const hasDocuments = documents.length > 0;

  function runSearch(nextQuery = q, nextFilter = filter) {
    const search = new URLSearchParams();
    if (nextQuery.trim()) search.set("q", nextQuery.trim());
    if (nextFilter && nextFilter !== "all") search.set("filter", nextFilter);
    navigate(`${basePath}?${search.toString()}`);
  }

  async function startDownload(kind: DownloadKind) {
    if (!hasDocuments || downloading) return;
    setDownloadError(null);
    setDownloading(kind);
    const search = params.toString();
    const suffix = search ? `?${search}` : "";
    try {
      if (kind === "csv") {
        await downloadAuthenticatedFile(
          `${basePath}/export/csv${suffix}`,
          "ledgerlock-xero.csv",
        );
      } else {
        await downloadAuthenticatedFile(
          `${basePath}/export/pdf${suffix}`,
          "ledgerlock-documents.zip",
        );
      }
    } catch (error) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : "The download failed. Try again.",
      );
    } finally {
      setDownloading(null);
    }
  }

  return (
    <s-page heading="Invoices & credit notes" inlineSize="large">
      {demo ? (
        <s-banner heading="Demo sandbox" tone="info">
          Synthetic AU, UK, and EU orders are loaded. Issued invoices stay
          unchanged after the sample refund and cancellation.
        </s-banner>
      ) : null}

      <s-section heading="Search issued documents">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            runSearch();
          }}
          onKeyDownCapture={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              runSearch();
            }
          }}
        >
          <s-grid gridTemplateColumns="1fr auto auto" gap="base" alignItems="end">
            <s-search-field
              label="Search"
              name="q"
              value={q}
              placeholder="Invoice, credit note, #1001, name, or email"
              labelAccessibilityVisibility="exclusive"
              onChange={(event) => setQ(fieldValue(event))}
              onInput={(event) => setQ(fieldValue(event))}
            ></s-search-field>
            <s-select
              label="Type"
              name="filter"
              value={filter}
              onChange={(event) => {
                const next = fieldValue(event);
                setFilter(next);
                runSearch(q, next);
              }}
            >
              <s-option value="all">All</s-option>
              <s-option value="invoices">Invoices</s-option>
              <s-option value="credit_notes">Credit notes</s-option>
            </s-select>
            <s-button type="submit" variant="primary">
              Search
            </s-button>
          </s-grid>
        </form>
      </s-section>

      <s-section heading="Issued documents" padding="none">
        {downloadError ? (
          <s-box padding="base">
            <s-banner heading="Download failed" tone="critical">
              {downloadError}
            </s-banner>
          </s-box>
        ) : null}
        <s-box padding="base">
          <s-stack direction="inline" gap="base">
            <s-button
              disabled={polarisFlag(!hasDocuments || downloading !== null)}
              loading={polarisFlag(downloading === "csv")}
              onClick={() => {
                void startDownload("csv");
              }}
            >
              Export CSV
            </s-button>
            <s-button
              disabled={polarisFlag(!hasDocuments || downloading !== null)}
              loading={polarisFlag(downloading === "pdf")}
              onClick={() => {
                void startDownload("pdf");
              }}
            >
              Bulk PDF export
            </s-button>
          </s-stack>
          {!hasDocuments ? (
            <s-paragraph>
              No documents match this search, so CSV and PDF export are
              unavailable.
            </s-paragraph>
          ) : null}
        </s-box>
        {documents.length === 0 ? (
          <s-box padding="base">
            <s-paragraph>
              No documents match this search. Paid orders create sequential tax
              invoices automatically.
            </s-paragraph>
          </s-box>
        ) : (
          <s-table>
            <s-table-header-row>
              <s-table-header listSlot="primary">Number</s-table-header>
              <s-table-header>Type</s-table-header>
              <s-table-header>Order</s-table-header>
              <s-table-header>Customer</s-table-header>
              <s-table-header format="currency">Total</s-table-header>
              <s-table-header>Issued</s-table-header>
            </s-table-header-row>
            <s-table-body>
              {documents.map((doc) => (
                <s-table-row key={`${doc.kind}-${doc.id}`}>
                  <s-table-cell>
                    <Link to={`${basePath}/documents/${doc.kind}/${doc.id}`}>
                      {doc.number}
                    </Link>
                  </s-table-cell>
                  <s-table-cell>
                    <s-badge tone={doc.kind === "invoice" ? "success" : "warning"}>
                      {doc.kind === "invoice" ? "Invoice" : "Credit note"}
                    </s-badge>
                  </s-table-cell>
                  <s-table-cell>{doc.orderName}</s-table-cell>
                  <s-table-cell>
                    {doc.customerName}
                    <s-text tone="neutral" color="subdued">
                      {" "}
                      {doc.customerEmail}
                    </s-text>
                  </s-table-cell>
                  <s-table-cell>
                    {formatMoney(doc.totalCents, doc.currency)}
                  </s-table-cell>
                  <s-table-cell>{doc.issuedAt.slice(0, 10)}</s-table-cell>
                </s-table-row>
              ))}
            </s-table-body>
          </s-table>
        )}
      </s-section>
    </s-page>
  );
}
