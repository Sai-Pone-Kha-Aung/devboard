import type { ComponentProps, ReactElement } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'active'
  | 'danger';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'pill';

export interface ButtonProps extends ComponentProps<'button'> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly mono?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border-accent bg-accent text-ink-inverse hover:bg-accent-hover',
  secondary:
    'border-line bg-surface text-ink hover:border-accent hover:text-accent',
  ghost:
    'border-line bg-canvas text-ink-muted hover:border-accent hover:text-accent',
  active:
    'border-accent bg-accent-soft text-accent',
  danger:
    'border-line bg-canvas text-ink-muted hover:border-danger-border hover:text-danger',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'px-1.5 py-0.5 text-[11px]',
  sm: 'px-2.5 py-1 text-xs',
  md: 'px-3 py-1.5 text-xs',
  pill: 'h-7 w-7 justify-center text-xs',
};

export function Button({
  variant = 'secondary',
  size = 'sm',
  mono = false,
  type = 'button',
  className,
  ...props
}: ButtonProps): ReactElement {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded border font-semibold transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        'disabled:pointer-events-none disabled:opacity-40',
        mono && 'font-mono',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
