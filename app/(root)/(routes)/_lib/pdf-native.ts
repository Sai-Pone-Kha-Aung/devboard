const MAX_PDF_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_CACHE_ENTRIES = 24;

export interface PdfImportOutcome {
  readonly ok: true;
  readonly assetId: string;
  readonly pageCount: number;
}

export interface PdfImportFailure {
  readonly ok: false;
  readonly error: string;
}

export type PdfImportResponse = PdfImportOutcome | PdfImportFailure;

interface RawPdfImportResult {
  readonly assetId: string;
  readonly pageCount: number;
}

const slideUrlCache = new Map<string, string>();
const inFlightRenders = new Map<string, Promise<string | null>>();

export function isTauriDesktop(): boolean {
  return (
    typeof window !== 'undefined' &&
    '__TAURI_INTERNALS__' in window
  );
}

async function getInvoke() {
  const mod = await import('@tauri-apps/api/core');
  return mod.invoke;
}

function bucketDimension(value: number): number {
  const clamped = Math.max(128, Math.min(4096, Math.round(value)));
  return Math.ceil(clamped / 64) * 64;
}

function makeCacheKey(
  assetId: string,
  pageIndex: number,
  maxWidth: number,
  maxHeight: number,
): string {
  return `${assetId}:${pageIndex}:${bucketDimension(maxWidth)}x${bucketDimension(maxHeight)}`;
}

function setCachedUrl(key: string, url: string): void {
  if (slideUrlCache.has(key)) {
    const old = slideUrlCache.get(key);
    if (old && old !== url) {
      URL.revokeObjectURL(old);
    }
    slideUrlCache.delete(key);
  }
  slideUrlCache.set(key, url);

  while (slideUrlCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = slideUrlCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestUrl = slideUrlCache.get(oldestKey);
    if (oldestUrl) {
      URL.revokeObjectURL(oldestUrl);
    }
    slideUrlCache.delete(oldestKey);
  }
}

export function evictPdfCache(assetId?: string): void {
  for (const [key, url] of Array.from(slideUrlCache.entries())) {
    if (!assetId || key.startsWith(`${assetId}:`)) {
      URL.revokeObjectURL(url);
      slideUrlCache.delete(key);
    }
  }
}

export async function importPdfFile(file: File): Promise<PdfImportResponse> {
  if (!isTauriDesktop()) {
    return {
      ok: false,
      error: 'PDF slide decks are supported in the DevBoard macOS desktop app',
    };
  }
  if (file.size === 0) {
    return { ok: false, error: 'PDF file is empty' };
  }
  if (file.size > MAX_PDF_FILE_BYTES) {
    return { ok: false, error: 'PDF exceeds the 50 MB size limit' };
  }

  try {
    const buffer = await file.arrayBuffer();
    const invoke = await getInvoke();
    const result = await invoke<RawPdfImportResult>('pdf_import_bytes', {
      bytes: Array.from(new Uint8Array(buffer)),
    });
    return {
      ok: true,
      assetId: result.assetId,
      pageCount: result.pageCount,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function renderPdfSlideUrl(
  assetId: string,
  pageIndex: number,
  maxWidth: number,
  maxHeight: number,
): Promise<string | null> {
  if (!isTauriDesktop()) return null;

  const w = bucketDimension(maxWidth);
  const h = bucketDimension(maxHeight);
  const key = makeCacheKey(assetId, pageIndex, w, h);

  const cached = slideUrlCache.get(key);
  if (cached) {
    // Refresh LRU order
    slideUrlCache.delete(key);
    slideUrlCache.set(key, cached);
    return cached;
  }

  const existing = inFlightRenders.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<string | null> => {
    try {
      const invoke = await getInvoke();
      const pngBuffer = await invoke<ArrayBuffer>('pdf_render_page', {
        assetId,
        pageIndex,
        maxWidth: w,
        maxHeight: h,
      });
      const blob = new Blob([pngBuffer], { type: 'image/png' });
      const url = URL.createObjectURL(blob);
      setCachedUrl(key, url);
      return url;
    } catch {
      return null;
    } finally {
      inFlightRenders.delete(key);
    }
  })();

  inFlightRenders.set(key, promise);
  return promise;
}

export function prefetchPdfSlides(
  assetId: string,
  pageIndexes: readonly number[],
  pageCount: number,
  maxWidth: number,
  maxHeight: number,
): void {
  if (!isTauriDesktop()) return;
  for (const idx of pageIndexes) {
    if (idx >= 0 && idx < pageCount) {
      void renderPdfSlideUrl(assetId, idx, maxWidth, maxHeight);
    }
  }
}

export async function deletePdfAsset(assetId: string): Promise<void> {
  evictPdfCache(assetId);
  if (!isTauriDesktop()) return;
  try {
    const invoke = await getInvoke();
    await invoke('pdf_delete_asset', { assetId });
  } catch {
    // Ignore cleanup errors
  }
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function readPdfAssetBase64(assetId: string): Promise<string | null> {
  if (!isTauriDesktop()) return null;
  try {
    const invoke = await getInvoke();
    const buf = await invoke<ArrayBuffer>('pdf_read_asset', { assetId });
    return uint8ArrayToBase64(new Uint8Array(buf));
  } catch {
    return null;
  }
}

export async function importPdfAssetFromBase64(
  assetId: string,
  base64: string,
): Promise<boolean> {
  if (!isTauriDesktop()) return false;
  try {
    const bytes = base64ToUint8Array(base64);
    const invoke = await getInvoke();
    await invoke<RawPdfImportResult>('pdf_import_bytes', {
      bytes: Array.from(bytes),
      preferredAssetId: assetId,
    });
    return true;
  } catch {
    return false;
  }
}
