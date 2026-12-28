# Mini Morning Brief

Follow a few stocks and get a short, fact-only brief for each one: the close, the day change, the volume against its average, the 20-day range, and flags when written rules are met. It never says buy, sell or hold, and it predicts nothing.

**Live demo:** <https://mini-morning-brief-web-three.vercel.app> (API: <https://mini-morning-brief-api-pearl.vercel.app/brief>)

## Run it

You need Docker.

```bash
docker compose up --build
```

This starts PostgreSQL, applies the migrations, imports `data/prices.csv`, then starts the API and the web app.

- Web app: <http://localhost:3000>. The watchlist starts empty, so add stocks on the **Watchlist** page first.
- API: <http://localhost:4000>

To import again (safe to repeat): `docker compose run --rm import`

<details>
<summary>Run it without Docker</summary>

You need Node.js 22, pnpm 10, [uv](https://docs.astral.sh/uv/) and a PostgreSQL database.

```bash
pnpm install
export DATABASE_URL=postgres://brief:brief@localhost:5432/brief   # your database
pnpm --filter api migrate
(cd importer && uv run python -m morning_brief_import ../data/prices.csv)
pnpm --filter api dev                                  # port 4000
API_URL=http://localhost:4000 pnpm --filter web dev    # port 3000, in a second terminal
```

</details>

## Test it

```bash
pnpm test                             # brief engine
(cd importer && uv run pytest)        # import job

# With docker compose running. These two empty the watchlist.
DATABASE_URL=postgres://brief:brief@localhost:5432/brief pnpm --filter api test:integration
pnpm --filter web exec playwright test
```

The GitHub Actions workflow in `.github/workflows/ci.yml` runs all of these on every push, against the app started with `docker compose up`.

## Hosting

`web/` and `api/` are two Vercel projects, deployed with the Vercel command line. The database is Neon PostgreSQL. All three are in Singapore, so each brief needs only short trips between them. Migrations and the import are run from a developer machine with `DATABASE_URL` set to the Neon address.

## Where things live

| Part | Path |
| --- | --- |
| Import job (Python) | `importer/morning_brief_import/`: `parsing.py` checks rows, `storage.py` writes them |
| Database migrations | `api/migrations/` |
| Brief engine | `api/src/brief/`: `brief-engine.ts` (facts, ordering), `flags.ts` (rules), `sentence.ts` |
| API (NestJS) | `api/src/`: one folder each for `instruments`, `watchlist` and `brief` |
| Web app (Next.js) | `web/app/` (pages), `web/components/`, `web/lib/api.ts` (all API calls) |

## API

| Request | Result | Errors |
| --- | --- | --- |
| `GET /instruments` | All stocks | |
| `GET /watchlist` | Stocks on the watchlist | |
| `POST /watchlist` with `{"symbol": "ALPHAENG"}` | `201` and the stock | `400` malformed, `404` unknown symbol, `409` already added |
| `DELETE /watchlist/ALPHAENG` | `204` | `400` malformed, `404` not on the watchlist |
| `GET /brief?date=2026-12-17` | The brief. Without `date`, the latest date in the data | `400` not a real date, `404` no data for that date |

Errors look like `{"statusCode": 404, "message": "Unknown symbol: NOPE", "error": "Not Found"}`.

## Bad rows

The sample file has 445 rows. The import keeps 441, and logs the line, reason and values of the 4 it skips:

| Line | Problem |
| --- | --- |
| 145 | BHARATCHEM, 11 Dec: volume is blank |
| 153 | ALPHAENG, 4 Nov: exact duplicate of line 7 |
| 395 | EVERGREENFMCG, 4 Dec: close is −5, and high is below low |
| 322 | CORALBANK: the date is 2026-13-01 |

I skip bad rows and never repair them. A guessed price would flow into a brief that promises facts.

Rows are validated **before** duplicates are removed. That order matters: lines 145 and 395 each have a valid row for the same stock and day elsewhere in the file (lines 176 and 177). Removing duplicates first could have kept the broken row and lost the good one.

If two valid rows disagree about the same stock and day, the first one is kept and the other is logged as a conflict. The sample file has no such case.

## Key decisions

- **Prices are whole paise in the engine.** Rules such as "5% or more" are then compared in whole numbers, so a move of exactly 5% cannot be missed through floating-point error.
- **Flags use unrounded values.** EVERGREENFMCG moved 1.998% on 16 Nov. It is displayed as 2.00% but has no "Notable move" flag, because the rule says 2% or more.
- **The engine is pure functions.** It receives rows and returns cards, so its tests need no database.
- **The primary key is (symbol, date).** The import upserts on it in one transaction. Running it twice cannot create duplicates, a corrected file updates old values, and a failure leaves the data unchanged.
- **The browser never calls the API directly.** Next.js does, on the server. This avoids CORS and keeps the API address out of the browser.

## How I read the unclear parts of the brief

- **Not enough history:** the card shows this label and no flags. It still shows the close and day change, which do not need 20 days. Its day change also sets its place in the order.
- **A stock that did not trade on the brief date** (GANGAPHARMA on 4 Dec) shows "Did not trade". Showing its previous close would present old data as current.
- **"Size of the day change"** ignores direction, so −6.4% comes before +5.8%. Ties are ordered by symbol.

## Optional extras

I added a date picker and a GitHub Actions workflow.

## With more time

- Share the API response types with the web app. They are currently written twice (`api/src/brief/brief.types.ts` and `web/lib/types.ts`).
- Store each import and its skipped rows in the database, so data quality can be followed over time.
- Add authentication and one watchlist per user. The live demo has a single watchlist that anyone can change.
- Offer only trading days in the date picker. A weekend currently gives a clear message instead.

## How it was built

It took about 2 hours. I used Claude Code as the coding tool. The expected values in `api/test/api.integration.ts` were checked with a separate script that recalculates the brief from the CSV.
