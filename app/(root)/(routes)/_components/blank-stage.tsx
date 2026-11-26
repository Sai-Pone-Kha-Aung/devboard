'use client';

import type { ReactElement } from 'react';
import { Badge, Button } from '@/components/ui';
import type { BlankPage } from '../_lib/types';

interface BlankStageProps {
  readonly page: BlankPage;
  readonly onRemove: () => void;
}

export function BlankStage({ page, onRemove }: BlankStageProps): ReactElement {
  return (
    <section className="relative flex h-full w-full items-end justify-between rounded-lg border border-dashed border-line bg-canvas/60 p-4">
      <Badge
        variant="neutral"
        className="border-line-subtle bg-canvas/90 px-2.5 py-1 text-xs font-normal"
      >
        {page.title} — Press D to draw
      </Badge>
      <Button
        variant="danger"
        size="sm"
        mono
        onClick={onRemove}
        className="text-[11px]"
      >
        Remove
      </Button>
    </section>
  );
}
