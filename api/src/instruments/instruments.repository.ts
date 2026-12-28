import { Injectable } from '@nestjs/common';
import { Database } from '../database/database';

export interface Instrument {
  symbol: string;
  name: string;
  sector: string;
}

@Injectable()
export class InstrumentsRepository {
  constructor(private readonly db: Database) {}

  findAll(): Promise<Instrument[]> {
    return this.db.query<Instrument>('SELECT symbol, name, sector FROM instruments ORDER BY symbol');
  }

  async findBySymbol(symbol: string): Promise<Instrument | undefined> {
    const [instrument] = await this.db.query<Instrument>(
      'SELECT symbol, name, sector FROM instruments WHERE symbol = $1',
      [symbol],
    );
    return instrument;
  }
}
