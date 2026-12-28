-- Up Migration
CREATE TABLE watchlist (
  symbol   text        PRIMARY KEY REFERENCES instruments (symbol),
  added_at timestamptz NOT NULL DEFAULT now()
);

-- Down Migration
DROP TABLE watchlist;
