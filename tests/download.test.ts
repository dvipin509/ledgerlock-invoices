import { describe, expect, it } from "vitest";
import { filenameFromContentDisposition } from "../app/lib/download.client";

describe("download helpers", () => {
  it("reads a quoted Content-Disposition filename", () => {
    expect(
      filenameFromContentDisposition(
        'attachment; filename="ledgerlock-xero.csv"',
        "fallback.csv",
      ),
    ).toBe("ledgerlock-xero.csv");
  });

  it("falls back when Content-Disposition is missing", () => {
    expect(filenameFromContentDisposition(null, "INV-00001.pdf")).toBe(
      "INV-00001.pdf",
    );
  });
});
