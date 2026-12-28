/** Shapes returned by the API. */
export interface Instrument {
  symbol: string;
  name: string;
  sector: string;
}

export type FlagLevel = 'critical' | 'caution' | 'info';

export interface Flag {
  code: string;
  label: string;
  level: FlagLevel;
}

export interface Facts {
  close: number;
  dayChangePct: number | null;
  volumeRatio: number | null;
  high20: number | null;
  low20: number | null;
}

export interface BriefCard extends Instrument {
  status: 'ok' | 'not_enough_history' | 'did_not_trade';
  facts: Facts | null;
  flags: Flag[];
  sentence: string;
}

export interface Brief {
  date: string;
  dataRange: { first: string; latest: string };
  cards: BriefCard[];
}
