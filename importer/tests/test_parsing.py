from datetime import date
from decimal import Decimal
from pathlib import Path

import pytest

from morning_brief_import.__main__ import read_csv
from morning_brief_import.parsing import parse_rows

SAMPLE_CSV = Path(__file__).parents[2] / "data" / "prices.csv"

VALID = {
    "date": "2026-12-17",
    "symbol": "ALPHAENG",
    "name": "Alpha Engineering Ltd",
    "sector": "Capital Goods",
    "open": "100.00",
    "high": "110.00",
    "low": "95.00",
    "close": "105.50",
    "volume": "1000",
}


def parse(*rows):
    return parse_rows(enumerate(rows, start=2))


def test_parses_a_valid_row():
    [price] = parse(VALID).prices
    assert price.trade_date == date(2026, 12, 17)
    assert price.close == Decimal("105.50")
    assert price.volume == 1000


@pytest.mark.parametrize(
    ("changes", "reason"),
    [
        ({"date": "2026-13-01"}, "date is not a real date"),
        ({"symbol": " "}, "symbol is missing"),
        ({"close": "-5"}, "close must be above zero"),
        ({"close": "NaN"}, "close must be above zero"),
        ({"open": "abc"}, "open is not a number"),
        ({"volume": ""}, "volume is missing"),
        ({"volume": None}, "volume is missing"),
        ({"volume": "-1"}, "volume must be a whole number"),
        ({"high": "101.00"}, "high is below"),
        ({"low": "102.00"}, "low is above"),
    ],
)
def test_skips_an_invalid_row_with_its_line_and_reason(changes, reason):
    result = parse(VALID, VALID | {"symbol": "OTHER"} | changes)
    assert len(result.prices) == 1
    [skipped] = result.skipped
    assert skipped.line == 3
    assert reason in skipped.reason


def test_keeps_the_first_of_two_valid_rows_for_the_same_day():
    result = parse(VALID, VALID, VALID | {"close": "106.00"})
    assert [price.close for price in result.prices] == [Decimal("105.50")]
    assert [skipped.reason for skipped in result.skipped] == [
        "exact duplicate",
        "conflicts with an earlier valid row",
    ]


def test_an_invalid_row_does_not_displace_a_later_valid_one():
    result = parse(VALID | {"volume": ""}, VALID)
    assert len(result.prices) == 1
    assert len(result.skipped) == 1


def test_sample_file_has_exactly_four_bad_rows():
    result = read_csv(SAMPLE_CSV)
    assert len(result.prices) == 441
    assert [skipped.line for skipped in result.skipped] == [145, 153, 322, 395]
