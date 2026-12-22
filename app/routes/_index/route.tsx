import type { LoaderFunctionArgs } from "react-router";
import { redirect, useLoaderData } from "react-router";
import styles from "./styles.module.css";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  if (
    process.env.LEDGERLOCK_DEMO === "true" &&
    process.env.NODE_ENV !== "production"
  ) {
    throw redirect("/demo");
  }

  return { demoAvailable: true };
};

export default function Index() {
  useLoaderData<typeof loader>();
  return (
    <div className={styles.index}>
      <div className={styles.content}>
        <h1 className={styles.heading}>LedgerLock Invoices</h1>
        <p className={styles.text}>
          Immutable GST/VAT tax invoices and automatic credit notes for Shopify.
        </p>
        <p>
          Install LedgerLock from the Shopify App Store or open it from Shopify
          Admin. This app never asks you to type a myshopify.com domain.
        </p>
        <p>
          <a href="/demo">Open the local demo sandbox</a>
        </p>
      </div>
    </div>
  );
}
