import { Instrument } from '../instruments/instruments.repository';
import { BriefCard, Facts, FlagLevel, TradingDay } from './brief.types';
import { findFlags } from './flags';
import { buildSentence } from './sentence';

const LOOKBACK_DAYS = 20;
/** The brief date itself plus the 20 trading days before it. */
export const REQUIRED_DAYS = LOOKBACK_DAYS + 1;

const LEVEL_RANK: Record<FlagLevel, number> = { critical: 3, caution: 2, info: 1 };

/**
 * Builds one card. `days` is the stock's trading history up to the brief date, oldest first;
 * days older than the lookback window are ignored.
 */
export function buildCard(stock: Instrument, briefDate: string, days: TradingDay[]): BriefCard {
  const today = days[days.length - 1];
  if (today?.date !== briefDate) {
    return toCard(stock, { status: 'did_not_trade', facts: null, flags: [] });
  }

  const previousDays = days.slice(0, -1).slice(-LOOKBACK_DAYS);
  if (previousDays.length < LOOKBACK_DAYS) {
    return toCard(stock, {
      status: 'not_enough_history',
      facts: calculateShortHistoryFacts(today, previousDays),
      flags: [],
    });
  }

  return toCard(stock, {
    status: 'ok',
    facts: calculateFacts(today, previousDays),
    flags: findFlags(today, previousDays),
  });
}

/** Highest flag level first, then the largest day change in either direction, then symbol. */
export function orderCards(cards: BriefCard[]): BriefCard[] {
  return [...cards].sort(
    (a, b) =>
      highestLevel(b) - highestLevel(a) ||
      moveSize(b) - moveSize(a) ||
      a.symbol.localeCompare(b.symbol),
  );
}

function toCard(
  stock: Instrument,
  result: Pick<BriefCard, 'status' | 'facts' | 'flags'>,
): BriefCard {
  return { ...stock, ...result, sentence: buildSentence(stock.symbol, result.facts) };
}

function calculateFacts(today: TradingDay, previousDays: TradingDay[]): Facts {
  const closes = previousDays.map((day) => day.closePaise);
  return {
    close: today.closePaise / 100,
    dayChangePct: calculateDayChange(today, previousDays),
    volumeRatio: calculateVolumeRatio(today, previousDays),
    high20: Math.max(...closes) / 100,
    low20: Math.min(...closes) / 100,
  };
}

/** The close and day change need no 20-day window, so they are still true and worth showing. */
function calculateShortHistoryFacts(today: TradingDay, previousDays: TradingDay[]): Facts {
  return {
    close: today.closePaise / 100,
    dayChangePct: calculateDayChange(today, previousDays),
    volumeRatio: null,
    high20: null,
    low20: null,
  };
}

function calculateDayChange(today: TradingDay, previousDays: TradingDay[]): number | null {
  const previousDay = previousDays[previousDays.length - 1];
  if (!previousDay) return null;
  return ((today.closePaise - previousDay.closePaise) / previousDay.closePaise) * 100;
}

function calculateVolumeRatio(today: TradingDay, previousDays: TradingDay[]): number | null {
  const totalVolume = previousDays.reduce((sum, day) => sum + day.volume, 0);
  return totalVolume === 0 ? null : today.volume / (totalVolume / previousDays.length);
}

function highestLevel(card: BriefCard): number {
  return Math.max(0, ...card.flags.map((flag) => LEVEL_RANK[flag.level]));
}

function moveSize(card: BriefCard): number {
  const dayChangePct = card.facts?.dayChangePct ?? null;
  // A stock with no day change to compare sorts below one that was flat.
  return dayChangePct === null ? -1 : Math.abs(dayChangePct);
}
