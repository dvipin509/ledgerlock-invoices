export const PRIVACY_CONTACT_EMAIL = "daneovipink@gmail.com";

export const PRIVACY_UPDATED = "22 December 2026";

export type PrivacySection = {
  heading: string;
  paragraphs: string[];
};

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    heading: "Who this policy covers",
    paragraphs: [
      "LedgerLock Invoices is a Shopify app that helps merchants issue tax invoices and credit notes. This policy explains what personal information the app processes, why it is processed, and how deletion requests are handled.",
    ],
  },
  {
    heading: "Information we process",
    paragraphs: [
      "LedgerLock Invoices processes Shopify order and refund records, together with the customer name, email, billing address, and shipping address on those records. The app also stores merchant template settings such as the legal business name, tax identifier, and business address that appear on issued documents.",
      "The app does not collect storefront browsing data, does not place advertising cookies, and does not ask customers to create an account.",
    ],
  },
  {
    heading: "How we use this information",
    paragraphs: [
      "The information is used solely to generate tax invoices, credit notes, and accounting PDF and CSV exports for the merchant. It is not used for advertising, profiling, or any purpose unrelated to those documents.",
    ],
  },
  {
    heading: "How we protect this information",
    paragraphs: [
      "Data is encrypted in transit over HTTPS and encrypted at rest in PostgreSQL. Access to invoice, settings, billing, PDF, and CSV routes requires a Shopify Admin session for the installing shop.",
    ],
  },
  {
    heading: "Sharing",
    paragraphs: [
      "LedgerLock Invoices never sells personal information and never shares it with third parties for advertising. Data is processed only to provide the invoicing service to the merchant who installed the app.",
    ],
  },
  {
    heading: "Retention and deletion",
    paragraphs: [
      "Merchant and customer deletion requests are honoured automatically through Shopify mandatory privacy webhooks and when the app is uninstalled. The app listens for customers/data_request, customers/redact, shop/redact, and app/uninstalled.",
      "When Shopify sends a customers/data_request webhook, LedgerLock records the request so it can be fulfilled. When Shopify sends a customers/redact webhook, LedgerLock records the request. Issued tax invoices and credit notes are retained as financial records where the merchant must keep them. When Shopify sends a shop/redact webhook after uninstall, LedgerLock deletes the shop data it stored, including invoices, credit notes, and related records. When the app is uninstalled, LedgerLock deletes stored session credentials for that shop.",
    ],
  },
  {
    heading: "Contact",
    paragraphs: [
      `For support or privacy questions, email ${PRIVACY_CONTACT_EMAIL}.`,
    ],
  },
];
