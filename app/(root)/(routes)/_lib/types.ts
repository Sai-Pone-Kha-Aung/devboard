export type DrawColorKey = 'red' | 'blue' | 'navy' | 'highlighter';

export type DrawToolKey =
  | DrawColorKey
  | 'eraser'
  | 'laser'
  | 'arrow'
  | 'rect';

export type BrushSize = 'sm' | 'md' | 'lg';

export interface StrokePoint {
  readonly x: number;
  readonly y: number;
}

export interface LaserPoint extends StrokePoint {
  readonly timestamp: number;
}

export interface FreehandStroke {
  readonly kind: 'freehand';
  readonly toolKey: DrawColorKey | 'eraser';
  readonly width: number;
  readonly points: StrokePoint[];
}

export interface ArrowStroke {
  readonly kind: 'arrow';
  readonly colorKey: DrawColorKey;
  readonly width: number;
  readonly start: StrokePoint;
  readonly end: StrokePoint;
}

export interface RectStroke {
  readonly kind: 'rect';
  readonly colorKey: DrawColorKey;
  readonly width: number;
  readonly start: StrokePoint;
  readonly end: StrokePoint;
}

export type Stroke = FreehandStroke | ArrowStroke | RectStroke;

export interface DrawToolConfig {
  readonly color: string;
  readonly width: number;
  readonly composite: GlobalCompositeOperation;
  readonly cap: CanvasLineCap;
}

interface BasePage {
  readonly id: string;
  readonly title: string;
  readonly strokesBySlide: Readonly<Record<string, readonly Stroke[]>>;
  readonly redoBySlide: Readonly<Record<string, readonly Stroke[]>>;
}

export interface WelcomePage extends BasePage {
  readonly type: 'welcome';
}

export interface HtmlPage extends BasePage {
  readonly type: 'html';
  readonly content: string;
  readonly fullstage: boolean;
  readonly activeSlideKey: string;
  readonly hasInternalSlides: boolean;
}

export interface MarkdownPage extends BasePage {
  readonly type: 'markdown';
  readonly content: string;
  readonly fullstage: boolean;
  readonly slideMode: boolean;
  readonly mdSlideIndex: number;
  readonly slides: readonly string[];
}

export interface ImagePage extends BasePage {
  readonly type: 'image';
  readonly dataUrl: string;
  readonly fullstage: boolean;
}

export interface BlankPage extends BasePage {
  readonly type: 'blank';
}

export type BoardPage =
  | WelcomePage
  | HtmlPage
  | MarkdownPage
  | ImagePage
  | BlankPage;

export type PageTypeBadge = 'WELCOME' | 'HTML' | 'MARKDOWN' | 'IMAGE' | 'BOARD';

export const PAGE_BADGE_MAP: Record<BoardPage['type'], PageTypeBadge> = {
  welcome: 'WELCOME',
  html: 'HTML',
  markdown: 'MARKDOWN',
  image: 'IMAGE',
  blank: 'BOARD',
};

export function isDrawColorKey(tool: DrawToolKey): tool is DrawColorKey {
  return (
    tool === 'red' ||
    tool === 'blue' ||
    tool === 'navy' ||
    tool === 'highlighter'
  );
}

export function getActiveSlideKey(page: BoardPage): string {
  if (page.type === 'html') return page.activeSlideKey;
  if (page.type === 'markdown') {
    return page.slideMode ? `md-slide-${page.mdSlideIndex}` : 'doc';
  }
  return 'default';
}

export function getActiveStrokes(page: BoardPage): readonly Stroke[] {
  const key = getActiveSlideKey(page);
  return page.strokesBySlide[key] ?? [];
}

export function getActiveRedoStrokes(page: BoardPage): readonly Stroke[] {
  const key = getActiveSlideKey(page);
  return page.redoBySlide[key] ?? [];
}
