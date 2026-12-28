import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Instrument } from '../instruments/instruments.repository';
import { SymbolDto } from './symbol.dto';
import { WatchlistService } from './watchlist.service';

@Controller('watchlist')
export class WatchlistController {
  constructor(private readonly watchlist: WatchlistService) {}

  @Get()
  list(): Promise<Instrument[]> {
    return this.watchlist.list();
  }

  @Post()
  add(@Body() body: SymbolDto): Promise<Instrument> {
    return this.watchlist.add(body.symbol);
  }

  @Delete(':symbol')
  @HttpCode(204)
  remove(@Param() params: SymbolDto): Promise<void> {
    return this.watchlist.remove(params.symbol);
  }
}
