import type { ShopBrandingSnapshot } from "./types";

export type BrandingSource = {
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
  paperSize: string;
};

export function brandingFromShop(
  shop: BrandingSource & Record<string, unknown>,
): ShopBrandingSnapshot {
  return {
    legalName: shop.legalName,
    taxIdLabel: shop.taxIdLabel,
    taxId: shop.taxId,
    addressLine1: shop.addressLine1,
    addressLine2: shop.addressLine2,
    city: shop.city,
    region: shop.region,
    postcode: shop.postcode,
    country: shop.country,
    logoUrl: shop.logoUrl,
    accentColor: shop.accentColor,
    taxLabel: shop.taxLabel,
    footerNote: shop.footerNote,
    paymentNote: shop.paymentNote,
    paperSize: shop.paperSize === "Letter" ? "Letter" : "A4",
  };
}
