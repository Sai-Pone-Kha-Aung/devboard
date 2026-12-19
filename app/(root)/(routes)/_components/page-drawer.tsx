'use client';

import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactElement,
} from 'react';
import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { BoardPage } from '../_lib/types';

interface PageDrawerProps {
  readonly open: boolean;
  readonly pages: readonly BoardPage[];
  readonly currentIndex: number;
  readonly onClose: () => void;
  readonly onSelectPage: (index: number) => void;
  readonly onRenamePage: (index: number, title: string) => void;
  readonly onDuplicatePage: (index: number) => void;
  readonly onDeletePage: (index: number) => void;
  readonly onMovePage: (fromIndex: number, toIndex: number) => void;
  readonly onAddBlank: () => void;
  readonly onUploadClick: () => void;
  readonly onOpenOverview: () => void;
}

const SHORT_TYPE_LABEL: Record<BoardPage['type'], string> = {
  welcome: 'HOME',
  html: 'HTML',
  markdown: 'MD',
  image: 'IMG',
  pdf: 'PDF',
  blank: 'BOARD',
};

function countPageStrokes(page: BoardPage): number {
  return Object.values(page.strokesBySlide).reduce(
    (sum, strokes) => sum + strokes.length,
    0,
  );
}

export function PageDrawer(props: PageDrawerProps): ReactElement | null {
  if (!props.open) return null;
  return <PageDrawerPanel {...props} />;
}

function PageDrawerPanel({
  pages,
  currentIndex,
  onClose,
  onSelectPage,
  onRenamePage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onAddBlank,
  onUploadClick,
  onOpenOverview,
}: PageDrawerProps): ReactElement {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingIndex !== null) {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    }
  }, [editingIndex]);

  const startRename = (index: number, currentTitle: string): void => {
    setEditingIndex(index);
    setDraftTitle(currentTitle);
  };

  const commitRename = (index: number): void => {
    const trimmed = draftTitle.trim();
    if (trimmed.length > 0) {
      onRenamePage(index, trimmed);
    }
    setEditingIndex(null);
  };

  const handleRenameKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    index: number,
  ): void => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitRename(index);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setEditingIndex(null);
    }
  };

  const handleDragStart = (e: DragEvent<HTMLLIElement>, index: number): void => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: DragEvent<HTMLLIElement>, index: number): void => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropTargetIndex !== index) {
      setDropTargetIndex(index);
    }
  };

  const handleDrop = (e: DragEvent<HTMLLIElement>, toIndex: number): void => {
    e.preventDefault();
    const fromIndex = dragIndex;
    setDragIndex(null);
    setDropTargetIndex(null);
    if (fromIndex !== null && fromIndex !== toIndex) {
      onMovePage(fromIndex, toIndex);
    }
  };

  const handleDragEnd = (): void => {
    setDragIndex(null);
    setDropTargetIndex(null);
  };

  return (
    <div
      className="fixed inset-0 z-60 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Page Manager"
    >
      <div
        className="fixed inset-0 bg-inverse/25 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="crisp-shadow relative z-10 flex h-full w-full max-w-sm flex-col border-r border-line bg-canvas">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface px-4">
          <div className="flex items-center gap-2">
            <Badge variant="solid" className="px-1.5 text-[10px]">
              PAGES
            </Badge>
            <span className="font-mono text-xs font-semibold text-ink">
              {pages.length} {pages.length === 1 ? 'Page' : 'Pages'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="xs"
              mono
              onClick={() => {
                onClose();
                onOpenOverview();
              }}
              title="Open Visual Overview Grid (O)"
            >
              Grid (O)
            </Button>
            <Button
              variant="ghost"
              size="xs"
              mono
              onClick={onClose}
              title="Close Page Manager (P or Esc)"
              aria-label="Close Page Manager"
            >
              ✕
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <ul className="flex flex-col gap-2">
            {pages.map((page, index) => {
              const isActive = index === currentIndex;
              const isEditing = editingIndex === index;
              const isDropTarget =
                dropTargetIndex === index && dragIndex !== null && dragIndex !== index;
              const strokeCount = countPageStrokes(page);
              const slideCount =
                page.type === 'markdown'
                  ? page.slides.length
                  : page.type === 'pdf'
                    ? page.pageCount
                    : 1;

              return (
                <li
                  key={page.id}
                  draggable={!isEditing}
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  className={cn(
                    'group rounded-md border bg-canvas p-2.5 transition-colors',
                    isActive
                      ? 'crisp-shadow-blue border-accent bg-accent-soft/50'
                      : 'border-line hover:border-accent/60 hover:bg-surface',
                    dragIndex === index && 'opacity-50',
                    isDropTarget && 'border-t-2 border-t-accent',
                  )}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 cursor-grab items-center justify-center rounded border border-line bg-surface font-mono text-[11px] font-bold text-ink-muted active:cursor-grabbing"
                      title="Drag to reorder"
                    >
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <input
                          ref={renameInputRef}
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          onBlur={() => commitRename(index)}
                          onKeyDown={(e) => handleRenameKeyDown(e, index)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label="Page title"
                          className="w-full rounded border border-accent bg-canvas px-1.5 py-0.5 text-xs font-semibold text-ink focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectPage(index)}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            startRename(index, page.title);
                          }}
                          title={`${page.title} — Double-click to rename`}
                          className="w-full cursor-pointer rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          <div className="truncate text-xs font-semibold text-ink">
                            {page.title}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={isActive ? 'solid' : 'neutral'}
                              className="px-1.5 py-0 text-[10px]"
                            >
                              {SHORT_TYPE_LABEL[page.type]}
                            </Badge>
                            {slideCount > 1 && (
                              <span className="font-mono text-[10px] text-ink-muted">
                                {slideCount} slides
                              </span>
                            )}
                            {strokeCount > 0 && (
                              <span className="font-mono text-[10px] text-accent">
                                {strokeCount} {strokeCount === 1 ? 'stroke' : 'strokes'}
                              </span>
                            )}
                          </div>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-end gap-1 border-t border-line-subtle pt-1.5">
                    <Button
                      variant="ghost"
                      size="xs"
                      mono
                      disabled={index === 0}
                      onClick={() => onMovePage(index, index - 1)}
                      title="Move Up"
                      aria-label={`Move ${page.title} up`}
                      className="px-1.5"
                    >
                      ↑
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      mono
                      disabled={index === pages.length - 1}
                      onClick={() => onMovePage(index, index + 1)}
                      title="Move Down"
                      aria-label={`Move ${page.title} down`}
                      className="px-1.5"
                    >
                      ↓
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      mono
                      onClick={() => startRename(index, page.title)}
                      title="Rename Page"
                      aria-label={`Rename ${page.title}`}
                    >
                      Rename
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      mono
                      onClick={() => onDuplicatePage(index)}
                      title="Duplicate Page"
                      aria-label={`Duplicate ${page.title}`}
                    >
                      Copy
                    </Button>
                    <Button
                      variant="danger"
                      size="xs"
                      mono
                      disabled={pages.length <= 1}
                      onClick={() => onDeletePage(index)}
                      title="Delete Page"
                      aria-label={`Delete ${page.title}`}
                      className="px-1.5"
                    >
                      ✕
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-surface p-3">
          <Button
            variant="primary"
            size="sm"
            mono
            onClick={onUploadClick}
            className="flex-1 justify-center"
          >
            + Upload
          </Button>
          <Button
            variant="secondary"
            size="sm"
            mono
            onClick={onAddBlank}
            className="flex-1 justify-center"
          >
            + Blank Board
          </Button>
        </div>
      </aside>
    </div>
  );
}
