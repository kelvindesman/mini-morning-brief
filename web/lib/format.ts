const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export const formatPrice = (value: number): string => rupees.format(value);

export function formatChange(percent: number): string {
  const sign = percent > 0 ? '+' : percent < 0 ? '−' : '';
  return `${sign}${Math.abs(percent).toFixed(2)}%`;
}

export const formatRatio = (ratio: number): string => `${ratio.toFixed(2)}×`;

/** "2026-12-17" becomes "17 Dec 2026". */
export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
