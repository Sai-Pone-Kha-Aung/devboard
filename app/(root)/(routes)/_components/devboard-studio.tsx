'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
  type ReactElement,
} from 'react';
import { Toast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';
import { useToast } from '../_hooks/use-toast';
import { exportDeckFile, parseAndValidateDeck } from '../_lib/deck-io';
import { BRUSH_SIZE_ORDER } from '../_lib/draw-tools';
import { exportAnnotatedBoardPng } from '../_lib/export-png';
import {
  createPhase3DemoPages,
  SAMPLE_HTML,
  SAMPLE_MARKDOWN,
  splitMarkdownSlides,
} from '../_lib/samples';
import { countMarkdownSlideSteps } from '../_lib/sanitize-markdown';
import {
  clearWorkspaceSession,
  loadWorkspaceSession,
  saveWorkspaceSession,
} from '../_lib/storage';
import {
  getActiveRedoStrokes,
  getActiveSlideKey,
  getActiveStrokes,
  isDrawColorKey,
  PAGE_BADGE_MAP,
  type BoardPage,
  type BrushSize,
  type DrawColorKey,
  type DrawToolKey,
  type Stroke,
  type StrokePoint,
} from '../_lib/types';
import {
  deletePdfAsset,
  evictPdfCache,
  importPdfAssetFromBase64,
  importPdfFile,
  isTauriDesktop,
} from '../_lib/pdf-native';
import { BlankStage } from './blank-stage';
import { BottomBar } from './bottom-bar';
import { DrawOverlay } from './draw-overlay';
import { DropOverlay } from './drop-overlay';
import { HtmlStage } from './html-stage';
import { ImageStage } from './image-stage';
import { MarkdownStage } from './markdown-stage';
import { OverviewGrid } from './overview-grid';
import { PageDrawer } from './page-drawer';
import { PdfStage } from './pdf-stage';
import { TopBar } from './top-bar';
import { WelcomeStage } from './welcome-stage';

const INITIAL_PAGES: BoardPage[] = [
  {
    id: 'welcome-1',
    type: 'welcome',
    title: 'Welcome to DevBoard',
    strokesBySlide: {},
    redoBySlide: {},
  },
];

interface BridgeKeydownMessage {
  readonly type: 'devboard-keydown';
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}

interface BridgeSlideChangeMessage {
  readonly type: 'devboard-slide-change';
  readonly slideKey: string;
  readonly hasInternalSlides: boolean;
}

function isBridgeKeydownMessage(data: unknown): data is BridgeKeydownMessage {
  if (typeof data !== 'object' || data === null) return false;
  const candidate = data as Record<string, unknown>;
  return (
    candidate.type === 'devboard-keydown' &&
    typeof candidate.key === 'string' &&
    typeof candidate.ctrlKey === 'boolean' &&
    typeof candidate.metaKey === 'boolean' &&
    typeof candidate.shiftKey === 'boolean'
  );
}

const SAFE_SLIDE_KEY_RE = /^[a-zA-Z0-9_#./:-]{1,128}$/;
const FORBIDDEN_SLIDE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isBridgeSlideChangeMessage(
  data: unknown,
): data is BridgeSlideChangeMessage {
  if (typeof data !== 'object' || data === null) return false;
  const candidate = data as Record<string, unknown>;
  return (
    candidate.type === 'devboard-slide-change' &&
    typeof candidate.slideKey === 'string' &&
    SAFE_SLIDE_KEY_RE.test(candidate.slideKey) &&
    !FORBIDDEN_SLIDE_KEYS.has(candidate.slideKey) &&
    typeof candidate.hasInternalSlides === 'boolean'
  );
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;

export function DevBoardStudio(): ReactElement {
  const [pages, setPages] = useState<BoardPage[]>(INITIAL_PAGES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [penMode, setPenMode] = useState(false);
  const [currentToolKey, setCurrentToolKey] = useState<DrawToolKey>('red');
  const [activeColorKey, setActiveColorKey] = useState<DrawColorKey>('red');
  const [brushSize, setBrushSize] = useState<BrushSize>('md');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<StrokePoint>({ x: 0, y: 0 });
  const [isSpacePanning, setIsSpacePanning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [isEditingMarkdown, setIsEditingMarkdown] = useState(false);
  const [mdClickStep, setMdClickStep] = useState(0);
  const [mdSlideMaxSteps, setMdSlideMaxSteps] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const htmlIframeRef = useRef<HTMLIFrameElement | null>(null);
  const markdownScrollRef = useRef<HTMLDivElement | null>(null);
  const dragCounterRef = useRef(0);
  const panDragRef = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const hasHydratedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const theme = useTheme();
  const { message: toastMessage, showToast } = useToast();

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadWorkspaceSession().then((session) => {
      if (cancelled) return;
      if (session && session.pages.length > 0) {
        const hasUserContent =
          session.pages.length > 1 ||
          session.pages[0]?.type !== 'welcome' ||
          Object.values(session.pages[0]?.strokesBySlide ?? {}).some(
            (strokes) => strokes.length > 0,
          );
        if (hasUserContent) {
          setPages(session.pages);
          setCurrentIndex(session.currentIndex);
          showToast('Restored session');
        }
      }
      hasHydratedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  useEffect(() => {
    if (!hasHydratedRef.current) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    const hasUserContent =
      pages.length > 1 ||
      pages[0]?.type !== 'welcome' ||
      Object.values(pages[0]?.strokesBySlide ?? {}).some(
        (strokes) => strokes.length > 0,
      );
    saveTimerRef.current = window.setTimeout(() => {
      if (hasUserContent) {
        void saveWorkspaceSession(pages, currentIndex);
      } else {
        void clearWorkspaceSession();
      }
      saveTimerRef.current = null;
    }, 400);
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [pages, currentIndex]);

  const currentPage = pages[currentIndex] ?? pages[0];

  const addPage = useCallback((newPage: BoardPage): void => {
    setPages((prev) => {
      const next = [...prev, newPage];
      setCurrentIndex(next.length - 1);
      return next;
    });
    setIsEditingMarkdown(false);
    setMdClickStep(0);
  }, []);

  const removePage = useCallback(
    (index: number): void => {
      setPages((prev) => {
        if (prev.length <= 1) {
          showToast('Cannot remove the last remaining page');
          return prev;
        }
        const removed = prev[index];
        const next = prev.filter((_, idx) => idx !== index);
        if (
          removed?.type === 'pdf' &&
          !next.some((p) => p.type === 'pdf' && p.pdfAssetId === removed.pdfAssetId)
        ) {
          void deletePdfAsset(removed.pdfAssetId);
        }
        setCurrentIndex((curr) => {
          if (curr > index) return curr - 1;
          return Math.min(curr, next.length - 1);
        });
        setIsEditingMarkdown(false);
        setMdClickStep(0);
        showToast('Page removed');
        return next;
      });
    },
    [showToast],
  );

  const renamePage = useCallback(
    (index: number, title: string): void => {
      const trimmed = title.trim();
      if (!trimmed) return;
      setPages((prev) =>
        prev.map((page, idx) =>
          idx === index ? { ...page, title: trimmed } : page,
        ),
      );
      showToast('Page renamed');
    },
    [showToast],
  );

  const duplicatePage = useCallback(
    (index: number): void => {
      setPages((prev) => {
        const source = prev[index];
        if (!source) return prev;
        const clonedStrokes: Record<string, readonly Stroke[]> = {};
        for (const [k, list] of Object.entries(source.strokesBySlide)) {
          clonedStrokes[k] = [...list];
        }
        const clonedRedo: Record<string, readonly Stroke[]> = {};
        for (const [k, list] of Object.entries(source.redoBySlide)) {
          clonedRedo[k] = [...list];
        }
        const copy: BoardPage = {
          ...source,
          id: `${source.type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: `${source.title} (copy)`,
          strokesBySlide: clonedStrokes,
          redoBySlide: clonedRedo,
        };
        const next = [
          ...prev.slice(0, index + 1),
          copy,
          ...prev.slice(index + 1),
        ];
        setCurrentIndex(index + 1);
        return next;
      });
      setIsEditingMarkdown(false);
      setMdClickStep(0);
      showToast('Page duplicated');
    },
    [showToast],
  );

  const movePage = useCallback((fromIndex: number, toIndex: number): void => {
    setPages((prev) => {
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return prev;
      next.splice(toIndex, 0, moved);

      setCurrentIndex((curr) => {
        if (curr === fromIndex) return toIndex;
        if (fromIndex < curr && toIndex >= curr) return curr - 1;
        if (fromIndex > curr && toIndex <= curr) return curr + 1;
        return curr;
      });
      return next;
    });
  }, []);

  const addBlankBoard = useCallback((): void => {
    setPages((prev) => {
      const boardCount = prev.filter((p) => p.type === 'blank').length + 1;
      const next: BoardPage[] = [
        ...prev,
        {
          id: `blank-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: 'blank',
          title: `Whiteboard ${boardCount}`,
          strokesBySlide: {},
          redoBySlide: {},
        },
      ];
      setCurrentIndex(next.length - 1);
      return next;
    });
    showToast('Blank whiteboard added');
  }, [showToast]);

  const loadFullDemoDeck = useCallback((): void => {
    const demoPages = createPhase3DemoPages();
    setPages((prev) => {
      const startIndex = prev.length;
      const next = [...prev, ...demoPages];
      setCurrentIndex(startIndex);
      return next;
    });
    setIsEditingMarkdown(false);
    setMdClickStep(0);
    setPenMode(false);
    showToast('Loaded 4-page demo deck (try →, M, P, O)');
  }, [showToast]);

  const loadSampleMarkdown = useCallback((): void => {
    addPage({
      id: `md-${Date.now()}`,
      type: 'markdown',
      title: 'devboard_demo.md',
      content: SAMPLE_MARKDOWN,
      fullstage: false,
      slideMode: false,
      mdSlideIndex: 0,
      slides: splitMarkdownSlides(SAMPLE_MARKDOWN),
      strokesBySlide: {},
      redoBySlide: {},
    });
    showToast('Sample Markdown loaded');
  }, [addPage, showToast]);

  const loadSampleHtml = useCallback((): void => {
    addPage({
      id: `html-${Date.now()}`,
      type: 'html',
      title: 'interactive_demo.html',
      content: SAMPLE_HTML,
      fullstage: false,
      activeSlideKey: 'default',
      hasInternalSlides: false,
      strokesBySlide: {},
      redoBySlide: {},
    });
    showToast('Sample HTML loaded');
  }, [addPage, showToast]);

  const addImageFromFile = useCallback(
    (file: File, source: 'upload' | 'paste'): void => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl =
          typeof ev.target?.result === 'string' ? ev.target.result : '';
        if (!dataUrl.startsWith('data:image/')) {
          showToast(`Failed to read image: ${file.name || 'clipboard'}`);
          return;
        }
        setPages((prev) => {
          const imageCount = prev.filter((p) => p.type === 'image').length + 1;
          const hasCustomName =
            file.name &&
            file.name.toLowerCase() !== 'image.png' &&
            file.name.toLowerCase() !== 'blob';
          const ext = file.type.split('/')[1]?.replace('svg+xml', 'svg') || 'png';
          const title = hasCustomName
            ? file.name
            : `Screenshot ${imageCount}.${ext}`;
          const next: BoardPage[] = [
            ...prev,
            {
              id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              type: 'image',
              title,
              dataUrl,
              fullstage: false,
              strokesBySlide: {},
              redoBySlide: {},
            },
          ];
          setCurrentIndex(next.length - 1);
          return next;
        });
        showToast(
          source === 'paste'
            ? 'Pasted screenshot'
            : `Loaded ${file.name || 'image'}`,
        );
      };
      reader.readAsDataURL(file);
    },
    [showToast],
  );

  const handleExportDeck = useCallback((): void => {
    void exportDeckFile(pages, currentIndex).then((filename) => {
      showToast(`Exported ${filename}`);
    });
  }, [currentIndex, pages, showToast]);

  const handleExportPng = useCallback((): void => {
    if (!currentPage) return;
    const strokes = getActiveStrokes(currentPage);
    void exportAnnotatedBoardPng({
      page: currentPage,
      strokes,
      stageEl: stageRef.current,
      scrollEl: markdownScrollRef.current,
      theme,
      zoom,
      pan,
    }).then((result) => {
      if (!result.ok) {
        showToast(result.error);
        return;
      }
      showToast(
        result.mode === 'overlay'
          ? `Exported overlay ${result.filename}`
          : `Exported ${result.filename}`,
      );
    });
  }, [currentPage, pan, showToast, theme, zoom]);

  const handleResetWorkspace = useCallback((): void => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pdfIds = new Set<string>();
    for (const page of pages) {
      if (page.type === 'pdf') pdfIds.add(page.pdfAssetId);
    }
    pdfIds.forEach((assetId) => {
      void deletePdfAsset(assetId);
    });
    evictPdfCache();
    void clearWorkspaceSession();
    setPages(INITIAL_PAGES);
    setCurrentIndex(0);
    setPenMode(false);
    setDrawerOpen(false);
    setOverviewOpen(false);
    setIsEditingMarkdown(false);
    setMdClickStep(0);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    showToast('Workspace reset');
  }, [pages, showToast]);

  const handleFiles = useCallback(
    (fileList: FileList | null): void => {
      if (!fileList || fileList.length === 0) return;
      Array.from(fileList).forEach((file) => {
        const lower = file.name.toLowerCase();
        const isHtml = lower.endsWith('.html') || lower.endsWith('.htm');
        const isMd = lower.endsWith('.md') || lower.endsWith('.markdown');
        const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';
        const isDeck = lower.endsWith('.devboard.json') || lower.endsWith('.json');
        const isImage =
          lower.endsWith('.png') ||
          lower.endsWith('.jpg') ||
          lower.endsWith('.jpeg') ||
          lower.endsWith('.webp') ||
          lower.endsWith('.svg') ||
          file.type.startsWith('image/');

        if (isPdf) {
          if (!isTauriDesktop()) {
            showToast(
              'PDF slide decks are supported in the DevBoard macOS desktop app',
            );
            return;
          }
          showToast(`Loading ${file.name}…`);
          void importPdfFile(file).then((result) => {
            if (!result.ok) {
              showToast(`PDF import failed: ${result.error}`);
              return;
            }
            addPage({
              id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              type: 'pdf',
              title: file.name,
              pdfAssetId: result.assetId,
              pageCount: result.pageCount,
              pdfPageIndex: 0,
              fullstage: false,
              strokesBySlide: {},
              redoBySlide: {},
            });
            showToast(
              `Loaded ${file.name} (${result.pageCount} ${
                result.pageCount === 1 ? 'slide' : 'slides'
              })`,
            );
          });
          return;
        }

        if (isImage) {
          addImageFromFile(file, 'upload');
          return;
        }

        if (isDeck) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const text =
              typeof ev.target?.result === 'string' ? ev.target.result : '';
            const result = parseAndValidateDeck(text);
            if (!result.ok) {
              showToast(`Import failed: ${result.error}`);
              return;
            }
            void (async () => {
              const entries = Object.entries(result.deck.pdfAssets);
              if (entries.length > 0 && isTauriDesktop()) {
                await Promise.all(
                  entries.map(([assetId, base64]) =>
                    importPdfAssetFromBase64(assetId, base64),
                  ),
                );
              }
              setPages(result.deck.pages);
              setCurrentIndex(result.deck.currentIndex);
              setZoom(1);
              setPan({ x: 0, y: 0 });
              showToast(
                `Imported deck (${result.deck.pages.length} ${
                  result.deck.pages.length === 1 ? 'page' : 'pages'
                })`,
              );
            })();
          };
          reader.readAsText(file);
          return;
        }

        if (!isHtml && !isMd) {
          showToast(`Unsupported file: ${file.name}`);
          return;
        }

        const reader = new FileReader();
        reader.onload = (ev) => {
          const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
          if (isHtml) {
            addPage({
              id: `html-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              type: 'html',
              title: file.name,
              content: text,
              fullstage: false,
              activeSlideKey: 'default',
              hasInternalSlides: false,
              strokesBySlide: {},
              redoBySlide: {},
            });
          } else {
            addPage({
              id: `md-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              type: 'markdown',
              title: file.name,
              content: text,
              fullstage: false,
              slideMode: false,
              mdSlideIndex: 0,
              slides: splitMarkdownSlides(text),
              strokesBySlide: {},
              redoBySlide: {},
            });
          }
          showToast(`Loaded ${file.name}`);
        };
        reader.readAsText(file);
      });
    },
    [addImageFromFile, addPage, showToast],
  );

  const goToPage = useCallback((index: number): void => {
    setPages((prev) => {
      if (index >= 0 && index < prev.length) {
        setCurrentIndex(index);
      }
      return prev;
    });
    setIsEditingMarkdown(false);
    setMdClickStep(0);
  }, []);

  const selectPageFromOverview = useCallback(
    (pageIndex: number, mdSlideIndex?: number): void => {
      setPages((prev) => {
        if (pageIndex < 0 || pageIndex >= prev.length) return prev;
        setCurrentIndex(pageIndex);
        if (mdSlideIndex === undefined) return prev;
        return prev.map((page, idx) => {
          if (idx !== pageIndex) return page;
          if (page.type === 'markdown') {
            return {
              ...page,
              slideMode: page.slides.length > 1,
              mdSlideIndex: Math.max(
                0,
                Math.min(mdSlideIndex, page.slides.length - 1),
              ),
            };
          }
          if (page.type === 'pdf') {
            return {
              ...page,
              pdfPageIndex: Math.max(
                0,
                Math.min(mdSlideIndex, page.pageCount - 1),
              ),
            };
          }
          return page;
        });
      });
      setIsEditingMarkdown(false);
      setMdClickStep(0);
    },
    [],
  );

  const selectDrawTool = useCallback((tool: DrawToolKey): void => {
    if (isDrawColorKey(tool)) {
      setActiveColorKey(tool);
    }
    setCurrentToolKey(tool);
    setPenMode(true);
  }, []);

  const stepBrushSize = useCallback((delta: number): void => {
    setBrushSize((prev) => {
      const idx = BRUSH_SIZE_ORDER.indexOf(prev);
      const nextIdx = Math.max(
        0,
        Math.min(BRUSH_SIZE_ORDER.length - 1, idx + delta),
      );
      return BRUSH_SIZE_ORDER[nextIdx] ?? prev;
    });
  }, []);

  const stepZoom = useCallback((direction: number): void => {
    setZoom((prev) => {
      const next = Number(
        Math.max(
          MIN_ZOOM,
          Math.min(MAX_ZOOM, prev + direction * ZOOM_STEP),
        ).toFixed(2),
      );
      if (next <= 1) {
        setPan({ x: 0, y: 0 });
      }
      return next;
    });
  }, []);

  const resetZoom = useCallback((): void => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const cycleBrushSize = useCallback((): void => {
    setBrushSize((prev) => {
      const idx = BRUSH_SIZE_ORDER.indexOf(prev);
      return BRUSH_SIZE_ORDER[(idx + 1) % BRUSH_SIZE_ORDER.length] ?? 'md';
    });
  }, []);

  const commitStroke = useCallback(
    (stroke: Stroke): void => {
      setPages((prev) =>
        prev.map((page, idx) => {
          if (idx !== currentIndex) return page;
          const slideKey = getActiveSlideKey(page);
          const existing = page.strokesBySlide[slideKey] ?? [];
          return {
            ...page,
            strokesBySlide: {
              ...page.strokesBySlide,
              [slideKey]: [...existing, stroke],
            },
            redoBySlide: {
              ...page.redoBySlide,
              [slideKey]: [],
            },
          };
        }),
      );
    },
    [currentIndex],
  );

  const undoStroke = useCallback((): void => {
    setPages((prev) =>
      prev.map((page, idx) => {
        if (idx !== currentIndex) return page;
        const slideKey = getActiveSlideKey(page);
        const existing = page.strokesBySlide[slideKey];
        if (!existing || existing.length === 0) return page;
        const popped = existing[existing.length - 1];
        if (!popped) return page;
        const existingRedo = page.redoBySlide[slideKey] ?? [];
        return {
          ...page,
          strokesBySlide: {
            ...page.strokesBySlide,
            [slideKey]: existing.slice(0, -1),
          },
          redoBySlide: {
            ...page.redoBySlide,
            [slideKey]: [...existingRedo, popped],
          },
        };
      }),
    );
  }, [currentIndex]);

  const redoStroke = useCallback((): void => {
    setPages((prev) =>
      prev.map((page, idx) => {
        if (idx !== currentIndex) return page;
        const slideKey = getActiveSlideKey(page);
        const existingRedo = page.redoBySlide[slideKey];
        if (!existingRedo || existingRedo.length === 0) return page;
        const restored = existingRedo[existingRedo.length - 1];
        if (!restored) return page;
        const existing = page.strokesBySlide[slideKey] ?? [];
        return {
          ...page,
          strokesBySlide: {
            ...page.strokesBySlide,
            [slideKey]: [...existing, restored],
          },
          redoBySlide: {
            ...page.redoBySlide,
            [slideKey]: existingRedo.slice(0, -1),
          },
        };
      }),
    );
  }, [currentIndex]);

  const clearCurrentPageCanvas = useCallback((): void => {
    setPages((prev) =>
      prev.map((page, idx) => {
        if (idx !== currentIndex) return page;
        const slideKey = getActiveSlideKey(page);
        const existing = page.strokesBySlide[slideKey] ?? [];
        if (existing.length === 0) return page;
        return {
          ...page,
          strokesBySlide: {
            ...page.strokesBySlide,
            [slideKey]: [],
          },
          redoBySlide: {
            ...page.redoBySlide,
            [slideKey]: [...existing].reverse(),
          },
        };
      }),
    );
  }, [currentIndex]);

  const setHtmlSlideState = useCallback(
    (slideKey: string, hasInternalSlides: boolean): void => {
      setPages((prev) =>
        prev.map((page, idx) =>
          idx === currentIndex &&
          page.type === 'html' &&
          (page.activeSlideKey !== slideKey ||
            page.hasInternalSlides !== hasInternalSlides)
            ? { ...page, activeSlideKey: slideKey, hasInternalSlides }
            : page,
        ),
      );
    },
    [currentIndex],
  );

  const toggleFullstage = useCallback((): void => {
    setPages((prev) =>
      prev.map((page, idx) =>
        idx === currentIndex &&
        (page.type === 'html' ||
          page.type === 'markdown' ||
          page.type === 'image' ||
          page.type === 'pdf')
          ? { ...page, fullstage: !page.fullstage }
          : page,
      ),
    );
  }, [currentIndex]);

  const stepPdfSlide = useCallback(
    (delta: number): void => {
      setPages((prev) =>
        prev.map((page, idx) => {
          if (idx !== currentIndex || page.type !== 'pdf') return page;
          const nextIdx = Math.max(
            0,
            Math.min(page.pageCount - 1, page.pdfPageIndex + delta),
          );
          return nextIdx === page.pdfPageIndex
            ? page
            : { ...page, pdfPageIndex: nextIdx };
        }),
      );
    },
    [currentIndex],
  );

  const toggleMarkdownSlideMode = useCallback((): void => {
    setPages((prev) =>
      prev.map((page, idx) =>
        idx === currentIndex &&
        page.type === 'markdown' &&
        page.slides.length > 1
          ? { ...page, slideMode: !page.slideMode }
          : page,
      ),
    );
    setMdClickStep(0);
  }, [currentIndex]);

  const toggleMarkdownEdit = useCallback((): void => {
    if (currentPage?.type !== 'markdown') return;
    setIsEditingMarkdown((prev) => {
      if (!prev) {
        setPenMode(false);
      }
      return !prev;
    });
  }, [currentPage?.type]);

  const updateMarkdownContent = useCallback(
    (content: string): void => {
      setPages((prev) =>
        prev.map((page, idx) => {
          if (idx !== currentIndex || page.type !== 'markdown') return page;
          const nextSlides = splitMarkdownSlides(content);
          const nextSlideIndex = Math.min(
            page.mdSlideIndex,
            Math.max(0, nextSlides.length - 1),
          );
          return {
            ...page,
            content,
            slides: nextSlides,
            mdSlideIndex: nextSlideIndex,
            slideMode: nextSlides.length > 1 ? page.slideMode : false,
          };
        }),
      );
    },
    [currentIndex],
  );

  const stepMarkdownSlide = useCallback(
    (delta: number): void => {
      if (
        !currentPage ||
        currentPage.type !== 'markdown' ||
        currentPage.slides.length <= 1
      ) {
        return;
      }

      const activeSlideText =
        currentPage.slides[currentPage.mdSlideIndex] ?? currentPage.content;
      const totalSteps = Math.max(
        countMarkdownSlideSteps(activeSlideText).totalSteps,
        mdSlideMaxSteps,
      );

      if (delta > 0) {
        if (currentPage.slideMode && mdClickStep < totalSteps) {
          setMdClickStep((prev) => prev + 1);
          return;
        }
        if (currentPage.mdSlideIndex < currentPage.slides.length - 1) {
          setPages((prev) =>
            prev.map((page, idx) =>
              idx === currentIndex && page.type === 'markdown'
                ? { ...page, mdSlideIndex: page.mdSlideIndex + 1 }
                : page,
            ),
          );
          setMdClickStep(0);
          setMdSlideMaxSteps(0);
        }
      } else if (delta < 0) {
        if (currentPage.slideMode && mdClickStep > 0) {
          setMdClickStep((prev) => prev - 1);
          return;
        }
        if (currentPage.mdSlideIndex > 0) {
          setPages((prev) =>
            prev.map((page, idx) =>
              idx === currentIndex && page.type === 'markdown'
                ? { ...page, mdSlideIndex: page.mdSlideIndex - 1 }
                : page,
            ),
          );
          setMdClickStep(0);
          setMdSlideMaxSteps(0);
        }
      }
    },
    [currentIndex, currentPage, mdClickStep, mdSlideMaxSteps],
  );

  const toggleDrawer = useCallback((): void => {
    setOverviewOpen(false);
    setDrawerOpen((prev) => !prev);
  }, []);

  const toggleOverview = useCallback((): void => {
    setDrawerOpen(false);
    setOverviewOpen((prev) => !prev);
  }, []);

  const handleShortcutKey = useCallback(
    (
      key: string,
      ctrlKey: boolean,
      metaKey: boolean,
      altKey: boolean,
      shiftKey: boolean,
    ): boolean => {
      if (key === 'Escape') {
        if (overviewOpen) {
          setOverviewOpen(false);
          return true;
        }
        if (drawerOpen) {
          setDrawerOpen(false);
          return true;
        }
        if (isEditingMarkdown) {
          setIsEditingMarkdown(false);
          return true;
        }
        return false;
      }

      if (drawerOpen || overviewOpen) {
        return false;
      }

      if (key === 'PageDown' || (shiftKey && key === 'ArrowRight')) {
        goToPage(currentIndex + 1);
        return true;
      }
      if (key === 'PageUp' || (shiftKey && key === 'ArrowLeft')) {
        goToPage(currentIndex - 1);
        return true;
      }
      if (key === 'ArrowRight' || key === 'ArrowLeft') {
        if (ctrlKey || metaKey || altKey || shiftKey) {
          return false;
        }
        const delta = key === 'ArrowRight' ? 1 : -1;
        if (
          currentPage?.type === 'markdown' &&
          currentPage.slideMode &&
          currentPage.slides.length > 1
        ) {
          stepMarkdownSlide(delta);
          return true;
        }
        if (currentPage?.type === 'pdf' && currentPage.pageCount > 1) {
          stepPdfSlide(delta);
          return true;
        }
        if (currentPage?.type === 'html') {
          htmlIframeRef.current?.contentWindow?.postMessage(
            { type: 'devboard-navigate-slide', delta },
            '*',
          );
          return true;
        }
        return false;
      }

      const lower = key.toLowerCase();
      if ((ctrlKey || metaKey) && lower === 'z') {
        if (shiftKey) redoStroke();
        else undoStroke();
        return true;
      }
      if ((ctrlKey || metaKey) && lower === 'y') {
        redoStroke();
        return true;
      }
      if ((ctrlKey || metaKey) && (lower === '=' || lower === '+')) {
        stepZoom(1);
        return true;
      }
      if ((ctrlKey || metaKey) && lower === '-') {
        stepZoom(-1);
        return true;
      }
      if ((ctrlKey || metaKey) && lower === '0') {
        resetZoom();
        return true;
      }
      if (ctrlKey || metaKey || altKey) return false;

      if (lower === 'd') setPenMode((prev) => !prev);
      else if (lower === '1') selectDrawTool('red');
      else if (lower === '2') selectDrawTool('blue');
      else if (lower === '3') selectDrawTool('navy');
      else if (lower === '4') selectDrawTool('highlighter');
      else if (lower === 'l') selectDrawTool('laser');
      else if (lower === 'a') selectDrawTool('arrow');
      else if (lower === 'r') selectDrawTool('rect');
      else if (lower === 'e') selectDrawTool('eraser');
      else if (lower === 'z') undoStroke();
      else if (lower === 'y') redoStroke();
      else if (lower === 'c') clearCurrentPageCanvas();
      else if (lower === '[') stepBrushSize(-1);
      else if (lower === ']') stepBrushSize(1);
      else if (lower === '=' || lower === '+') stepZoom(1);
      else if (lower === '-') stepZoom(-1);
      else if (lower === '0') resetZoom();
      else if (lower === 'f') toggleFullstage();
      else if (lower === 's') toggleMarkdownSlideMode();
      else if (lower === 'p') toggleDrawer();
      else if (lower === 'o') toggleOverview();
      else if (lower === 'm') toggleMarkdownEdit();
      else return false;

      return true;
    },
    [
      clearCurrentPageCanvas,
      currentIndex,
      currentPage,
      drawerOpen,
      goToPage,
      isEditingMarkdown,
      overviewOpen,
      redoStroke,
      resetZoom,
      selectDrawTool,
      stepBrushSize,
      stepMarkdownSlide,
      stepPdfSlide,
      stepZoom,
      toggleDrawer,
      toggleFullstage,
      toggleMarkdownEdit,
      toggleMarkdownSlideMode,
      toggleOverview,
      undoStroke,
    ],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || target.isContentEditable) {
          return;
        }
      }
      const isInteractiveControl =
        target instanceof HTMLElement &&
        Boolean(target.closest('button, a, select, [role="button"]'));

      if (
        e.code === 'Space' &&
        !isInteractiveControl &&
        !drawerOpen &&
        !overviewOpen &&
        !isEditingMarkdown &&
        zoom > 1
      ) {
        e.preventDefault();
        setIsSpacePanning(true);
        return;
      }
      if (
        e.code === 'Space' &&
        !isInteractiveControl &&
        !drawerOpen &&
        !overviewOpen &&
        !isEditingMarkdown &&
        currentPage?.type === 'markdown' &&
        currentPage.slideMode &&
        currentPage.slides.length > 1
      ) {
        e.preventDefault();
        stepMarkdownSlide(1);
        return;
      }
      if (
        e.code === 'Space' &&
        !isInteractiveControl &&
        !drawerOpen &&
        !overviewOpen &&
        currentPage?.type === 'pdf' &&
        currentPage.pageCount > 1
      ) {
        e.preventDefault();
        stepPdfSlide(1);
        return;
      }
      const lower = e.key.toLowerCase();
      if (
        (e.ctrlKey || e.metaKey) &&
        (lower === 'z' ||
          lower === 'y' ||
          lower === '=' ||
          lower === '+' ||
          lower === '-' ||
          lower === '0')
      ) {
        e.preventDefault();
      }
      if (handleShortcutKey(e.key, e.ctrlKey, e.metaKey, e.altKey, e.shiftKey)) {
        e.preventDefault();
      }
    };

    const onKeyUp = (e: KeyboardEvent): void => {
      if (e.code === 'Space') {
        setIsSpacePanning(false);
        panDragRef.current = null;
      }
    };

    const onBlur = (): void => {
      setIsSpacePanning(false);
      panDragRef.current = null;
    };

    const onMessage = (e: MessageEvent<unknown>): void => {
      const iframeWin = htmlIframeRef.current?.contentWindow;
      if (!iframeWin || e.source !== iframeWin) return;
      if (isBridgeKeydownMessage(e.data)) {
        handleShortcutKey(
          e.data.key,
          e.data.ctrlKey,
          e.data.metaKey,
          false,
          e.data.shiftKey,
        );
      } else if (isBridgeSlideChangeMessage(e.data)) {
        setHtmlSlideState(e.data.slideKey, e.data.hasInternalSlides);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('message', onMessage);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('message', onMessage);
    };
  }, [
    currentPage,
    drawerOpen,
    handleShortcutKey,
    isEditingMarkdown,
    overviewOpen,
    setHtmlSlideState,
    stepMarkdownSlide,
    stepPdfSlide,
    zoom,
  ]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onStageWheel = (e: WheelEvent): void => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      stepZoom(e.deltaY < 0 ? 1 : -1);
    };

    stage.addEventListener('wheel', onStageWheel, { passive: false });
    return () => {
      stage.removeEventListener('wheel', onStageWheel);
    };
  }, [stepZoom]);

  useEffect(() => {
    const onDragEnter = (e: DragEvent): void => {
      e.preventDefault();
      dragCounterRef.current += 1;
      setIsDragging(true);
    };
    const onDragOver = (e: DragEvent): void => {
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent): void => {
      e.preventDefault();
      dragCounterRef.current -= 1;
      if (dragCounterRef.current <= 0) {
        dragCounterRef.current = 0;
        setIsDragging(false);
      }
    };
    const onDrop = (e: DragEvent): void => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDragging(false);
      if (e.dataTransfer?.files) {
        handleFiles(e.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleFiles]);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent): void => {
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        const tag = active.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || active.isContentEditable) {
          return;
        }
      }

      const items = e.clipboardData?.items;
      if (items) {
        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              e.preventDefault();
              addImageFromFile(file, 'paste');
              return;
            }
          }
        }
      }

      const files = e.clipboardData?.files;
      if (files) {
        for (const file of Array.from(files)) {
          if (file.type.startsWith('image/')) {
            e.preventDefault();
            addImageFromFile(file, 'paste');
            return;
          }
        }
      }
    };

    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('paste', onPaste);
    };
  }, [addImageFromFile]);

  const handleToggleFullscreen = useCallback((): void => {
    void (async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch {
        showToast('Fullscreen not supported in this view');
      }
    })();
  }, [showToast]);

  const handlePanPointerDown = (e: PointerEvent<HTMLDivElement>): void => {
    if (!isSpacePanning) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    panDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePanPointerMove = (e: PointerEvent<HTMLDivElement>): void => {
    const drag = panDragRef.current;
    if (!drag) return;
    setPan({
      x: drag.originX + (e.clientX - drag.startX),
      y: drag.originY + (e.clientY - drag.startY),
    });
  };

  const handlePanPointerUp = (e: PointerEvent<HTMLDivElement>): void => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    panDragRef.current = null;
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>): void => {
    handleFiles(e.target.files);
    e.target.value = '';
  };

  if (!currentPage) {
    return <div className="fixed inset-0 bg-canvas" />;
  }

  const isFullstage =
    (currentPage.type === 'html' ||
      currentPage.type === 'markdown' ||
      currentPage.type === 'image' ||
      currentPage.type === 'pdf') &&
    currentPage.fullstage;
  const activeStrokes = getActiveStrokes(currentPage);
  const activeRedoStrokes = getActiveRedoStrokes(currentPage);
  const fileInputAccept = isTauriDesktop()
    ? '.html,.htm,.md,.markdown,.pdf,application/pdf,.png,.jpg,.jpeg,.webp,.svg,.json,.devboard.json'
    : '.html,.htm,.md,.markdown,.png,.jpg,.jpeg,.webp,.svg,.json,.devboard.json';

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-canvas text-ink select-none">
      <input
        ref={fileInputRef}
        type="file"
        accept={fileInputAccept}
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      <DropOverlay visible={isDragging} />

      <Toast message={toastMessage} />

      <PageDrawer
        open={drawerOpen}
        pages={pages}
        currentIndex={currentIndex}
        onClose={() => setDrawerOpen(false)}
        onSelectPage={(idx) => {
          goToPage(idx);
          setDrawerOpen(false);
        }}
        onRenamePage={renamePage}
        onDuplicatePage={duplicatePage}
        onDeletePage={removePage}
        onMovePage={movePage}
        onAddBlank={() => {
          addBlankBoard();
          setDrawerOpen(false);
        }}
        onUploadClick={() => {
          setDrawerOpen(false);
          fileInputRef.current?.click();
        }}
        onOpenOverview={() => setOverviewOpen(true)}
      />

      <OverviewGrid
        open={overviewOpen}
        pages={pages}
        currentIndex={currentIndex}
        onClose={() => setOverviewOpen(false)}
        onSelectPage={selectPageFromOverview}
        onOpenDrawer={() => setDrawerOpen(true)}
      />

      <TopBar
        title={currentPage.title}
        badge={PAGE_BADGE_MAP[currentPage.type]}
        currentIndex={currentIndex}
        totalPages={pages.length}
        penMode={penMode}
        currentToolKey={currentToolKey}
        activeColorKey={activeColorKey}
        brushSize={brushSize}
        canUndo={activeStrokes.length > 0}
        canRedo={activeRedoStrokes.length > 0}
        drawerOpen={drawerOpen}
        overviewOpen={overviewOpen}
        onUploadClick={() => fileInputRef.current?.click()}
        onAddBlank={addBlankBoard}
        onExportDeck={handleExportDeck}
        onExportPng={handleExportPng}
        onResetWorkspace={handleResetWorkspace}
        onToggleDrawer={toggleDrawer}
        onToggleOverview={toggleOverview}
        onTogglePen={() => setPenMode((prev) => !prev)}
        onSelectTool={selectDrawTool}
        onCycleBrushSize={cycleBrushSize}
        onUndo={undoStroke}
        onRedo={redoStroke}
        onClear={clearCurrentPageCanvas}
      />

      <DrawOverlay
        penMode={penMode && !isSpacePanning && !drawerOpen && !overviewOpen}
        currentToolKey={currentToolKey}
        activeColorKey={activeColorKey}
        brushSize={brushSize}
        zoom={zoom}
        pan={pan}
        strokes={activeStrokes}
        stageRef={stageRef}
        scrollContainerRef={markdownScrollRef}
        scrollTargetKey={`${currentPage.id}:${getActiveSlideKey(currentPage)}:${String(isFullstage)}:${String(zoom)}`}
        onCommitStroke={commitStroke}
        onZoomStep={stepZoom}
      />

      {isSpacePanning && zoom > 1 && (
        <div
          onPointerDown={handlePanPointerDown}
          onPointerMove={handlePanPointerMove}
          onPointerUp={handlePanPointerUp}
          onPointerCancel={handlePanPointerUp}
          className="fixed inset-0 z-45 cursor-grab active:cursor-grabbing"
          aria-label="Pan zoomed canvas"
        />
      )}

      <main
        ref={stageRef}
        className={cn(
          'bg-dev-grid relative flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden',
          isFullstage ? 'p-0' : 'p-4 md:p-6 lg:p-8',
        )}
      >
        <div
          className="flex h-full min-h-0 w-full min-w-0 items-center justify-center"
          style={
            zoom !== 1 || pan.x !== 0 || pan.y !== 0
              ? {
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                }
              : undefined
          }
        >
          {currentPage.type === 'welcome' && (
            <WelcomeStage
              onChooseFiles={() => fileInputRef.current?.click()}
              onLoadFullDemo={loadFullDemoDeck}
              onLoadSampleMarkdown={loadSampleMarkdown}
              onLoadSampleHtml={loadSampleHtml}
              onAddBlankBoard={addBlankBoard}
            />
          )}

          {currentPage.type === 'html' && (
            <HtmlStage
              page={currentPage}
              iframeRef={htmlIframeRef}
              onToggleFullstage={toggleFullstage}
              onRemove={() => removePage(currentIndex)}
            />
          )}

          {currentPage.type === 'markdown' && (
            <MarkdownStage
              page={currentPage}
              penMode={penMode}
              isEditing={isEditingMarkdown}
              clickStep={mdClickStep}
              scrollContainerRef={markdownScrollRef}
              onMaxStepsChange={setMdSlideMaxSteps}
              onToggleEdit={toggleMarkdownEdit}
              onUpdateContent={updateMarkdownContent}
              onToggleFullstage={toggleFullstage}
              onToggleSlideMode={toggleMarkdownSlideMode}
              onPrevSlide={() => stepMarkdownSlide(-1)}
              onNextSlide={() => stepMarkdownSlide(1)}
              onRemove={() => removePage(currentIndex)}
            />
          )}

          {currentPage.type === 'image' && (
            <ImageStage
              page={currentPage}
              onToggleFullstage={toggleFullstage}
              onRemove={() => removePage(currentIndex)}
            />
          )}

          {currentPage.type === 'pdf' && (
            <PdfStage
              page={currentPage}
              onToggleFullstage={toggleFullstage}
              onPrevSlide={() => stepPdfSlide(-1)}
              onNextSlide={() => stepPdfSlide(1)}
              onRemove={() => removePage(currentIndex)}
            />
          )}

          {currentPage.type === 'blank' && (
            <BlankStage
              page={currentPage}
              onRemove={() => removePage(currentIndex)}
            />
          )}
        </div>
      </main>

      <BottomBar
        pages={pages}
        currentIndex={currentIndex}
        zoom={zoom}
        onPrev={() => goToPage(currentIndex - 1)}
        onNext={() => goToPage(currentIndex + 1)}
        onJumpToPage={goToPage}
        onZoomOut={() => stepZoom(-1)}
        onResetZoom={resetZoom}
        onZoomIn={() => stepZoom(1)}
        onToggleFullscreen={handleToggleFullscreen}
      />
    </div>
  );
}
