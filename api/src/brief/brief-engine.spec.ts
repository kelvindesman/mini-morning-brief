import { buildCard, orderCards } from './brief-engine';
import { BriefCard, TradingDay } from './brief.types';

const STOCK = { symbol: 'TEST', name: 'Test Ltd', sector: 'IT' };
const BRIEF_DATE = '2026-12-17';
const DAY_MS = 86_400_000;

/** `count` flat days (close ₹100, volume 1,000) ending the day before the brief date. */
function flatDays(count: number): TradingDay[] {
  return Array.from({ length: count }, (_, index) => ({
    date: new Date(Date.parse(BRIEF_DATE) - (count - index) * DAY_MS).toISOString().slice(0, 10),
    closePaise: 100_00,
    volume: 1000,
  }));
}

function cardFor(today: Partial<TradingDay>, previousDays = flatDays(20)): BriefCard {
  const briefDay = { date: BRIEF_DATE, closePaise: 100_00, volume: 1000, ...today };
  return buildCard(STOCK, BRIEF_DATE, [...previousDays, briefDay]);
}

const labels = (card: BriefCard) => card.flags.map((flag) => flag.label);

describe('facts', () => {
  it('calculates every fact from the brief date and the 20 days before it', () => {
    const previousDays = flatDays(20);
    previousDays[0].volume = 3000;
    previousDays[3].closePaise = 120_00;
    previousDays[7].closePaise = 90_00;
    previousDays[19].closePaise = 110_00;

    const card = cardFor({ closePaise: 112_20, volume: 2750 }, previousDays);

    expect(card.status).toBe('ok');
    expect(card.facts?.close).toBe(112.2);
    expect(card.facts?.dayChangePct).toBeCloseTo(2, 10);
    expect(card.facts?.volumeRatio).toBeCloseTo(2.5, 10);
    expect(card.facts?.high20).toBe(120);
    expect(card.facts?.low20).toBe(90);
  });

  it('ignores days older than the 20-day window', () => {
    const previousDays = flatDays(21);
    previousDays[0] = { ...previousDays[0], closePaise: 500_00, volume: 1_000_000 };
    expect(cardFor({}, previousDays).facts).toMatchObject({ high20: 100, volumeRatio: 1 });
  });

  it('has no volume ratio when the previous 20 days had no volume', () => {
    const previousDays = flatDays(20).map((day) => ({ ...day, volume: 0 }));
    const card = cardFor({}, previousDays);
    expect(card.facts?.volumeRatio).toBeNull();
    expect(card.flags).toEqual([]);
  });
});

describe('move flags', () => {
  it.each([
    [105_00, 'Large move', 'critical'],
    [95_00, 'Large move', 'critical'],
    [104_99, 'Notable move', 'caution'],
    [95_01, 'Notable move', 'caution'],
    [102_00, 'Notable move', 'caution'],
    [98_00, 'Notable move', 'caution'],
  ])('a close of %i paise after 10000 gives %s', (closePaise, label, level) => {
    expect(cardFor({ closePaise }).flags[0]).toMatchObject({ label, level });
  });

  it.each([101_99, 98_01, 100_00])('a close of %i paise after 10000 gives none', (closePaise) => {
    const flags = labels(cardFor({ closePaise }));
    expect(flags).not.toContain('Large move');
    expect(flags).not.toContain('Notable move');
  });

  it('flags every exact 5% move, including those that floating point puts below 5', () => {
    const previousCloses = Array.from({ length: 500 }, (_, index) => (index + 1) * 20);
    const lostByFloats = previousCloses.filter((previous) => {
      const [before, after] = [previous / 100, (previous * 1.05) / 100];
      return ((after - before) / before) * 100 < 5;
    });
    expect(lostByFloats.length).toBeGreaterThan(0);

    for (const previous of previousCloses) {
      const previousDays = flatDays(20).map((day) => ({ ...day, closePaise: previous }));
      const card = cardFor({ closePaise: previous + previous / 20 }, previousDays);
      expect(labels(card)).toContain('Large move');
    }
  });
});

describe('volume flag', () => {
  it('flags a ratio of exactly 2.0', () => {
    expect(cardFor({ volume: 2000 }).flags).toEqual([
      { code: 'volume_spike', label: 'Volume spike', level: 'caution' },
    ]);
  });

  it('does not flag a ratio just below 2.0', () => {
    expect(cardFor({ volume: 1999 }).flags).toEqual([]);
  });
});

