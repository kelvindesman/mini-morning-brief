import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mini Morning Brief',
  description: 'What changed in the stocks you follow, in facts only.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            Mini Morning Brief
          </Link>
          <nav aria-label="Main">
            <Link href="/">Brief</Link>
            <Link href="/watchlist">Watchlist</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>Sample data for fictional stocks. Facts only, not investment advice.</footer>
      </body>
    </html>
  );
}
