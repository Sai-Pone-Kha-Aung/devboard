'use client';

import type { ReactElement } from 'react';
import { Button } from '@/components/ui';
import type { BoardPage } from '../_lib/types';

interface BottomBarProps {
  readonly pages: readonly BoardPage[];
  readonly currentIndex: number;
  readonly zoom: number;
  readonly onPrev: () => void;
  readonly onNext: () => void;
  readonly onJumpToPage: (index: number) => void;
  readonly onZoomOut: () => void;
  readonly onResetZoom: () => void;
  readonly onZoomIn: () => void;
  readonly onToggleFullscreen: () => void;
}

export function BottomBar({
  pages,
  currentIndex,
  zoom,
  onPrev,
  onNext,
  onJumpToPage,
  onZoomOut,
  onResetZoom,
  onZoomIn,
  onToggleFullscreen,
}: BottomBarProps): ReactElement {
  const isFirst = currentIndex === 0;
  const isLast = currentIndex >= pages.length - 1;
  const zoomPercent = Math.round(zoom * 100);

  return (
    <footer className="z-50 flex h-14 shrink-0 items-center justify-between gap-3 border-t border-line bg-canvas px-4 md:px-6">
      <Button
        variant="secondary"
        size="md"
        onClick={onPrev}
        disabled={isFirst}
        title="Previous Page (Shift+← or PageUp)"
      >
        <span>←</span>
        <span className="hidden sm:inline">Prev</span>
      </Button>

      <nav
        aria-label="Page navigation"
        className="flex items-center gap-3 overflow-x-auto py-1"
      >
        <div className="flex items-center gap-1.5">
          {pages.map((page, idx) => {
            const isActive = idx === currentIndex;
            return (
              <Button
                key={page.id}
                variant={isActive ? 'primary' : 'secondary'}
                size="pill"
                mono
                onClick={() => onJumpToPage(idx)}
                title={`${page.title} (${page.type.toUpperCase()})`}
                aria-current={isActive ? 'page' : undefined}
                className={isActive ? 'font-bold' : 'font-medium text-ink-muted'}
              >
                {idx + 1}
              </Button>
            );
          })}
        </div>
        <span className="hidden border-l border-line-subtle pl-3 font-mono text-[11px] text-ink-muted xl:inline-block">
          ←/→: Slide | Shift+←/→: Page | D: Pen | L: Laser | A/R: Shapes | Z/Y: Undo/Redo
        </span>
      </nav>

      <div className="flex items-center gap-2">
        <div
          className="hidden items-center gap-1 rounded border border-line bg-surface p-0.5 sm:flex"
          role="group"
          aria-label="Zoom controls"
        >
          <Button
            variant="ghost"
            size="xs"
            mono
            onClick={onZoomOut}
            disabled={zoom <= 0.5}
            title="Zoom Out (-)"
            aria-label="Zoom Out"
            className="border-0 bg-transparent px-1.5"
          >
            −
          </Button>
          <Button
            variant={zoom === 1 ? 'ghost' : 'active'}
            size="xs"
            mono
            onClick={onResetZoom}
            title="Reset Zoom to 100% (0)"
            aria-label="Reset Zoom"
            className="min-w-11 justify-center border-0 px-1.5 text-[11px]"
          >
            {zoomPercent}%
          </Button>
          <Button
            variant="ghost"
            size="xs"
            mono
            onClick={onZoomIn}
            disabled={zoom >= 2.5}
            title="Zoom In (+)"
            aria-label="Zoom In"
            className="border-0 bg-transparent px-1.5"
          >
            +
          </Button>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={onNext}
          disabled={isLast}
          title="Next Page (Shift+→ or PageDown)"
        >
          <span className="hidden sm:inline">Next</span>
          <span>→</span>
        </Button>

        <Button
          variant="secondary"
          size="md"
          mono
          onClick={onToggleFullscreen}
          title="Toggle Fullscreen for Recording"
          aria-label="Toggle Fullscreen"
          className="px-2.5 font-normal text-ink-muted"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
            />
          </svg>
          <span className="hidden md:inline">REC FULL</span>
        </Button>
      </div>
    </footer>
  );
}
