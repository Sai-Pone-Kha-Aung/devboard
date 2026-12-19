'use client';

import type { ReactElement } from 'react';
import { isTauriDesktop } from '../_lib/pdf-native';

interface DropOverlayProps {
  readonly visible: boolean;
}

export function DropOverlay({ visible }: DropOverlayProps): ReactElement | null {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-canvas/90 p-6 backdrop-blur-xs">
      <div className="crisp-shadow-blue w-full max-w-xl rounded-xl border-2 border-dashed border-accent bg-surface p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-accent font-mono text-lg font-bold text-ink-inverse">
          +
        </div>
        <div className="text-xl font-bold text-ink">
          Drop HTML, Markdown, Images, or Decks here
        </div>
        <p className="mt-1 font-mono text-sm text-ink-muted">
          .html, .md,{isTauriDesktop() ? ' .pdf,' : ''} .png, .jpg, .webp, .svg, .devboard.json
        </p>
      </div>
    </div>
  );
}
