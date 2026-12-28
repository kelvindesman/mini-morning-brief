import { formatChange, formatPrice, formatRatio } from '@/lib/format';
import type { BriefCard, Facts } from '@/lib/types';

export function BriefCardView({ card }: { card: BriefCard }) {
  const level = card.flags[0]?.level ?? 'none';
  return (
    <article className={`card level-${level}`} data-symbol={card.symbol}>
      <header>
        <div>
          <h2>{card.symbol}</h2>
          <p className="muted">
            {card.name} · {card.sector}
          </p>
        </div>
        {card.facts && (
          <div className="price">
            <strong>{formatPrice(card.facts.close)}</strong>
            {card.facts.dayChangePct !== null && (
              <span className={changeClass(card.facts.dayChangePct)}>
                {formatChange(card.facts.dayChangePct)}
              </span>
            )}
          </div>
        )}
      </header>
      <Flags card={card} />
      <p>{card.sentence}</p>
      {card.status === 'ok' && card.facts && <FactList facts={card.facts} />}
    </article>
  );
}

function Flags({ card }: { card: BriefCard }) {
  if (card.status === 'not_enough_history') return <p className="status">Not enough history</p>;
  if (card.status === 'did_not_trade') return <p className="status">Did not trade</p>;
  if (card.flags.length === 0) return <p className="status">No flags</p>;
  return (
    <ul className="flags" aria-label="Flags">
      {card.flags.map((flag) => (
        <li key={flag.code} className={`flag level-${flag.level}`}>
          {flag.label} <span className="flag-level">{flag.level}</span>
        </li>
      ))}
    </ul>
  );
}

function FactList({ facts }: { facts: Facts }) {
  return (
    <dl>
      <Fact label="Volume ratio" value={facts.volumeRatio} format={formatRatio} />
      <Fact label="20-day high" value={facts.high20} format={formatPrice} />
      <Fact label="20-day low" value={facts.low20} format={formatPrice} />
    </dl>
  );
}

interface FactProps {
  label: string;
  value: number | null;
  format: (value: number) => string;
}

function Fact({ label, value, format }: FactProps) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value === null ? 'Not available' : format(value)}</dd>
    </div>
  );
}

function changeClass(percent: number): string {
  if (percent === 0) return 'flat';
  return percent > 0 ? 'up' : 'down';
}
