/**
 * Runs the real API against a real database that holds the sample data.
 * Needs DATABASE_URL, with migrations applied and data/prices.csv imported.
 */
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { Database } from '../src/database/database';

let app: INestApplication;
const api = () => request(app.getHttpServer());

beforeAll(async () => {
  app = await NestFactory.create(AppModule);
  configureApp(app);
  await app.init();
});

beforeEach(async () => {
  await app.get(Database).query('DELETE FROM watchlist');
});

afterAll(async () => {
  await app.close();
});

async function watchEverything(): Promise<void> {
  const { body: instruments } = await api().get('/instruments').expect(200);
  for (const { symbol } of instruments) await api().post('/watchlist').send({ symbol }).expect(201);
}

describe('watchlist', () => {
  it('adds, lists and removes a stock', async () => {
    await api().post('/watchlist').send({ symbol: 'alphaeng' }).expect(201);
    const { body } = await api().get('/watchlist').expect(200);
    expect(body).toEqual([
      { symbol: 'ALPHAENG', name: 'Alpha Engineering Ltd', sector: 'Capital Goods' },
    ]);
    await api().delete('/watchlist/ALPHAENG').expect(204);
    await api().get('/watchlist').expect(200, []);
  });

  it('explains what is wrong with a bad request', async () => {
    const unknown = await api().post('/watchlist').send({ symbol: 'NOPE' }).expect(404);
    expect(unknown.body.message).toBe('Unknown symbol: NOPE');

    await api().post('/watchlist').send({}).expect(400);
    await api().post('/watchlist').send({ symbol: 'a b' }).expect(400);
    await api().delete('/watchlist/ALPHAENG').expect(404);

    await api().post('/watchlist').send({ symbol: 'ALPHAENG' }).expect(201);
    await api().post('/watchlist').send({ symbol: 'ALPHAENG' }).expect(409);
  });
});

describe('brief', () => {
  // Expected values were worked out from the CSV by a separate script, not by the engine.
  it('matches the sample data on the latest date, in order', async () => {
    await watchEverything();
    const { body } = await api().get('/brief').expect(200);

    expect(body.date).toBe('2026-12-17');
    const summary = body.cards.map((card: any) => [
      card.symbol,
      card.facts.close,
      Number(card.facts.dayChangePct.toFixed(4)),
      card.facts.volumeRatio && Number(card.facts.volumeRatio.toFixed(4)),
      card.facts.high20,
      card.facts.low20,
      card.flags.map((flag: any) => flag.code).join(' '),
    ]);
    expect(summary).toEqual([
      ['DELTAPOWER', 337.43, -6.402, 3.0587, 360.51, 333.4, 'large_move volume_spike'],
      ['FALCONIT', 1636.92, 5.7818, 1.0067, 1592.95, 1494.95, 'large_move new_20_day_high'],
      ['ALPHAENG', 1412.71, 3.1996, 2.6422, 1385.55, 1274, 'notable_move volume_spike new_20_day_high'],
      ['BHARATCHEM', 702.29, -0.8485, 1.1751, 708.3, 675.98, ''],
      ['CORALBANK', 771.4, 0.4009, 0.9168, 811.7, 768.32, ''],
      ['GANGAPHARMA', 816.95, 0.2208, 1.188, 856.76, 793.81, ''],
      ['HORIZONAUTO', 466.44, 0.045, null, null, null, ''],
      ['EVERGREENFMCG', 1827.5, 0.0016, 1.108, 1903.64, 1825.12, ''],
    ]);
    expect(body.cards[6].status).toBe('not_enough_history');
  });

  it('says so when a stock did not trade on the date', async () => {
    await api().post('/watchlist').send({ symbol: 'GANGAPHARMA' }).expect(201);
    const { body } = await api().get('/brief?date=2026-12-04').expect(200);
    expect(body.cards[0]).toMatchObject({ status: 'did_not_trade', facts: null });
  });

  it('is empty for an empty watchlist', async () => {
    const { body } = await api().get('/brief').expect(200);
    expect(body.cards).toEqual([]);
  });

  it('rejects dates it cannot use', async () => {
    await api().get('/brief?date=2026-13-01').expect(400);
    await api().get('/brief?date=yesterday').expect(400);
    const weekend = await api().get('/brief?date=2026-12-13').expect(404);
    expect(weekend.body.message).toContain('No price data for 2026-12-13');
  });
});
