export type AddressSnapshot = {
  name: string;
  company: string;
  address1: string;
  address2: string;
  city: string;
  province: string;
  zip: string;
  country: string;
  phone: string;
};

export type TaxBreakdownLine = {
  title: string;
  rate: number;
  amountCents: number;
};

export type InvoiceLineSnapshot = {
  lineItemId: string;
  title: string;
  sku: string;
  quantity: number;
  unitPriceCents: number;
  discountCents: number;
  taxCents: number;
  taxRate: number;
  taxTitle: string;
  lineTotalCents: number;
};

export type ShopBrandingSnapshot = {
  legalName: string;
  taxIdLabel: string;
  taxId: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  postcode: string;
  country: string;
  logoUrl: string;
  accentColor: string;
  taxLabel: string;
  footerNote: string;
  paymentNote: string;
  paperSize: "A4" | "Letter";
};

export type InvoiceSnapshot = {
  documentType: "invoice";
  number: string;
  issuedAt: string;
  branding: ShopBrandingSnapshot;
  orderId: string;
  orderName: string;
  processedAt: string;
  currency: string;
  taxesIncluded: boolean;
  taxExempt: boolean;
  customerName: string;
  customerEmail: string;
  billingAddress: AddressSnapshot;
  shippingAddress: AddressSnapshot;
  lineItems: InvoiceLineSnapshot[];
  shippingTitle: string;
  shippingCents: number;
  shippingTaxCents: number;
  discountCents: number;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  taxBreakdown: TaxBreakdownLine[];
};

export type CreditNoteLineSnapshot = {
  lineItemId: string;
  title: string;
  sku: string;
  quantity: number;
  unitPriceCents: number;
  taxCents: number;
  taxRate: number;
  taxTitle: string;
  lineTotalCents: number;
};

export type CreditNoteSnapshot = {
  documentType: "credit_note";
  number: string;
  issuedAt: string;
  originalInvoiceNumber: string;
  originalInvoiceId: string;
  reason: "refund" | "cancellation" | "manual";
  branding: ShopBrandingSnapshot;
  orderId: string;
  orderName: string;
  currency: string;
  taxesIncluded: boolean;
  customerName: string;
  customerEmail: string;
  billingAddress: AddressSnapshot;
  shippingAddress: AddressSnapshot;
  lineItems: CreditNoteLineSnapshot[];
  shippingCents: number;
  shippingTaxCents: number;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  taxBreakdown: TaxBreakdownLine[];
};

export type OrderAddressInput = Partial<AddressSnapshot> | null | undefined;

export type OrderLineInput = {
  id: string;
  title: string;
  sku?: string | null;
  quantity: number;
  unitPrice: string | number;
  discount?: string | number | null;
  taxLines?: Array<{
    title?: string | null;
    rate?: number | null;
    amount: string | number;
  }>;
};

export type OrderInput = {
  id: string;
  name: string;
  processedAt?: string | null;
  createdAt?: string | null;
  currency: string;
  taxesIncluded: boolean;
  taxExempt?: boolean;
  email?: string | null;
  customerName?: string | null;
  billingAddress?: OrderAddressInput;
  shippingAddress?: OrderAddressInput;
  lineItems: OrderLineInput[];
  shippingTitle?: string | null;
  shippingAmount?: string | number | null;
  shippingTaxLines?: Array<{
    title?: string | null;
    rate?: number | null;
    amount: string | number;
  }>;
  discountAmount?: string | number | null;
  taxLines?: Array<{
    title?: string | null;
    rate?: number | null;
    amount: string | number;
  }>;
  totalTax?: string | number | null;
  totalPrice?: string | number | null;
  subtotalPrice?: string | number | null;
};

export type RefundLineInput = {
  lineItemId: string;
  quantity: number;
  subtotal?: string | number | null;
  totalTax?: string | number | null;
};

export type RefundInput = {
  id: string;
  orderId: string;
  note?: string | null;
  refundLineItems: RefundLineInput[];
  shippingRefundCents?: number;
  shippingTaxRefundCents?: number;
};

export type DocumentListItem = {
  id: string;
  kind: "invoice" | "credit_note";
  number: string;
  orderName: string;
  customerName: string;
  customerEmail: string;
  currency: string;
  totalCents: number;
  issuedAt: string;
  originalInvoiceNumber?: string;
  reason?: string;
};

export type PlanState =
  | "trial"
  | "active"
  | "expired"
  | "cancelled"
  | "none";

export type Entitlement = {
  planHandle: string;
  planStatus: PlanState;
  trialEndsAt: string | null;
  canIssueDocuments: boolean;
  merchantChoosesPlan: true;
  autoUpgrade: false;
  priceUsdMonthly: 9;
  trialDays: 14;
  unlimitedOrders: true;
};
