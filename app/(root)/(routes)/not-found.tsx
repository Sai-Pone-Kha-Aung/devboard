import Link from 'next/link';
import type { ReactElement } from 'react';

export default function NotFoundPage(): ReactElement {
  return (
    <main className="bg-dev-grid flex h-screen w-screen items-center justify-center p-6">
      <div className="crisp-shadow max-w-md rounded-lg border border-line bg-canvas p-6 text-center">
        <p className="font-mono text-xs font-semibold text-accent">404</p>
        <h1 className="mt-1 text-xl font-bold text-ink">Page Not Found</h1>
        <p className="mt-2 text-sm text-ink-muted">
          The requested DevBoard page could not be found.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded border border-accent bg-accent px-4 py-2 font-mono text-xs font-semibold text-ink-inverse transition-colors hover:bg-accent-hover"
        >
          Back to DevBoard
        </Link>
      </div>
    </main>
  );
}
