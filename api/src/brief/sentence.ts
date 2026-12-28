import { Facts } from './brief.types';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

/** One plain sentence built only from calculated facts; facts that are null are left out. */
export function buildSentence(symbol: string, facts: Facts | null): string {
  if (!facts) return `${symbol} did not trade on this date.`;

  const parts = [`${symbol} closed at ${rupees.format(facts.close)}`];
  if (facts.dayChangePct !== null) parts.push(describeChange(facts.dayChangePct));
  if (facts.volumeRatio !== null) {
    parts.push(`on ${facts.volumeRatio.toFixed(1)} times its 20-day average volume`);
  }
  return `${parts.join(', ')}.`;
}

function describeChange(dayChangePct: number): string {
  if (dayChangePct === 0) return 'unchanged';
  const direction = dayChangePct > 0 ? 'up' : 'down';
  const size = Math.abs(dayChangePct).toFixed(2);
  // "up 0.00%" would read as a contradiction.
  return size === '0.00' ? `${direction} less than 0.01%` : `${direction} ${size}%`;
}
