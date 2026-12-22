import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_SECTIONS,
} from "../app/content/privacy";

const FORBIDDEN = /[—–()[\]]/;

describe("public privacy policy", () => {
  it("covers the required processing, protection, sharing, deletion, and contact facts", () => {
    const text = PRIVACY_SECTIONS.flatMap((section) => [
      section.heading,
      ...section.paragraphs,
    ]).join(" ");

    expect(text).toContain("Shopify order and refund");
    expect(text).toContain("customer name, email, billing address, and shipping address");
    expect(text).toContain("solely to generate tax invoices, credit notes, and accounting PDF and CSV exports");
    expect(text).toContain("encrypted in transit over HTTPS");
    expect(text).toContain("encrypted at rest in PostgreSQL");
    expect(text).toContain("never sells personal information");
    expect(text).toContain("never shares it with third parties for advertising");
    expect(text).toContain("customers/data_request");
    expect(text).toContain("customers/redact");
    expect(text).toContain("shop/redact");
    expect(text).toContain("app/uninstalled");
    expect(text).toContain(PRIVACY_CONTACT_EMAIL);
    expect(PRIVACY_CONTACT_EMAIL).toBe("daneovipink@gmail.com");
  });

  it("uses plain prose without dashes or brackets", () => {
    for (const section of PRIVACY_SECTIONS) {
      expect(section.heading).not.toMatch(FORBIDDEN);
      for (const paragraph of section.paragraphs) {
        expect(paragraph).not.toMatch(FORBIDDEN);
      }
    }
  });

  it("keeps the privacy route public and free of Shopify authentication", () => {
    const source = readFileSync(
      resolve("app/routes/privacy.tsx"),
      "utf8",
    );
    expect(source).not.toContain("authenticate");
    expect(source).not.toContain("/auth/login");
    expect(source).toContain("Privacy Policy");
  });
});
