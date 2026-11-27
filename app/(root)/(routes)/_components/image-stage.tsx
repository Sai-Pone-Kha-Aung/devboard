'use client';

import type { ReactElement } from 'react';
import { Button, WindowDots, WindowFrame, WindowHeader } from '@/components/ui';
import type { ImagePage } from '../_lib/types';

interface ImageStageProps {
  readonly page: ImagePage;
  readonly onToggleFullstage: () => void;
  readonly onRemove: () => void;
}

export function ImageStage({
  page,
  onToggleFullstage,
  onRemove,
}: ImageStageProps): ReactElement {
  return (
    <WindowFrame fullstage={page.fullstage} maxWidthClass="max-w-6xl">
      <WindowHeader
        left={
          <>
            <WindowDots />
            <span className="ml-1 truncate font-mono text-xs font-semibold text-ink">
              {page.title}
            </span>
          </>
        }
        right={
          <>
            <Button
              variant="ghost"
              size="sm"
              mono
              onClick={onToggleFullstage}
              title="Toggle Fullstage (F)"
              className="text-[11px]"
            >
              {page.fullstage ? 'Fit Card (F)' : 'Fullstage (F)'}
            </Button>
            <Button
              variant="danger"
              size="sm"
              mono
              onClick={onRemove}
              className="text-[11px]"
            >
              Remove
            </Button>
          </>
        }
      />

      <div className="flex flex-1 items-center justify-center overflow-hidden bg-surface/50 p-4 md:p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={page.dataUrl}
          alt={page.title}
          draggable={false}
          className="max-h-full max-w-full rounded border border-line-subtle bg-canvas object-contain select-none"
        />
      </div>
    </WindowFrame>
  );
}
