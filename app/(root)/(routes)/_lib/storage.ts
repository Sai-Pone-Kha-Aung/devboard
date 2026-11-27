import { validatePagesList } from './deck-io';
import type { BoardPage } from './types';

const DB_NAME = 'devboard-studio';
const DB_VERSION = 1;
const STORE_NAME = 'workspace';
const SESSION_KEY = 'session';

export interface StoredWorkspaceSession {
  readonly version: 1;
  readonly savedAt: number;
  readonly currentIndex: number;
  readonly pages: BoardPage[];
}

function openWorkspaceDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadWorkspaceSession(): Promise<StoredWorkspaceSession | null> {
  const db = await openWorkspaceDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SESSION_KEY);

      req.onsuccess = () => {
        const raw: unknown = req.result;
        db.close();
        if (typeof raw !== 'object' || raw === null) {
          resolve(null);
          return;
        }
        const record = raw as Record<string, unknown>;
        const pages = validatePagesList(record.pages);
        if (!pages) {
          resolve(null);
          return;
        }
        const rawIndex =
          typeof record.currentIndex === 'number' &&
          Number.isInteger(record.currentIndex)
            ? record.currentIndex
            : 0;
        const currentIndex = Math.max(0, Math.min(pages.length - 1, rawIndex));
        resolve({
          version: 1,
          savedAt: typeof record.savedAt === 'number' ? record.savedAt : Date.now(),
          currentIndex,
          pages,
        });
      };

      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function saveWorkspaceSession(
  pages: readonly BoardPage[],
  currentIndex: number,
): Promise<boolean> {
  const db = await openWorkspaceDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const payload = {
        version: 1 as const,
        savedAt: Date.now(),
        currentIndex: Math.max(0, Math.min(pages.length - 1, currentIndex)),
        pages,
      };
      store.put(payload, SESSION_KEY);

      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function clearWorkspaceSession(): Promise<boolean> {
  const db = await openWorkspaceDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(SESSION_KEY);

      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
      tx.onabort = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}
