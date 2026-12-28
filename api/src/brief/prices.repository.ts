import { Injectable } from '@nestjs/common';
import { Database } from '../database/database';
import { TradingDay } from './brief.types';

interface PriceRow {
  symbol: string;
  date: string;
  close_paise: number;
  volume: string;
}

@Injectable()
export class PricesRepository {
  constructor(private readonly db: Database) {}

  /** First and latest dates in the data, or null when nothing has been imported. */
  async findDateRange(): Promise<{ first: string; latest: string } | null> {
    const [range] = await this.db.query<{ first: string | null; latest: string | null }>(
      'SELECT min(trade_date)::text AS first, max(trade_date)::text AS latest FROM daily_prices',
    );
    return range.first && range.latest ? { first: range.first, latest: range.latest } : null;
  }

  async hasPricesOn(date: string): Promise<boolean> {
    const rows = await this.db.query('SELECT 1 FROM daily_prices WHERE trade_date = $1 LIMIT 1', [
      date,
    ]);
    return rows.length > 0;
  }

  /** The last `limit` trading days of each symbol up to and including `date`, oldest first. */
  async findHistory(
    symbols: string[],
    date: string,
    limit: number,
  ): Promise<Map<string, TradingDay[]>> {
    const rows = await this.db.query<PriceRow>(
      `SELECT p.symbol,
              p.trade_date::text AS date,
              (p.close * 100)::int AS close_paise,
              p.volume
         FROM unnest($1::text[]) AS wanted (symbol)
        CROSS JOIN LATERAL (
              SELECT * FROM daily_prices
               WHERE symbol = wanted.symbol AND trade_date <= $2
               ORDER BY trade_date DESC
               LIMIT $3
              ) AS p
        ORDER BY p.symbol, p.trade_date`,
      [symbols, date, limit],
    );

    const history = new Map<string, TradingDay[]>(symbols.map((symbol) => [symbol, []]));
    for (const row of rows) {
      history.get(row.symbol)?.push({
        date: row.date,
        closePaise: row.close_paise,
        volume: Number(row.volume),
      });
    }
    return history;
  }
}
