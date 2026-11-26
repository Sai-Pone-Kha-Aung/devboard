'use client';

import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import hljs from 'highlight.js';
import { Badge, Button, WindowFrame, WindowHeader } from '@/components/ui';
import { cn } from '@/lib/cn';
import { safeSetMarkdownHTML } from '../_lib/sanitize-markdown';
import type { MarkdownPage } from '../_lib/types';

interface MarkdownStageProps {
  readonly page: MarkdownPage;
  readonly scrollContainerRef: RefObject<HTMLDivElement | null>;
  readonly onToggleFullstage: () => void;
  readonly onToggleSlideMode: () => void;
  readonly onPrevSlide: () => void;
  readonly onNextSlide: () => void;
  readonly onRemove: () => void;
}

export function MarkdownStage({
  page,
  scrollContainerRef,
  onToggleFullstage,
  onToggleSlideMode,
  onPrevSlide,
  onNextSlide,
  onRemove,
}: MarkdownStageProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasMultipleSlides = page.slides.length > 1;
  const activeMdText =
    page.slideMode && hasMultipleSlides
      ? (page.slides[page.mdSlideIndex] ?? page.content)
      : page.content;

  useEffect(() => {
    let cancelled = false;
    const el = containerRef.current;
    if (!el) return;

    void safeSetMarkdownHTML(el, activeMdText).then(() => {
      if (cancelled) return;
      el.querySelectorAll('pre code').forEach((block) => {
        if (block instanceof HTMLElement) {
          hljs.highlightElement(block);
        }
      });
    });

    return () => {
      cancelled = true;
    };
  }, [activeMdText]);

  return (
    <WindowFrame fullstage={page.fullstage} maxWidthClass="max-w-5xl">
      <WindowHeader
        left={
          <>
            <Badge variant="solid" className="px-1.5 text-[10px] font-bold">
              MD
            </Badge>
            <span className="truncate font-mono text-xs font-semibold text-ink">
              {page.title}
            </span>
          </>
        }
        right={
          <>
            {hasMultipleSlides && (
              <Button
                variant={page.slideMode ? 'active' : 'ghost'}
                size="sm"
                mono
                onClick={onToggleSlideMode}
                title="Toggle Slide Mode (S)"
                className="text-[11px]"
              >
                {page.slideMode ? 'Slide Mode (S)' : 'Doc Mode (S)'}
              </Button>
            )}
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

      <div
        ref={scrollContainerRef}
        className={cn(
          'flex-1 overflow-y-auto p-6 select-text md:p-10',
          page.slideMode && 'flex flex-col justify-center',
        )}
      >
        <div
          ref={containerRef}
          className={cn(
            'md-content mx-auto w-full',
            page.slideMode
              ? page.fullstage
                ? 'md-slide-mode max-w-4xl'
                : 'md-slide-mode max-w-3xl'
              : page.fullstage
                ? 'max-w-5xl'
                : 'max-w-4xl',
          )}
        />
      </div>

      {page.slideMode && hasMultipleSlides && (
        <div className="flex shrink-0 items-center justify-between border-t border-line-subtle bg-surface px-4 py-2">
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={onPrevSlide}
            disabled={page.mdSlideIndex === 0}
            className="font-normal text-ink"
          >
            ← Prev Slide
          </Button>
          <span className="font-mono text-xs text-ink-muted">
            MD Slide {page.mdSlideIndex + 1} / {page.slides.length}
          </span>
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={onNextSlide}
            disabled={page.mdSlideIndex >= page.slides.length - 1}
            className="font-normal text-ink"
          >
            Next Slide →
          </Button>
        </div>
      )}
    </WindowFrame>
  );
}
