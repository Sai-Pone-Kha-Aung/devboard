import type { ComponentProps, ReactElement } from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant = 'neutral' | 'accent' | 'solid';

export interface BadgeProps extends ComponentProps<'span'> {
  readonly variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'border-line bg-surface text-ink-muted',
  accent: 'border-line bg-surface text-accent',
  solid: 'border-accent bg-accent text-ink-inverse',
};

export function Badge({
  variant = 'neutral',
  className,
  ...props
}: BadgeProps): ReactElement {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
