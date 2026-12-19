'use client';

import { useEffect, useState, type ReactElement } from 'react';
import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { isTauriDesktop, renderPdfSlideUrl } from '../_lib/pdf-native';
import type { BoardPage } from '../_lib/types';

function PdfThumb({
  assetId,
  pageIndex,
  title,
}: {
  readonly assetId: string;
  readonly pageIndex: number;
  readonly title: string;
}): ReactElement {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isTauriDesktop()) return;
    let cancelled = false;
    void renderPdfSlideUrl(assetId, pageIndex, 400, 260).then((nextUrl) => {
      if (!cancelled) setUrl(nextUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [assetId, pageIndex]);

  if (!url) {
    return (
      <div className="flex h-full w-full items-center justify-center font-mono text-[11px] text-ink-muted">
        PDF Slide {pageIndex + 1}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={`${title} — Slide ${pageIndex + 1}`}
      className="h-full w-full bg-white object-contain"
    />
  );
}

interface OverviewGridProps {
  readonly open: boolean;
  readonly pages: readonly BoardPage[];
  readonly currentIndex: number;
  readonly onClose: () => void;
  readonly onSelectPage: (pageIndex: number, mdSlideIndex?: number) => void;
  readonly onOpenDrawer: () => void;
}

interface OverviewCardItem {
  readonly key: string;
  readonly pageIndex: number;
  readonly mdSlideIndex?: number;
  readonly page: BoardPage;
  readonly isActive: boolean;
  readonly badgeLabel: string;
  readonly title: string;
  readonly subtitle: string;
  readonly previewLines: readonly string[];
  readonly strokeCount: number;
}

function extractMarkdownPreview(md: string): readonly string[] {
  return md
    .split(/\r?\n/)
    .map((line) => line.replace(/^#+\s*/, '').replace(/[`*_>]/g, '').trim())
    .filter((line) => line.length > 0 && !line.startsWith('<!--') && !line.startsWith('```'))
    .slice(0, 4);
}

function extractHtmlPreview(html: string): readonly string[] {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  const lines: string[] = [];
  if (titleMatch?.[1]) lines.push(titleMatch[1].trim());
  if (h1Match?.[1] && h1Match[1].trim() !== titleMatch?.[1]?.trim()) {
    lines.push(h1Match[1].trim());
  }
  if (lines.length === 0) {
    lines.push('Interactive HTML Document');
  }
  return lines;
}

function buildOverviewItems(
  pages: readonly BoardPage[],
  currentIndex: number,
): OverviewCardItem[] {
  const items: OverviewCardItem[] = [];

  pages.forEach((page, pageIndex) => {
    const isCurrentPage = pageIndex === currentIndex;

    if (page.type === 'markdown' && page.slides.length > 1) {
      page.slides.forEach((slideText, slideIdx) => {
        const slideKey = `md-slide-${slideIdx}`;
        const strokeCount = (page.strokesBySlide[slideKey] ?? []).length;
        items.push({
          key: `${page.id}-slide-${slideIdx}`,
          pageIndex,
          mdSlideIndex: slideIdx,
          page,
          isActive:
            isCurrentPage && (!page.slideMode || page.mdSlideIndex === slideIdx),
          badgeLabel: `MD ${slideIdx + 1}/${page.slides.length}`,
          title: page.title,
          subtitle: `Page ${pageIndex + 1} · Slide ${slideIdx + 1}`,
          previewLines: extractMarkdownPreview(slideText),
          strokeCount,
        });
      });
      return;
    }

    if (page.type === 'pdf') {
      for (let slideIdx = 0; slideIdx < page.pageCount; slideIdx += 1) {
        const slideKey = `pdf-page-${slideIdx}`;
        const strokeCount = (page.strokesBySlide[slideKey] ?? []).length;
        items.push({
          key: `${page.id}-pdf-${slideIdx}`,
          pageIndex,
          mdSlideIndex: slideIdx,
          page,
          isActive: isCurrentPage && page.pdfPageIndex === slideIdx,
          badgeLabel: `PDF ${slideIdx + 1}/${page.pageCount}`,
          title: page.title,
          subtitle: `Page ${pageIndex + 1} · Slide ${slideIdx + 1}`,
          previewLines: [],
          strokeCount,
        });
      }
      return;
    }

    const totalStrokes = Object.values(page.strokesBySlide).reduce(
      (sum, list) => sum + list.length,
      0,
    );

    let badgeLabel = 'BOARD';
    let previewLines: readonly string[] = [];
    if (page.type === 'welcome') {
      badgeLabel = 'HOME';
      previewLines = ['DevBoard Studio', 'Drop HTML, Markdown, Images, or Decks'];
    } else if (page.type === 'html') {
      badgeLabel = 'HTML';
      previewLines = extractHtmlPreview(page.content);
    } else if (page.type === 'markdown') {
      badgeLabel = 'MD';
      previewLines = extractMarkdownPreview(page.content);
    } else if (page.type === 'image') {
      badgeLabel = 'IMG';
      previewLines = [];
    } else {
      badgeLabel = 'BOARD';
      previewLines = [
        totalStrokes > 0
          ? `${totalStrokes} annotation ${totalStrokes === 1 ? 'stroke' : 'strokes'}`
          : 'Blank whiteboard canvas',
      ];
    }

    items.push({
      key: page.id,
      pageIndex,
      page,
      isActive: isCurrentPage,
      badgeLabel,
      title: page.title,
      subtitle: `Page ${pageIndex + 1}`,
      previewLines,
      strokeCount: totalStrokes,
    });
  });

  return items;
}

export function OverviewGrid({
  open,
  pages,
  currentIndex,
  onClose,
  onSelectPage,
  onOpenDrawer,
}: OverviewGridProps): ReactElement | null {
  if (!open) return null;

  const items = buildOverviewItems(pages, currentIndex);

  return (
    <div
      className="fixed inset-0 z-60 flex flex-col bg-canvas/95 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Visual Overview Grid"
    >
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface px-4 md:px-6">
        <div className="flex items-center gap-2.5">
          <Badge variant="solid" className="px-2 text-[11px]">
            OVERVIEW
          </Badge>
          <span className="font-mono text-xs font-semibold text-ink">
            {pages.length} {pages.length === 1 ? 'Page' : 'Pages'} · {items.length}{' '}
            {items.length === 1 ? 'Slide' : 'Slides'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={() => {
              onClose();
              onOpenDrawer();
            }}
            title="Open Page Manager Drawer (P)"
          >
            Manage Pages (P)
          </Button>
          <Button
            variant="secondary"
            size="sm"
            mono
            onClick={onClose}
            title="Close Overview Grid (O or Esc)"
          >
            Close (Esc)
          </Button>
        </div>
      </header>

      <div className="bg-dev-grid flex-1 overflow-y-auto p-6 md:p-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelectPage(item.pageIndex, item.mdSlideIndex);
                onClose();
              }}
              className={cn(
                'group flex cursor-pointer flex-col overflow-hidden rounded-lg border bg-canvas text-left transition-transform hover:-translate-y-0.5',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                item.isActive
                  ? 'crisp-shadow-blue border-accent'
                  : 'crisp-shadow border-line hover:border-accent',
              )}
            >
              <div className="relative flex aspect-16/10 w-full items-center justify-center overflow-hidden border-b border-line-subtle bg-surface p-3">
                {item.page.type === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.page.dataUrl}
                    alt={item.title}
                    className="h-full w-full object-contain"
                  />
                ) : item.page.type === 'pdf' ? (
                  <PdfThumb
                    assetId={item.page.pdfAssetId}
                    pageIndex={item.mdSlideIndex ?? 0}
                    title={item.title}
                  />
                ) : item.page.type === 'blank' ? (
                  <div className="bg-dev-grid flex h-full w-full items-center justify-center rounded border border-dashed border-line">
                    <span className="font-mono text-[11px] text-ink-muted">
                      {item.previewLines[0]}
                    </span>
                  </div>
                ) : (
                  <div className="flex h-full w-full flex-col justify-start gap-1.5 overflow-hidden rounded border border-line-subtle bg-canvas p-3">
                    {item.previewLines[0] && (
                      <div className="line-clamp-2 text-xs font-bold text-ink">
                        {item.previewLines[0]}
                      </div>
                    )}
                    {item.previewLines.slice(1).map((line, idx) => (
                      <div
                        key={idx}
                        className="line-clamp-1 text-[11px] text-ink-muted"
                      >
                        {line}
                      </div>
                    ))}
                  </div>
                )}

                <Badge
                  variant={item.isActive ? 'solid' : 'neutral'}
                  className="absolute top-2 left-2 px-1.5 py-0 text-[10px]"
                >
                  {item.badgeLabel}
                </Badge>

                {item.strokeCount > 0 && (
                  <Badge
                    variant="accent"
                    className="absolute right-2 bottom-2 px-1.5 py-0 text-[10px]"
                  >
                    <span aria-hidden="true">✎ </span>
                    {item.strokeCount}
                    <span className="sr-only">
                      {item.strokeCount === 1 ? ' stroke' : ' strokes'}
                    </span>
                  </Badge>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-ink">
                    {item.title}
                  </div>
                  <div className="font-mono text-[10px] text-ink-muted">
                    {item.subtitle}
                  </div>
                </div>
                {item.isActive && (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
