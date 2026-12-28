import { IsOptional, ValidateBy } from 'class-validator';

export function isCalendarDate(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  // JavaScript rolls 30 February over to March, so check that the date survives a round trip.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

export class BriefQueryDto {
  @IsOptional()
  @ValidateBy({
    name: 'isCalendarDate',
    validator: {
      validate: isCalendarDate,
      defaultMessage: () => 'date must be a real date in YYYY-MM-DD format',
    },
  })
  date?: string;
}
