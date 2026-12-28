import { Controller, Get, Query } from '@nestjs/common';
import { BriefQueryDto } from './brief-query.dto';
import { BriefService } from './brief.service';
import { Brief } from './brief.types';

@Controller('brief')
export class BriefController {
  constructor(private readonly briefs: BriefService) {}

  @Get()
  get(@Query() query: BriefQueryDto): Promise<Brief> {
    return this.briefs.getBrief(query.date);
  }
}
