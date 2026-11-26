import type { ReactElement } from 'react';

export interface ToastProps {
  readonly message: string | null;
}

export function Toast({ message }: ToastProps): ReactElement | null {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-6 bottom-16 z-70 flex items-center gap-2 rounded-md border border-inverse bg-inverse px-3.5 py-2 font-mono text-xs text-ink-inverse shadow-md"
    >
      <span>{message}</span>
    </div>
  );
}
