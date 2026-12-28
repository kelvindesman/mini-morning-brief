import { Injectable } from '@nestjs/common';
import { Database } from '../database/database';
import { Instrument } from '../instruments/instruments.repository';

@Injectable()
export class WatchlistRepository {
  constructor(private readonly db: Database) {}

  findAll(): Promise<Instrument[]> {
    return this.db.query<Instrument>(
      `SELECT i.symbol, i.name, i.sector
         FROM watchlist w
         JOIN instruments i USING (symbol)
        ORDER BY i.symbol`,
    );
  }

  /** Returns false when the stock was already on the watchlist. */
  async add(symbol: string): Promise<boolean> {
    const rows = await this.db.query(
      'INSERT INTO watchlist (symbol) VALUES ($1) ON CONFLICT DO NOTHING RETURNING symbol',
      [symbol],
    );
    return rows.length > 0;
  }

  /** Returns false when the stock was not on the watchlist. */
  async remove(symbol: string): Promise<boolean> {
    const rows = await this.db.query('DELETE FROM watchlist WHERE symbol = $1 RETURNING symbol', [
      symbol,
    ]);
    return rows.length > 0;
  }
}
