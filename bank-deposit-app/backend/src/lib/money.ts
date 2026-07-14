// Amounts cross the API boundary as decimal dollars (e.g. 12.50) but are
// stored and summed internally as integer cents to avoid float drift.
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function toDollars(cents: number): number {
  return Math.round(cents) / 100;
}
