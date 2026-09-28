// Light / dark mode. The site is light by default for everyone, whatever their device's own
// setting; dark mode is only used when someone turns it on (remembered on that device).
// index.html applies the saved theme before the page paints; this module keeps it in sync.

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

export function currentTheme(): Theme {
  return savedTheme() || 'light';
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

// React hook: the active theme, updated when it changes (here or in another tab).
export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setState] = useState<Theme>(currentTheme);
  useEffect(() => {
    const onChange = () => setState(currentTheme());
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) applyTheme(currentTheme());
    };
    window.addEventListener('agentshq-theme', onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('agentshq-theme', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return [theme, setTheme];
}
