import { isCalendarDate } from './brief-query.dto';

describe('isCalendarDate', () => {
  it.each(['2026-12-17', '2028-02-29'])('accepts %s', (date) => {
    expect(isCalendarDate(date)).toBe(true);
  });

  it.each([['2026-13-01'], ['2026-02-30'], ['17-12-2026'], ['2026-12-17T00:00'], [''], [null]])(
    'rejects %p',
    (date) => {
      expect(isCalendarDate(date)).toBe(false);
    },
  );
});
