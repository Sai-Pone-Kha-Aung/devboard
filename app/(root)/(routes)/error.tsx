'use client';

import type { ReactElement } from 'react';
import { Button } from '@/components/ui';

interface ErrorPageProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function ErrorPage({
  error,
  reset,
}: ErrorPageProps): ReactElement {
  return (
    <main className="bg-dev-grid flex h-screen w-screen items-center justify-center p-6">
      <div className="crisp-shadow max-w-md rounded-lg border border-line bg-canvas p-6 text-center">
        <h1 className="font-mono text-lg font-bold text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {error.message || 'An unexpected error occurred in DevBoard.'}
        </p>
        <Button
          variant="primary"
          size="md"
          mono
          onClick={reset}
          className="mt-4 px-4 py-2"
        >
          Try Again
        </Button>
      </div>
    </main>
  );
}
