import { splitMarkdownSlides } from './samples';
import type {
  BoardPage,
  DrawColorKey,
  Stroke,
  StrokePoint,
} from './types';

export const DEVBOARD_DECK_FORMAT = 'devboard-deck' as const;
export const DEVBOARD_DECK_VERSION = 1 as const;

const MAX_DECK_PAGES = 200;
const MAX_STROKES_PER_SLIDE = 2_000;
const MAX_POINTS_PER_STROKE = 20_000;
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const SAFE_IMAGE_DATA_URL_RE =
  /^data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,/i;

export interface DevBoardDeckFile {
  readonly format: typeof DEVBOARD_DECK_FORMAT;
  readonly version: typeof DEVBOARD_DECK_VERSION;
  readonly exportedAt: string;
  readonly currentIndex: number;
  readonly pages: readonly BoardPage[];
}

export type DeckParseResult =
  | {
      readonly ok: true;
      readonly deck: {
        readonly pages: BoardPage[];
        readonly currentIndex: number;
      };
    }
  | {
      readonly ok: false;
      readonly error: string;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDrawColorKeyValue(value: unknown): value is DrawColorKey {
  return (
    value === 'red' ||
    value === 'blue' ||
    value === 'navy' ||
    value === 'highlighter'
  );
}

function isStrokePoint(value: unknown): value is StrokePoint {
  return (
    isRecord(value) &&
    typeof value.x === 'number' &&
    Number.isFinite(value.x) &&
    typeof value.y === 'number' &&
    Number.isFinite(value.y)
  );
}

function isValidStroke(value: unknown): value is Stroke {
  if (!isRecord(value)) return false;
  if (typeof value.width !== 'number' || !Number.isFinite(value.width) || value.width <= 0) {
    return false;
  }

  if (value.kind === 'freehand') {
    const validTool =
      value.toolKey === 'eraser' || isDrawColorKeyValue(value.toolKey);
    return (
      validTool &&
      Array.isArray(value.points) &&
      value.points.length <= MAX_POINTS_PER_STROKE &&
      value.points.every(isStrokePoint)
    );
  }

  if (value.kind === 'arrow' || value.kind === 'rect') {
    return (
      isDrawColorKeyValue(value.colorKey) &&
      isStrokePoint(value.start) &&
      isStrokePoint(value.end)
    );
  }

  return false;
}

function sanitizeStrokeMap(
  value: unknown,
): Record<string, readonly Stroke[]> | null {
  if (!isRecord(value)) return null;
  const result: Record<string, readonly Stroke[]> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key) || key.length > 128) {
      continue;
    }
    if (
      !Array.isArray(entry) ||
      entry.length > MAX_STROKES_PER_SLIDE ||
      !entry.every(isValidStroke)
    ) {
      return null;
    }
    result[key] = entry;
  }
  return result;
}

export function validateBoardPage(value: unknown): BoardPage | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || value.id.length === 0) return null;
  if (typeof value.title !== 'string') return null;

  const strokesBySlide =
    value.strokesBySlide === undefined
      ? {}
      : sanitizeStrokeMap(value.strokesBySlide);
  if (!strokesBySlide) return null;

  const redoBySlide =
    value.redoBySlide === undefined
      ? {}
      : sanitizeStrokeMap(value.redoBySlide);
  if (!redoBySlide) return null;

  const base = {
    id: value.id,
    title: value.title,
    strokesBySlide,
    redoBySlide,
  };

  switch (value.type) {
    case 'welcome':
      return { ...base, type: 'welcome' };

    case 'blank':
      return { ...base, type: 'blank' };

    case 'html': {
      if (typeof value.content !== 'string') return null;
      return {
        ...base,
        type: 'html',
        content: value.content,
        fullstage: Boolean(value.fullstage),
        activeSlideKey:
          typeof value.activeSlideKey === 'string' && value.activeSlideKey.length > 0
            ? value.activeSlideKey
            : 'default',
        hasInternalSlides: Boolean(value.hasInternalSlides),
      };
    }

    case 'markdown': {
      if (typeof value.content !== 'string') return null;
      const slides =
        Array.isArray(value.slides) &&
        value.slides.length > 0 &&
        value.slides.every((s): s is string => typeof s === 'string')
          ? value.slides
          : splitMarkdownSlides(value.content);
      const rawSlideIndex =
        typeof value.mdSlideIndex === 'number' && Number.isInteger(value.mdSlideIndex)
          ? value.mdSlideIndex
          : 0;
      const mdSlideIndex = Math.max(0, Math.min(slides.length - 1, rawSlideIndex));
      return {
        ...base,
        type: 'markdown',
        content: value.content,
        fullstage: Boolean(value.fullstage),
        slideMode: Boolean(value.slideMode) && slides.length > 1,
        mdSlideIndex,
        slides,
      };
    }

    case 'image': {
      if (
        typeof value.dataUrl !== 'string' ||
        !SAFE_IMAGE_DATA_URL_RE.test(value.dataUrl)
      ) {
        return null;
      }
      return {
        ...base,
        type: 'image',
        dataUrl: value.dataUrl,
        fullstage: Boolean(value.fullstage),
      };
    }

    default:
      return null;
  }
}

export function validatePagesList(value: unknown): BoardPage[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_DECK_PAGES) {
    return null;
  }
  const pages: BoardPage[] = [];
  for (const item of value) {
    const validated = validateBoardPage(item);
    if (!validated) return null;
    pages.push(validated);
  }
  return pages;
}

export function serializeDeck(
  pages: readonly BoardPage[],
  currentIndex: number,
): string {
  const payload: DevBoardDeckFile = {
    format: DEVBOARD_DECK_FORMAT,
    version: DEVBOARD_DECK_VERSION,
    exportedAt: new Date().toISOString(),
    currentIndex: Math.max(0, Math.min(pages.length - 1, currentIndex)),
    pages,
  };
  return JSON.stringify(payload, null, 2);
}

export function exportDeckFile(
  pages: readonly BoardPage[],
  currentIndex: number,
): string {
  const json = serializeDeck(pages, currentIndex);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `devboard-${dateStamp}.devboard.json`;
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);

  return filename;
}

export function parseAndValidateDeck(rawText: string): DeckParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON file' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Deck file must be a JSON object' };
  }

  if (parsed.format !== DEVBOARD_DECK_FORMAT) {
    return { ok: false, error: 'Not a valid DevBoard deck file' };
  }

  if (parsed.version !== DEVBOARD_DECK_VERSION) {
    return {
      ok: false,
      error: `Unsupported deck version: ${String(parsed.version)}`,
    };
  }

  const pages = validatePagesList(parsed.pages);
  if (!pages) {
    return { ok: false, error: 'Deck contains invalid or empty pages' };
  }

  const rawIndex =
    typeof parsed.currentIndex === 'number' && Number.isInteger(parsed.currentIndex)
      ? parsed.currentIndex
      : 0;
  const currentIndex = Math.max(0, Math.min(pages.length - 1, rawIndex));

  return {
    ok: true,
    deck: {
      pages,
      currentIndex,
    },
  };
}
