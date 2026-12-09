import type { ReactElement } from 'react';

export interface ToastProps {
  readonly message: string | null;
}

export function Toast({ message }: ToastProps): ReactElement {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={
        message
          ? 'fixed right-6 bottom-16 z-70 flex items-center gap-2 rounded-md border border-inverse bg-inverse px-3.5 py-2 font-mono text-xs font-medium text-canvas shadow-md'
          : 'sr-only'
      }
    >
      {message ? <span>{message}</span> : null}
    </div>
  );
}
