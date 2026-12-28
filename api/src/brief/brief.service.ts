import { Injectable, NotFoundException } from '@nestjs/common';
import { WatchlistRepository } from '../watchlist/watchlist.repository';
import { buildCard, orderCards, REQUIRED_DAYS } from './brief-engine';
import { Brief } from './brief.types';
import { PricesRepository } from './prices.repository';

@Injectable()
export class BriefService {
  constructor(
    private readonly prices: PricesRepository,
    private readonly watchlist: WatchlistRepository,
  ) {}

  async getBrief(requestedDate?: string): Promise<Brief> {
    const dataRange = await this.prices.findDateRange();
    if (!dataRange) throw new NotFoundException('No price data has been imported yet');

    if (requestedDate && !(await this.prices.hasPricesOn(requestedDate))) {
      throw new NotFoundException(
        `No price data for ${requestedDate}. Trading days run from ${dataRange.first} to ${dataRange.latest}`,
      );
    }

    const date = requestedDate ?? dataRange.latest;
    const stocks = await this.watchlist.findAll();
    const symbols = stocks.map((stock) => stock.symbol);
    const history = await this.prices.findHistory(symbols, date, REQUIRED_DAYS);
    const cards = stocks.map((stock) => buildCard(stock, date, history.get(stock.symbol) ?? []));
    return { date, dataRange, cards: orderCards(cards) };
  }
}
