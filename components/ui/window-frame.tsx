import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface WindowFrameProps extends ComponentProps<'section'> {
  readonly fullstage?: boolean;
  readonly maxWidthClass?: string;
}

export function WindowFrame({
  fullstage = false,
  maxWidthClass = 'max-w-5xl',
  className,
  ...props
}: WindowFrameProps): ReactElement {
  return (
    <section
      className={cn(
        'flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-canvas',
        !fullstage && [
          'crisp-shadow rounded-lg border border-line',
          maxWidthClass,
        ],
        className,
      )}
      {...props}
    />
  );
}

export function WindowDots(): ReactElement {
  return (
    <span className="flex shrink-0 items-center gap-2" aria-hidden="true">
      <span className="h-2.5 w-2.5 rounded-full border border-line bg-canvas" />
      <span className="h-2.5 w-2.5 rounded-full border border-line bg-canvas" />
      <span className="h-2.5 w-2.5 rounded-full border border-line bg-canvas" />
    </span>
  );
}

export interface WindowHeaderProps {
  readonly left: ReactNode;
  readonly right?: ReactNode;
  readonly className?: string;
}

export function WindowHeader({
  left,
  right,
  className,
}: WindowHeaderProps): ReactElement {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-between gap-3 border-b border-line-subtle bg-surface px-4 py-2',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">{left}</div>
      {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
    </div>
  );
}
