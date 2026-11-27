export type PricingSettings = {
  taxBp: number;
  pricesIncludeTax: boolean;
  serviceBp: number;
  serviceEnabled: boolean;
};

export type Totals = { subtotal: number; service: number; tax: number; tip: number; total: number };

/**
 * Service charge applies to table orders only. Tip is a % of the subtotal.
 * When prices include tax the tax figure is informational (already inside the subtotal).
 */
export function computeTotals(
  s: PricingSettings,
  subtotal: number,
  opts: { type: "table" | "pickup"; tipPct: number }
): Totals {
  const service = s.serviceEnabled && opts.type === "table" ? Math.round((subtotal * s.serviceBp) / 10000) : 0;
  const tip = Math.round((subtotal * Math.max(0, opts.tipPct)) / 100);
  let tax: number;
  let total: number;
  if (s.pricesIncludeTax) {
    tax = Math.round(((subtotal + service) * s.taxBp) / (10000 + s.taxBp));
    total = subtotal + service + tip;
  } else {
    tax = Math.round(((subtotal + service) * s.taxBp) / 10000);
    total = subtotal + service + tax + tip;
  }
  return { subtotal, service, tax, tip, total };
}

export function bpToPct(bp: number) {
  const v = bp / 100;
  return Number.isInteger(v) ? `${v}%` : `${v.toFixed(1)}%`;
}
