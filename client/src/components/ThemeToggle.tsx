import { useTheme } from '../theme';

/** Sun / moon button. `floating` puts it in the top-right corner (used on the login pages). */
export default function ThemeToggle({ floating = false }: { floating?: boolean }) {
  const { mode, toggle } = useTheme();
  const base = 'btn-press flex h-9 w-9 items-center justify-center rounded-full text-base transition';
  const look = floating
    ? 'no-print fixed right-4 top-4 z-40 bg-white shadow-md ring-1 ring-slate-200 hover:ring-indigo-300'
    : 'bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/20';
  return (
    <button onClick={toggle} className={`${base} ${look}`} title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label="Toggle dark mode">
      {mode === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}
