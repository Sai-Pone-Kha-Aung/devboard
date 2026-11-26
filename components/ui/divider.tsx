import type { ReactElement } from 'react';
import { cn } from '@/lib/cn';

export interface DividerProps {
  readonly orientation?: 'vertical' | 'horizontal';
  readonly className?: string;
}

export function Divider({
  orientation = 'vertical',
  className,
}: DividerProps): ReactElement {
  return (
    <span
      aria-hidden="true"
      className={cn(
        orientation === 'vertical'
          ? 'inline-block h-4 w-px bg-line'
          : 'block h-px w-full bg-line-subtle',
        className,
      )}
    />
  );
}
