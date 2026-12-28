import { Instrument } from '../instruments/instruments.repository';

export type FlagLevel = 'critical' | 'caution' | 'info';

export type FlagCode =
  | 'large_move'
  | 'notable_move'
  | 'volume_spike'
  | 'new_20_day_high'
  | 'new_20_day_low';

export interface Flag {
  code: FlagCode;
  label: string;
  level: FlagLevel;
}

/** Prices are whole paise (₹1 = 100), so rule thresholds compare exactly. */
export interface TradingDay {
  date: string;
  closePaise: number;
  volume: number;
}

/** Unrounded. A fact is null when the data cannot support it. */
export interface Facts {
  close: number;
  dayChangePct: number | null;
  volumeRatio: number | null;
  high20: number | null;
  low20: number | null;
}

export type CardStatus = 'ok' | 'not_enough_history' | 'did_not_trade';

export interface BriefCard extends Instrument {
  status: CardStatus;
  facts: Facts | null;
  flags: Flag[];
  sentence: string;
}

export interface Brief {
  date: string;
  dataRange: { first: string; latest: string };
  cards: BriefCard[];
}
