/**
 * One way to write money, everywhere.
 *
 * The Accounting KPI row used to read `$0.00`, `L 0`, `L 0`, `L 0`, `0` — two
 * currencies, two precisions, and a lempira written as a bare `L`. On a screen
 * about money that was the least consistent thing on it, because half the call
 * sites used the page's own `fmt` and half wrote `L ${n.toLocaleString()}` by
 * hand, which drops the cents.
 *
 * So: always two decimals, always a grouped thousands separator, and the symbol
 * decided here rather than at each call site. Pair with `tabular-nums` wherever
 * these end up in a column.
 */

export type Currency = "USD" | "HNL";

const SYMBOL: Record<Currency, string> = { USD: "$", HNL: "L " };

const grouped = (n: number, min: number, max: number) =>
  n.toLocaleString(undefined, { minimumFractionDigits: min, maximumFractionDigits: max });

/**
 * `$1,284.00` · `L 31,420.00`. A non-finite amount renders as an em dash
 * rather than `NaN` — a figure the app could not work out is not a figure of
 * zero, and saying so is the whole point of the KPI tiles.
 */
export function money(amount: number, currency: Currency = "USD"): string {
  if (!Number.isFinite(amount)) return "—";
  const sign = amount < 0 ? "-" : "";
  return `${sign}${SYMBOL[currency]}${grouped(Math.abs(amount), 2, 2)}`;
}

/**
 * For a KPI tile, where the cents cost more room than they earn: `$4,210` up
 * to a thousand-fold, `L 1.2M` above it. The exact figure still belongs on the
 * record itself — this is the glance, not the ledger.
 */
export function moneyShort(amount: number, currency: Currency = "USD"): string {
  if (!Number.isFinite(amount)) return "—";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  const sym = SYMBOL[currency];
  if (abs >= 1_000_000) return `${sign}${sym}${grouped(abs / 1_000_000, 1, 1)}M`;
  return `${sign}${sym}${grouped(abs, 0, 0)}`;
}

/** A plain count: `1,284`. Here so figures and money share one rounding rule. */
export function count(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return grouped(n, 0, 0);
}
