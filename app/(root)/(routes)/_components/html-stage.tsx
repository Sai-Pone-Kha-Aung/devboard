'use client';

import { useMemo, type ReactElement, type RefObject } from 'react';
import { Button, WindowDots, WindowFrame, WindowHeader } from '@/components/ui';
import { injectShortcutBridge } from '../_lib/samples';
import type { HtmlPage } from '../_lib/types';

interface HtmlStageProps {
  readonly page: HtmlPage;
  readonly iframeRef: RefObject<HTMLIFrameElement | null>;
  readonly onToggleFullstage: () => void;
  readonly onRemove: () => void;
}

export function HtmlStage({
  page,
  iframeRef,
  onToggleFullstage,
  onRemove,
}: HtmlStageProps): ReactElement {
  const bridgedSrcDoc = useMemo(
    () => injectShortcutBridge(page.content),
    [page.content],
  );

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

      <iframe
        ref={iframeRef}
        title={page.title}
        sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
        srcDoc={bridgedSrcDoc}
        className="w-full flex-1 border-0 bg-canvas"
      />
    </WindowFrame>
  );
}
