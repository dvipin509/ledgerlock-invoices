export default function Setup() {
  return (
    <s-page heading="LedgerLock Invoices">
      <s-banner heading="Shopify credentials are not configured" tone="warning">
        Add SHOPIFY_API_KEY and SHOPIFY_API_SECRET, then reopen this app from
        Shopify Admin.
      </s-banner>
      <s-section>
        <s-paragraph>
          The demo sandbox stays available while credentials are unset.
        </s-paragraph>
        <s-button href="/demo" variant="primary">
          Open the demo sandbox
        </s-button>
      </s-section>
    </s-page>
  );
}
