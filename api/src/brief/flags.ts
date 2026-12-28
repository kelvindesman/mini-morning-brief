import { Flag, TradingDay } from './brief.types';

const LARGE_MOVE_PCT = 5;
const NOTABLE_MOVE_PCT = 2;
const VOLUME_SPIKE_RATIO = 2;

/**
 * Applies the flag rules. `previousDays` must not be empty.
 *
 * Each rule is multiplied out so that it compares whole numbers. A move of exactly 5%, or a
 * ratio of exactly 2.0, is therefore never lost to floating-point error.
 */
export function findFlags(today: TradingDay, previousDays: TradingDay[]): Flag[] {
  return [
    findMoveFlag(today, previousDays[previousDays.length - 1]),
    findVolumeFlag(today, previousDays),
    findRangeFlag(today, previousDays),
  ].filter((flag): flag is Flag => flag !== null);
}

function findMoveFlag(today: TradingDay, previousDay: TradingDay): Flag | null {
  const move = Math.abs(today.closePaise - previousDay.closePaise) * 100;
  if (move >= LARGE_MOVE_PCT * previousDay.closePaise) {
    return { code: 'large_move', label: 'Large move', level: 'critical' };
  }
  if (move >= NOTABLE_MOVE_PCT * previousDay.closePaise) {
    return { code: 'notable_move', label: 'Notable move', level: 'caution' };
  }
  return null;
}

function findVolumeFlag(today: TradingDay, previousDays: TradingDay[]): Flag | null {
  const totalVolume = previousDays.reduce((sum, day) => sum + day.volume, 0);
  const isSpike =
    totalVolume > 0 && today.volume * previousDays.length >= VOLUME_SPIKE_RATIO * totalVolume;
  return isSpike ? { code: 'volume_spike', label: 'Volume spike', level: 'caution' } : null;
}

function findRangeFlag(today: TradingDay, previousDays: TradingDay[]): Flag | null {
  const closes = previousDays.map((day) => day.closePaise);
  if (today.closePaise > Math.max(...closes)) {
    return { code: 'new_20_day_high', label: 'New 20-day high', level: 'info' };
  }
  if (today.closePaise < Math.min(...closes)) {
    return { code: 'new_20_day_low', label: 'New 20-day low', level: 'info' };
  }
  return null;
}
