"""Turns raw CSV rows into valid prices, and explains every row it rejects."""

from collections.abc import Iterable
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

COLUMNS = ["date", "symbol", "name", "sector", "open", "high", "low", "close", "volume"]


@dataclass(frozen=True)
class Price:
    trade_date: date
    symbol: str
    name: str
    sector: str
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: int


@dataclass(frozen=True)
class SkippedRow:
    line: int
    reason: str
    row: dict[str, str]


@dataclass
class ParseResult:
    prices: list[Price] = field(default_factory=list)
    skipped: list[SkippedRow] = field(default_factory=list)


class InvalidRow(ValueError):
    """The row cannot be trusted; the message says why."""


def parse_rows(numbered_rows: Iterable[tuple[int, dict[str, str]]]) -> ParseResult:
    """Validates before removing duplicates, so a bad row can never displace a good one."""
    result = ParseResult()
    first_seen: dict[tuple[str, date], Price] = {}

    for line, row in numbered_rows:
        try:
            price = parse_price(row)
        except InvalidRow as error:
            result.skipped.append(SkippedRow(line, str(error), row))
            continue

        key = (price.symbol, price.trade_date)
        if key in first_seen:
            is_same = first_seen[key] == price
            reason = "exact duplicate" if is_same else "conflicts with an earlier valid row"
            result.skipped.append(SkippedRow(line, reason, row))
            continue

        first_seen[key] = price
        result.prices.append(price)

    return result


def parse_price(row: dict[str, str]) -> Price:
    price = Price(
        trade_date=_parse_date(row),
        symbol=_parse_text(row, "symbol").upper(),
        name=_parse_text(row, "name"),
        sector=_parse_text(row, "sector"),
        open=_parse_amount(row, "open"),
        high=_parse_amount(row, "high"),
        low=_parse_amount(row, "low"),
        close=_parse_amount(row, "close"),
        volume=_parse_volume(row),
    )
    if price.high < max(price.open, price.close, price.low):
        raise InvalidRow("high is below another price of the day")
    if price.low > min(price.open, price.close):
        raise InvalidRow("low is above another price of the day")
    return price


def _parse_text(row: dict[str, str], column: str) -> str:
    # csv gives None, not "", for columns missing from the end of a short line.
    value = (row.get(column) or "").strip()
    if not value:
        raise InvalidRow(f"{column} is missing")
    return value


def _parse_date(row: dict[str, str]) -> date:
    value = _parse_text(row, "date")
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        raise InvalidRow(f"date is not a real date: {value}") from None


def _parse_amount(row: dict[str, str], column: str) -> Decimal:
    value = _parse_text(row, column)
    try:
        amount = Decimal(value)
    except InvalidOperation:
        raise InvalidRow(f"{column} is not a number: {value}") from None
    if not amount.is_finite() or amount <= 0:
        raise InvalidRow(f"{column} must be above zero: {value}")
    return amount


def _parse_volume(row: dict[str, str]) -> int:
    value = _parse_text(row, "volume")
    if not (value.isascii() and value.isdigit()):
        raise InvalidRow(f"volume must be a whole number of zero or more: {value}")
    return int(value)
