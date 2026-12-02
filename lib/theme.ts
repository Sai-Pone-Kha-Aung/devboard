'use client';

import { useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'devboard-theme';
const THEME_EVENT = 'devboard-theme-change';

function readDomTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const onStorage = (e: StorageEvent): void => {
    if (e.key !== THEME_STORAGE_KEY) return;
    const next: ThemeMode = e.newValue === 'dark' ? 'dark' : 'light';
    if (next === 'dark') {
      document.documentElement.dataset.theme = 'dark';
    } else {
      delete document.documentElement.dataset.theme;
    }
    callback();
  };

  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener('storage', onStorage);
  };
}

export function setThemeMode(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  if (theme === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  } else {
    delete document.documentElement.dataset.theme;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota or private-mode errors
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function toggleThemeMode(): ThemeMode {
  const next: ThemeMode = readDomTheme() === 'dark' ? 'light' : 'dark';
  setThemeMode(next);
  return next;
}

export function useTheme(): ThemeMode {
  return useSyncExternalStore(
    subscribeTheme,
    readDomTheme,
    (): ThemeMode => 'light',
  );
}
