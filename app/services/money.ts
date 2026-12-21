export function toCents(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }
  const numeric = typeof value === "number" ? value : Number.parseFloat(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.round(numeric * 100);
}

export function fromCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(cents);
  const dollars = Math.floor(absolute / 100);
  const remainder = absolute % 100;
  return `${sign}${dollars}.${remainder.toString().padStart(2, "0")}`;
}

export function formatMoney(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).format(cents / 100);
  } catch {
    return `${currency} ${fromCents(cents)}`;
  }
}

export function taxFromInclusive(grossCents: number, rate: number): number {
  if (rate <= 0) return 0;
  return Math.round(grossCents - grossCents / (1 + rate));
}

export function taxFromExclusive(netCents: number, rate: number): number {
  if (rate <= 0) return 0;
  return Math.round(netCents * rate);
}

export function allocateByQuantity(
  totalCents: number,
  quantity: number,
  ofQuantity: number,
): number {
  if (ofQuantity <= 0 || quantity <= 0) return 0;
  if (quantity >= ofQuantity) return totalCents;
  return Math.round((totalCents * quantity) / ofQuantity);
}
