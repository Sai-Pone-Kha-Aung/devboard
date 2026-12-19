import type { ThemeMode } from '@/lib/theme';
import { drawSingleStroke } from './draw-tools';
import { getActiveSlideKey, type BoardPage, type Stroke } from './types';

export interface ExportPngOptions {
  readonly page: BoardPage;
  readonly strokes: readonly Stroke[];
  readonly stageEl: HTMLElement | null;
  readonly scrollEl: HTMLElement | null;
  readonly theme: ThemeMode;
  readonly zoom?: number;
  readonly pan?: { readonly x: number; readonly y: number };
}

export type ExportPngResult =
  | {
      readonly ok: true;
      readonly filename: string;
      readonly mode: 'composite' | 'overlay';
    }
  | { readonly ok: false; readonly error: string };

function sanitizeFilename(name: string): string {
  const base = name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'devboard-board';
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image for export'));
    img.src = src;
  });
}

function readCssToken(name: string, fallback: string): string {
  const val = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return val || fallback;
}

function drawDotGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  dotColor: string,
): void {
  const spacing = 24;
  ctx.save();
  ctx.fillStyle = dotColor;
  for (let y = spacing / 2; y < height; y += spacing) {
    for (let x = spacing / 2; x < width; x += spacing) {
      ctx.beginPath();
      ctx.arc(x, y, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function createStrokeCanvas(
  width: number,
  height: number,
  dpr: number,
  offsetX: number,
  offsetY: number,
  strokes: readonly Stroke[],
  isDark: boolean,
): HTMLCanvasElement {
  const strokeCanvas = document.createElement('canvas');
  strokeCanvas.width = Math.max(1, Math.round(width * dpr));
  strokeCanvas.height = Math.max(1, Math.round(height * dpr));
  const sCtx = strokeCanvas.getContext('2d');
  if (!sCtx) return strokeCanvas;

  sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sCtx.translate(-offsetX, -offsetY);

  for (const stroke of strokes) {
    drawSingleStroke(sCtx, stroke, isDark);
  }
  return strokeCanvas;
}

function triggerPngDownload(
  canvas: HTMLCanvasElement,
  filename: string,
): Promise<boolean> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      resolve(true);
    }, 'image/png');
  });
}

export async function exportAnnotatedBoardPng({
  page,
  strokes,
  stageEl,
  scrollEl,
  theme,
  zoom = 1,
  pan = { x: 0, y: 0 },
}: ExportPngOptions): Promise<ExportPngResult> {
  const isDark = theme === 'dark';
  const stageRect = stageEl?.getBoundingClientRect() ?? {
    left: 0,
    top: 0,
    width: window.innerWidth,
    height: window.innerHeight,
  };
  const width = Math.max(1, Math.round(stageRect.width));
  const height = Math.max(1, Math.round(stageRect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const slideKey = getActiveSlideKey(page);
  const slideSuffix = slideKey !== 'default' ? `-${slideKey}` : '';
  const baseName = `${sanitizeFilename(page.title)}${slideSuffix}`;

  const scrollLeft = page.type === 'markdown' ? (scrollEl?.scrollLeft ?? 0) : 0;
  const scrollTop = page.type === 'markdown' ? (scrollEl?.scrollTop ?? 0) : 0;

  const supportsComposite =
    page.type === 'blank' || page.type === 'image' || page.type === 'pdf';

  if (!supportsComposite && strokes.length === 0) {
    return {
      ok: false,
      error: 'No annotations to export on this page',
    };
  }

  const strokeCanvas = createStrokeCanvas(
    width,
    height,
    dpr,
    stageRect.left + scrollLeft,
    stageRect.top + scrollTop,
    strokes,
    isDark,
  );

  if (!supportsComposite) {
    const filename = `${baseName}-annotations.png`;
    const ok = await triggerPngDownload(strokeCanvas, filename);
    return ok
      ? { ok: true, filename, mode: 'overlay' }
      : { ok: false, error: 'Failed to generate PNG' };
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = Math.max(1, Math.round(width * dpr));
  outCanvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = outCanvas.getContext('2d');
  if (!ctx) {
    return { ok: false, error: 'Canvas context unavailable' };
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const canvasBg = readCssToken('--ds-canvas', isDark ? '#0B1120' : '#FFFFFF');
  const surfaceBg = readCssToken('--ds-surface', isDark ? '#111827' : '#F8FAFC');
  const borderColor = readCssToken('--ds-border', isDark ? '#334155' : '#CBD5E1');

  if (page.type === 'blank') {
    ctx.fillStyle = canvasBg;
    ctx.fillRect(0, 0, width, height);
    drawDotGrid(ctx, width, height, borderColor);
  } else {
    ctx.fillStyle = surfaceBg;
    ctx.fillRect(0, 0, width, height);

    try {
      const domImg =
        page.type === 'pdf'
          ? stageEl?.querySelector<HTMLImageElement>('img[data-pdf-slide]')
          : stageEl?.querySelector('img');
      const imgSrc =
        page.type === 'pdf' ? (domImg?.currentSrc || domImg?.src || '') : page.dataUrl;
      if (!imgSrc) {
        return { ok: false, error: 'Slide image is not ready to export yet' };
      }
      const img = await loadImage(imgSrc);
      const domRect = domImg?.getBoundingClientRect();
      const safeZoom = zoom > 0 ? zoom : 1;
      const stageCenterX = stageRect.left + stageRect.width / 2;
      const stageCenterY = stageRect.top + stageRect.height / 2;

      const boxX = domRect
        ? (domRect.left - stageCenterX - pan.x) / safeZoom + stageRect.width / 2
        : 24;
      const boxY = domRect
        ? (domRect.top - stageCenterY - pan.y) / safeZoom + stageRect.height / 2
        : 24;
      const boxW = domRect ? domRect.width / safeZoom : Math.max(1, width - 48);
      const boxH = domRect ? domRect.height / safeZoom : Math.max(1, height - 48);

      const natW = img.naturalWidth || boxW;
      const natH = img.naturalHeight || boxH;
      const scale = Math.min(boxW / natW, boxH / natH);
      const drawW = natW * scale;
      const drawH = natH * scale;
      const drawX = boxX + (boxW - drawW) / 2;
      const drawY = boxY + (boxH - drawH) / 2;

      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } catch {
      return { ok: false, error: 'Failed to composite image for PNG export' };
    }
  }

  ctx.drawImage(strokeCanvas, 0, 0, width, height);

  const filename = `${baseName}.png`;
  const ok = await triggerPngDownload(outCanvas, filename);
  return ok
    ? { ok: true, filename, mode: 'composite' }
    : { ok: false, error: 'Failed to generate PNG' };
}
