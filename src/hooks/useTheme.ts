import { useEffect, useSyncExternalStore } from 'react';

const THEME_KEY = 'aqeel-theme';
const THEME_EVENT = 'aqeel-theme-change';

function setDarkMode(dark: boolean): void {
  document.documentElement.classList.toggle('dark', dark);
  try {
    window.localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function toggleTheme(): void {
  setDarkMode(!document.documentElement.classList.contains('dark'));
}

function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY) {
      document.documentElement.classList.toggle('dark', event.newValue === 'dark');
      listener();
    }
  };
  window.addEventListener(THEME_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useTheme() {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains('dark'),
    () => true,
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') {
        setDarkMode(saved === 'dark');
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  return { dark, toggleTheme };
}
