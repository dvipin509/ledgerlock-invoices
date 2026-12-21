import { formatMoney } from "../services/money";
import type { CreditNoteSnapshot, InvoiceSnapshot } from "../services/types";

type Props = {
  snapshot: InvoiceSnapshot | CreditNoteSnapshot;
};

export function InvoicePreview({ snapshot }: Props) {
  const heading =
    snapshot.documentType === "credit_note"
      ? "CREDIT NOTE"
      : snapshot.branding.taxLabel.toUpperCase();
  const accent = snapshot.branding.accentColor || "#1F4B3A";

  return (
    <div
      style={{
        border: "1px solid #d9d9d9",
        background: "#fff",
        color: "#111",
        fontFamily: "Inter, Helvetica, Arial, sans-serif",
        maxWidth: 720,
      }}
    >
      <div style={{ height: 8, background: accent }} />
      <div style={{ padding: 24 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <div>
            <div style={{ color: accent, fontWeight: 700, fontSize: 22 }}>
              {heading}
            </div>
            {snapshot.documentType === "credit_note" ? (
              <div style={{ marginTop: 4, fontSize: 13 }}>
                Original invoice: {snapshot.originalInvoiceNumber}
              </div>
            ) : null}
          </div>
          <div style={{ fontWeight: 700 }}>{snapshot.number}</div>
        </div>
        <div style={{ fontWeight: 700 }}>
          {snapshot.branding.legalName || "Your business"}
        </div>
        <div style={{ fontSize: 13, color: "#333", marginBottom: 12 }}>
          {[
            snapshot.branding.addressLine1,
            snapshot.branding.city,
            snapshot.branding.country,
          ]
            .filter(Boolean)
            .join(", ")}
          {snapshot.branding.taxId
            ? ` · ${snapshot.branding.taxIdLabel} ${snapshot.branding.taxId}`
            : ""}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13 }}>Bill to</div>
            <div style={{ fontSize: 13 }}>{snapshot.customerName}</div>
            <div style={{ fontSize: 13 }}>{snapshot.customerEmail}</div>
            <div style={{ fontSize: 13 }}>{snapshot.billingAddress.address1}</div>
            <div style={{ fontSize: 13 }}>
              {snapshot.billingAddress.city} {snapshot.billingAddress.zip}
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13 }}>Order</div>
            <div style={{ fontSize: 13 }}>{snapshot.orderName}</div>
            <div style={{ fontSize: 13 }}>
              Issued {snapshot.issuedAt.slice(0, 10)}
            </div>
            <div style={{ fontSize: 13 }}>
              {snapshot.taxesIncluded ? "Prices include tax" : "Prices exclude tax"}
            </div>
          </div>
        </div>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: 16,
            fontSize: 13,
          }}
        >
          <thead>
            <tr style={{ background: accent, color: "#fff" }}>
              <th style={{ textAlign: "left", padding: 8 }}>Item</th>
              <th style={{ textAlign: "right", padding: 8 }}>Qty</th>
              <th style={{ textAlign: "right", padding: 8 }}>Tax</th>
              <th style={{ textAlign: "right", padding: 8 }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.lineItems.map((line) => (
              <tr key={line.lineItemId} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: 8 }}>{line.title}</td>
                <td style={{ padding: 8, textAlign: "right" }}>{line.quantity}</td>
                <td style={{ padding: 8, textAlign: "right" }}>
                  {formatMoney(line.taxCents, snapshot.currency)}
                </td>
                <td style={{ padding: 8, textAlign: "right" }}>
                  {formatMoney(line.lineTotalCents, snapshot.currency)}
                </td>
              </tr>
            ))}
            {snapshot.shippingCents ? (
              <tr>
                <td style={{ padding: 8 }}>
                  {snapshot.documentType === "invoice" ? snapshot.shippingTitle : "Shipping"}
                </td>
                <td style={{ padding: 8 }}></td>
                <td style={{ padding: 8, textAlign: "right" }}>
                  {formatMoney(snapshot.shippingTaxCents, snapshot.currency)}
                </td>
                <td style={{ padding: 8, textAlign: "right" }}>
                  {formatMoney(snapshot.shippingCents, snapshot.currency)}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        <div style={{ marginTop: 16, textAlign: "right", fontSize: 13 }}>
          {snapshot.taxBreakdown.map((tax) => (
            <div key={`${tax.title}-${tax.rate}`}>
              {tax.title}: {formatMoney(tax.amountCents, snapshot.currency)}
            </div>
          ))}
          <div style={{ fontWeight: 700, marginTop: 6 }}>
            Total {formatMoney(snapshot.totalCents, snapshot.currency)}
          </div>
        </div>
        {snapshot.branding.footerNote ? (
          <div style={{ marginTop: 16, fontSize: 12, color: "#444" }}>
            {snapshot.branding.footerNote}
          </div>
        ) : null}
      </div>
    </div>
  );
}
