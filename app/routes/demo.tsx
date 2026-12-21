import { Outlet } from "react-router";

export default function DemoLayout() {
  return (
    <>
      <script src="https://cdn.shopify.com/shopifycloud/polaris-2.js" />
      <nav>
        <s-stack direction="inline" gap="base">
          <s-link href="/demo">Invoices</s-link>
          <s-link href="/demo/settings">Template</s-link>
          <s-link href="/demo/billing">Plan</s-link>
        </s-stack>
      </nav>
      <Outlet />
    </>
  );
}
