export function formatCurrency(amount: number, fractionDigits: 0 | 2 = 2): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

/** Axis-tick form: $1.2M, $850K, -$12K. */
export function formatCompactCurrency(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  });
}

export function formatSignedCurrency(amount: number, fractionDigits: 0 | 2 = 2): string {
  const formatted = formatCurrency(Math.abs(amount), fractionDigits);
  return amount < 0 ? `-${formatted}` : `+${formatted}`;
}
