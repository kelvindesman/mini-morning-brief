import Link from 'next/link';
import { BriefCardView } from '@/components/brief-card';
import { DatePicker } from '@/components/date-picker';
import { ApiError, getBrief } from '@/lib/api';
import { formatDate } from '@/lib/format';

interface Props {
  searchParams: Promise<{ date?: string | string[] }>;
}

export default async function BriefPage({ searchParams }: Props) {
  const { date } = await searchParams;
  const requestedDate = typeof date === 'string' && date !== '' ? date : undefined;

  try {
    const brief = await getBrief(requestedDate);
    return (
      <>
        <div className="page-heading">
          <div>
            <h1>Brief</h1>
            <p className="muted">Data as of {formatDate(brief.date)}</p>
          </div>
          <DatePicker date={brief.date} range={brief.dataRange} />
        </div>
        {brief.cards.length === 0 ? (
          <p className="notice">
            Your watchlist is empty. <Link href="/watchlist">Add stocks</Link> to see their brief.
          </p>
        ) : (
          <div className="cards">
            {brief.cards.map((card) => (
              <BriefCardView key={card.symbol} card={card} />
            ))}
          </div>
        )}
      </>
    );
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return (
      <>
        <h1>Brief</h1>
        <p className="notice" role="alert">
          {error.message}. <Link href="/">Show the latest brief</Link>
        </p>
      </>
    );
  }
}