describe('20-day range flags', () => {
  it('flags a close above the 20-day high', () => {
    expect(cardFor({ closePaise: 100_01 }).flags).toEqual([
      { code: 'new_20_day_high', label: 'New 20-day high', level: 'info' },
    ]);
  });

  it('flags a close below the 20-day low', () => {
    expect(cardFor({ closePaise: 99_99 }).flags).toEqual([
      { code: 'new_20_day_low', label: 'New 20-day low', level: 'info' },
    ]);
  });

  it('does not flag a close equal to the high and low', () => {
    expect(cardFor({ closePaise: 100_00 }).flags).toEqual([]);
  });
});

it('gives a stock every flag it qualifies for', () => {
  expect(labels(cardFor({ closePaise: 106_00, volume: 2600 }))).toEqual([
    'Large move',
    'Volume spike',
    'New 20-day high',
  ]);
});

describe('incomplete data', () => {
  it('reports not enough history with 20 trading days, without flags even on a big move', () => {
    const card = cardFor({ closePaise: 150_00, volume: 9000 }, flatDays(19));
    expect(card.status).toBe('not_enough_history');
    expect(card.flags).toEqual([]);
    expect(card.facts).toMatchObject({ close: 150, volumeRatio: null, high20: null, low20: null });
  });

  it('has enough history with exactly 21 trading days', () => {
    expect(cardFor({}, flatDays(20)).status).toBe('ok');
  });

  it('handles the first trading day of a stock', () => {
    const card = cardFor({}, []);
    expect(card).toMatchObject({ status: 'not_enough_history', facts: { dayChangePct: null } });
    expect(card.sentence).toBe('TEST closed at ₹100.00.');
  });

  it('does not reuse an older close when the stock did not trade on the brief date', () => {
    const card = buildCard(STOCK, BRIEF_DATE, flatDays(30));
    expect(card).toMatchObject({ status: 'did_not_trade', facts: null, flags: [] });
    expect(card.sentence).toBe('TEST did not trade on this date.');
  });
});

describe('sentence', () => {
  it('states the close, the change and the volume ratio', () => {
    const previousDays = flatDays(20).map((day) => ({ ...day, closePaise: 1368_91 }));
    expect(cardFor({ closePaise: 1412_71, volume: 2600 }, previousDays).sentence).toBe(
      'TEST closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.',
    );
  });

  it('says down for a fall and unchanged for no move', () => {
    expect(cardFor({ closePaise: 97_00 }).sentence).toContain('down 3.00%');
    expect(cardFor({}).sentence).toContain('unchanged');
  });

  it('does not round a tiny move to 0.00%', () => {
    const previousDays = flatDays(20).map((day) => ({ ...day, closePaise: 1827_47 }));
    expect(cardFor({ closePaise: 1827_50 }, previousDays).sentence).toContain(
      'up less than 0.01%',
    );
  });
});

describe('ordering', () => {
  const named = (symbol: string, card: BriefCard): BriefCard => ({ ...card, symbol });
  const order = (cards: BriefCard[]) => orderCards(cards).map((card) => card.symbol);

  it('sorts by highest flag level: critical, caution, info, none', () => {
    const cards = [
      named('NONE', cardFor({})),
      named('INFO', cardFor({ closePaise: 101_00 })),
      named('CRITICAL', cardFor({ closePaise: 106_00 })),
      named('CAUTION', cardFor({ volume: 5000 })),
    ];
    expect(order(cards)).toEqual(['CRITICAL', 'CAUTION', 'INFO', 'NONE']);
  });

  it('sorts by size of the day change within a level, whatever the direction', () => {
    const cards = [
      named('UP6', cardFor({ closePaise: 106_00 })),
      named('DOWN9', cardFor({ closePaise: 91_00 })),
      named('UP7', cardFor({ closePaise: 107_00 })),
    ];
    expect(order(cards)).toEqual(['DOWN9', 'UP7', 'UP6']);
  });

  it('puts a stock that did not trade after a flat one, then falls back to the symbol', () => {
    const cards = [
      named('IDLE', buildCard(STOCK, BRIEF_DATE, flatDays(30))),
      named('FLAT_B', cardFor({})),
      named('FLAT_A', cardFor({})),
    ];
    expect(order(cards)).toEqual(['FLAT_A', 'FLAT_B', 'IDLE']);
  });
});
