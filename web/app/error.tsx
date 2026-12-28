'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="notice" role="alert">
      <p>The brief service did not respond. It may be starting up.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
