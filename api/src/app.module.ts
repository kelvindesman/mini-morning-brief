import { Module } from '@nestjs/common';
import { BriefController } from './brief/brief.controller';
import { BriefService } from './brief/brief.service';
import { PricesRepository } from './brief/prices.repository';
import { Database } from './database/database';
import { InstrumentsController } from './instruments/instruments.controller';
import { InstrumentsRepository } from './instruments/instruments.repository';
import { WatchlistController } from './watchlist/watchlist.controller';
import { WatchlistRepository } from './watchlist/watchlist.repository';
import { WatchlistService } from './watchlist/watchlist.service';

@Module({
  controllers: [InstrumentsController, WatchlistController, BriefController],
  providers: [
    Database,
    InstrumentsRepository,
    WatchlistRepository,
    WatchlistService,
    PricesRepository,
    BriefService,
  ],
})
export class AppModule {}
