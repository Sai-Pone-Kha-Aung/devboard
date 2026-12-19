'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Badge, Button, WindowDots, WindowFrame, WindowHeader } from '@/components/ui';
import {
  isTauriDesktop,
  prefetchPdfSlides,
  renderPdfSlideUrl,
} from '../_lib/pdf-native';
import type { PdfPage } from '../_lib/types';

interface PdfStageProps {
  readonly page: PdfPage;
  readonly onToggleFullstage: () => void;
  readonly onPrevSlide: () => void;
  readonly onNextSlide: () => void;
  readonly onRemove: () => void;
}

export function PdfStage({
  page,
  onToggleFullstage,
  onPrevSlide,
  onNextSlide,
  onRemove,
}: PdfStageProps): ReactElement {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{
    readonly width: number;
    readonly height: number;
  }>({ width: 1280, height: 720 });
  const [slideState, setSlideState] = useState<{
    readonly key: string;
    readonly url: string | null;
    readonly error: string | null;
  }>({ key: '', url: null, error: null });

  const isDesktop = isTauriDesktop();
  const isFirstSlide = page.pdfPageIndex <= 0;
  const isLastSlide = page.pdfPageIndex >= page.pageCount - 1;

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateSize = (): void => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [page.fullstage]);

  const activeRequestKey = `${page.pdfAssetId}:${page.pdfPageIndex}`;

  useEffect(() => {
    if (!isDesktop) return;
    let cancelled = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxW = Math.max(640, Math.round(viewportSize.width * dpr));
    const maxH = Math.max(400, Math.round(viewportSize.height * dpr));

    void renderPdfSlideUrl(page.pdfAssetId, page.pdfPageIndex, maxW, maxH).then(
      (url) => {
        if (cancelled) return;
        if (url) {
          setSlideState({ key: activeRequestKey, url, error: null });
          prefetchPdfSlides(
            page.pdfAssetId,
            [page.pdfPageIndex + 1, page.pdfPageIndex - 1],
            page.pageCount,
            maxW,
            maxH,
          );
        } else {
          setSlideState({
            key: activeRequestKey,
            url: null,
            error: 'Could not render this PDF slide. The PDF file may have been removed.',
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [
    activeRequestKey,
    isDesktop,
    page.pageCount,
    page.pdfAssetId,
    page.pdfPageIndex,
    viewportSize.height,
    viewportSize.width,
  ]);

  const isLoading = isDesktop && slideState.key !== activeRequestKey;

  return (
    <WindowFrame fullstage={page.fullstage} maxWidthClass="max-w-6xl">
      <WindowHeader
        left={
          <>
            <WindowDots />
            <Badge variant="solid" className="ml-1 px-1.5 py-0 text-[10px]">
              PDF
            </Badge>
            <span className="truncate font-mono text-xs font-semibold text-ink">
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

      <div
        ref={viewportRef}
        className="relative flex flex-1 items-center justify-center overflow-hidden bg-surface/50 p-4 md:p-6"
      >
        {!isDesktop ? (
          <div className="max-w-md rounded-lg border border-line bg-canvas p-6 text-center">
            <Badge variant="accent" className="mb-2">
              MACOS DESKTOP FEATURE
            </Badge>
            <p className="text-sm font-semibold text-ink">
              Native PDF rendering requires the DevBoard macOS app
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Open this deck in DevBoard for macOS to view and annotate PDF slides
              with native Apple PDFKit fidelity.
            </p>
          </div>
        ) : slideState.error && slideState.key === activeRequestKey ? (
          <div className="max-w-md rounded-lg border border-danger-border/40 bg-canvas p-5 text-center">
            <p className="font-mono text-xs font-semibold text-danger">
              {slideState.error}
            </p>
          </div>
        ) : slideState.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            data-pdf-slide="true"
            src={slideState.url}
            alt={`${page.title} — Slide ${page.pdfPageIndex + 1} of ${page.pageCount}`}
            draggable={false}
            className="max-h-full max-w-full rounded border border-line-subtle bg-white object-contain shadow-xs select-none"
          />
        ) : null}

        {isLoading && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute right-4 bottom-4 rounded border border-line bg-canvas/90 px-2.5 py-1 font-mono text-[11px] text-ink-muted shadow-xs"
          >
            Rendering slide…
          </div>
        )}
      </div>

      {page.pageCount > 1 && (
        <div className="flex h-11 shrink-0 items-center justify-between border-t border-line-subtle bg-surface px-4">
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={onPrevSlide}
            disabled={isFirstSlide}
            title="Previous PDF Slide (←)"
          >
            ← Prev
          </Button>
          <span className="font-mono text-xs text-ink-muted">
            PDF Slide {page.pdfPageIndex + 1} / {page.pageCount}
          </span>
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={onNextSlide}
            disabled={isLastSlide}
            title="Next PDF Slide (→)"
          >
            Next →
          </Button>
        </div>
      )}
    </WindowFrame>
  );
}
