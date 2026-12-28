"""Writes prices to PostgreSQL. Safe to repeat: existing rows are updated, never duplicated."""

from collections.abc import Sequence

import psycopg

from .parsing import Price

UPSERT_INSTRUMENT = """
    INSERT INTO instruments (symbol, name, sector)
    VALUES (%s, %s, %s)
    ON CONFLICT (symbol) DO UPDATE SET name = EXCLUDED.name, sector = EXCLUDED.sector
"""

UPSERT_PRICE = """
    INSERT INTO daily_prices (symbol, trade_date, open, high, low, close, volume)
    VALUES (%s, %s, %s, %s, %s, %s, %s)
    ON CONFLICT (symbol, trade_date) DO UPDATE
       SET open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low,
           close = EXCLUDED.close, volume = EXCLUDED.volume
"""


def save_prices(database_url: str, prices: Sequence[Price]) -> None:
    """Saves everything in one transaction, so a failure leaves the database as it was."""
    instruments = {price.symbol: (price.symbol, price.name, price.sector) for price in prices}
    with psycopg.connect(database_url) as connection, connection.cursor() as cursor:
        cursor.executemany(UPSERT_INSTRUMENT, list(instruments.values()))
        cursor.executemany(
            UPSERT_PRICE,
            [(p.symbol, p.trade_date, p.open, p.high, p.low, p.close, p.volume) for p in prices],
        )


def count_prices(database_url: str) -> int:
    with psycopg.connect(database_url) as connection:
        return connection.execute("SELECT count(*) FROM daily_prices").fetchone()[0]
