"""Usage: python -m morning_brief_import path/to/prices.csv"""

import csv
import logging
import os
import sys
from pathlib import Path

from .parsing import COLUMNS, ParseResult, parse_rows
from .storage import count_prices, save_prices

log = logging.getLogger("import")


def read_csv(path: Path) -> ParseResult:
    # utf-8-sig also accepts the byte-order mark that spreadsheet exports often add.
    with path.open(newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        missing = set(COLUMNS) - set(reader.fieldnames or [])
        if missing:
            raise SystemExit(f"{path} is missing columns: {', '.join(sorted(missing))}")
        return parse_rows((reader.line_num, row) for row in reader)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s", stream=sys.stdout)
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise SystemExit("DATABASE_URL is not set")

    result = read_csv(Path(sys.argv[1]))
    for skipped in result.skipped:
        values = ",".join(skipped.row.get(column) or "" for column in COLUMNS)
        log.warning("Skipped line %d: %s [%s]", skipped.line, skipped.reason, values)

    save_prices(database_url, result.prices)
    log.info(
        "Imported %d rows, skipped %d. The database now holds %d daily prices.",
        len(result.prices),
        len(result.skipped),
        count_prices(database_url),
    )


if __name__ == "__main__":
    main()
