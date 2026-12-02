'use client';

import type { ReactElement } from 'react';
import { toggleThemeMode, useTheme } from '@/lib/theme';
import { Button } from './button';

interface ThemeToggleProps {
  readonly compact?: boolean;
  readonly className?: string;
}

export function ThemeToggle({
  compact = false,
  className,
}: ThemeToggleProps): ReactElement {
  const theme = useTheme();
  const isDark = theme === 'dark';

  return (
    <Button
      variant="ghost"
      size="sm"
      mono
      onClick={() => toggleThemeMode()}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-pressed={isDark}
      className={className}
    >
      <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
      {!compact && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </Button>
  );
}
