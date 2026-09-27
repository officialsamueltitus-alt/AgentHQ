// Light / dark mode. The choice is remembered on this device; until someone picks one, the
// site follows the device's own setting. index.html applies the saved theme before the page
// paints (no white flash); this module keeps it in sync afterwards.

import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'agentshq_theme';

function savedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

function systemTheme(): Theme {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function currentTheme(): Theme {
  return savedTheme() || systemTheme();
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  window.dispatchEvent(new CustomEvent('agentshq-theme', { detail: theme }));
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // still switch for this visit
  }
  applyTheme(theme);
}

// React hook: the active theme, updated when it changes (here, in another tab, or — while
// no choice is saved — when the device switches between light and dark).
export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setState] = useState<Theme>(currentTheme);
  useEffect(() => {
    const onChange = () => setState(currentTheme());
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onSystem = () => {
      if (!savedTheme()) applyTheme(systemTheme());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) applyTheme(currentTheme());
    };
    window.addEventListener('agentshq-theme', onChange);
    window.addEventListener('storage', onStorage);
    media?.addEventListener?.('change', onSystem);
    return () => {
      window.removeEventListener('agentshq-theme', onChange);
      window.removeEventListener('storage', onStorage);
      media?.removeEventListener?.('change', onSystem);
    };
  }, []);
  return [theme, setTheme];
}
