import { useState } from 'react';

// Light / dark mode plus a colour theme. Both are saved in the browser and applied on <html>.
type Mode = 'light' | 'dark';
export const ACCENTS = [
  { id: 'blue', label: 'Blue', color: '#2450c9' },
  { id: 'teal', label: 'Teal', color: '#0f766e' },
  { id: 'purple', label: 'Purple', color: '#6d35c4' },
  { id: 'rose', label: 'Rose', color: '#b4235a' },
  { id: 'orange', label: 'Orange', color: '#b4530a' },
];

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };

let mode: Mode = (read('cf-theme') as Mode | null) ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
let accent = read('cf-accent') ?? 'blue';
const apply = () => {
  document.documentElement.classList.toggle('dark', mode === 'dark');
  document.documentElement.dataset.accent = accent;
};
apply(); // runs once when the app loads, so there is no flash

export function useTheme() {
  const [, redraw] = useState(0);
  const update = () => { apply(); redraw((n) => n + 1); };
  const toggle = () => { mode = mode === 'dark' ? 'light' : 'dark'; save('cf-theme', mode); update(); };
  const setAccent = (id: string) => { accent = id; save('cf-accent', id); update(); };
  return { mode, toggle, accent, setAccent };
}
