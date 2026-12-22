import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { DocumentsPage } from "../app/components/DocumentsPage";
import type { DocumentListItem } from "../app/services/types";

const sample: DocumentListItem = {
  kind: "invoice",
  id: "inv_1",
  number: "INV-00001",
  orderName: "#1001",
  customerName: "Ava Nguyen",
  customerEmail: "ava.nguyen@example.com",
  currency: "AUD",
  totalCents: 18100,
  issuedAt: "2026-12-22T00:00:00.000Z",
};

describe("document export buttons", () => {
  it("renders idle export labels without a loading attribute", () => {
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(DocumentsPage, {
          documents: [sample],
          basePath: "/app",
          demo: false,
        }),
      ),
    );

    expect(html).toContain("Export CSV");
    expect(html).toContain("Bulk PDF export");
    expect(html).not.toContain('loading="false"');
    expect(html).not.toContain("loading=");
    expect(html).not.toContain('disabled="false"');
  });
});
