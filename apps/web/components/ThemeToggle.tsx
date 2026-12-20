'use client';
import { useEffect, useState } from 'react';

/** Light / dark. The choice is kept in this browser; without a choice the system setting is used (see the script in layout.tsx). */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), []);
  const flip = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* private mode: the choice is just not kept */ }
    setDark(!dark);
  };
  return <button type="button" className="themebtn" onClick={flip} aria-pressed={dark}>{dark ? '☀ Light' : '🌙 Dark'}</button>;
}
