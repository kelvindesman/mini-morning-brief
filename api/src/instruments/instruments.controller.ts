import { Controller, Get } from '@nestjs/common';
import { Instrument, InstrumentsRepository } from './instruments.repository';

@Controller('instruments')
export class InstrumentsController {
  constructor(private readonly instruments: InstrumentsRepository) {}

  @Get()
  list(): Promise<Instrument[]> {
    return this.instruments.findAll();
  }
}
