'use client';

import { useState, useTransition } from 'react';
import { setWatched } from '@/app/watchlist/actions';
import type { Instrument } from '@/lib/types';

export function WatchlistRow({ stock, isWatched }: { stock: Instrument; isWatched: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const action = isWatched ? 'Remove' : 'Add';

  function handleClick() {
    startTransition(async () => {
      const message = await setWatched(stock.symbol, !isWatched);
      setError(message);
    });
  }

  return (
    <li>
      <div>
        <strong>{stock.symbol}</strong>
        <span className="muted">
          {stock.name} · {stock.sector}
        </span>
        {error && (
          <span className="error" role="alert">
            {error}
          </span>
        )}
      </div>
      <button
        type="button"
        className={isWatched ? 'secondary' : undefined}
        onClick={handleClick}
        disabled={isPending}
        aria-label={`${action} ${stock.symbol}`}
      >
        {isPending ? 'Saving…' : action}
      </button>
    </li>
  );
}
