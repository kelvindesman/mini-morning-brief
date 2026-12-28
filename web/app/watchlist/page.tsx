import type { Metadata } from 'next';
import { WatchlistRow } from '@/components/watchlist-row';
import { getInstruments, getWatchlist } from '@/lib/api';

export const metadata: Metadata = { title: 'Watchlist | Mini Morning Brief' };
// The watchlist changes at any time, so never prerender this page at build time.
export const dynamic = 'force-dynamic';

export default async function WatchlistPage() {
  const [instruments, watchlist] = await Promise.all([getInstruments(), getWatchlist()]);
  const watched = new Set(watchlist.map((stock) => stock.symbol));

  return (
    <>
      <h1>Watchlist</h1>
      <p className="muted">
        {watched.size} of {instruments.length} stocks on your watchlist
      </p>
      <ul className="stock-list">
        {instruments.map((stock) => (
          <WatchlistRow key={stock.symbol} stock={stock} isWatched={watched.has(stock.symbol)} />
        ))}
      </ul>
    </>
  );
}
