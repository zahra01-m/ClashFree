import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ACCENTS, useTheme } from '../theme';
import SystemStatus from './SystemStatus';

const link = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-white/20 text-white' : 'text-white/85 hover:bg-white/10'}`;

/** Sidebar on large screens, slide-in drawer on phones. */
export default function Navbar() {
  const { user, logout } = useAuth();
  const { mode, toggle, accent, setAccent } = useTheme();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  if (!user) return null;

  const items = [
    ...(user.role === 'admin' ? [['/dashboard', 'Dashboard'], ['/data', 'Manage data'], ['/timetable', 'Timetable'], ['/system', 'System']] : []),
    ['/my-timetable', 'My timetable'],
    ['/profile', 'My profile'],
  ];
  const close = () => setOpen(false);

  return (
    <>
      <header className="cf-bar no-print sticky top-0 z-30 flex items-center justify-between px-4 py-3 text-white lg:hidden">
        <span className="text-lg font-bold">ClashFree</span>
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg bg-white/15 px-3 py-1.5 text-lg">☰</button>
      </header>
      {open && <div onClick={close} className="no-print fixed inset-0 z-40 bg-black/50 lg:hidden" />}

      <aside className={`cf-side no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col gap-4 overflow-y-auto p-4 text-white transition-transform lg:visible lg:translate-x-0 ${open ? '' : 'invisible -translate-x-full'}`}>
        <div className="flex items-center justify-between">
          <span className="text-xl font-bold">ClashFree</span>
          <button onClick={close} aria-label="Close menu" className="lg:hidden">✕</button>
        </div>
        <nav className="space-y-1">
          {items.map(([to, label]) => <NavLink key={to} to={to} className={link} onClick={close}>{label}</NavLink>)}
        </nav>

        <div className="mt-auto space-y-3 border-t border-white/20 pt-4">
          <p className="text-sm font-semibold">Theme</p>
          <div className="flex gap-2">
            {ACCENTS.map((a) => (
              <button key={a.id} onClick={() => setAccent(a.id)} title={a.label} aria-label={`${a.label} theme`} aria-pressed={accent === a.id}
                style={{ background: a.color }}
                className={`h-8 w-8 rounded-full border-2 text-sm font-bold text-white ${accent === a.id ? 'border-white' : 'border-white/30'}`}>
                {accent === a.id ? '✓' : ''}
              </button>
            ))}
          </div>
          <button onClick={toggle} role="switch" aria-checked={mode === 'dark'} className="flex w-full items-center justify-between text-sm">
            Dark mode
            <span className={`flex h-6 w-11 rounded-full p-0.5 ${mode === 'dark' ? 'justify-end bg-emerald-500' : 'justify-start bg-white/30'}`}>
              <span className="h-5 w-5 rounded-full" style={{ background: '#fff' }} />
            </span>
          </button>
          {user.role === 'admin' && <SystemStatus />}
          <div className="text-sm">
            <p className="font-semibold">{user.name}</p>
            <p className="capitalize text-white/80">{user.role}</p>
          </div>
          <button onClick={() => { close(); logout(); nav('/login'); }} className="w-full rounded-lg bg-white/15 py-2 text-sm font-semibold hover:bg-white/25">Logout</button>
        </div>
      </aside>
    </>
  );
}
