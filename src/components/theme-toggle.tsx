'use client';

import { useEffect, useState } from 'react';

export function ThemeToggle({ storageKey }: { storageKey: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark');
  }, []);

  function toggle() {
    const next = !dark;
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    setDark(next);
    try {
      localStorage.setItem(storageKey, next ? 'dark' : 'light');
    } catch {
      // The current page can still change themes when storage is unavailable.
    }
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle}>
      [<span className="bracketed-link-text">{dark ? 'light mode' : 'dark mode'}</span>]
    </button>
  );
}
