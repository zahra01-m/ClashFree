import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { btnGhost, btnPrimary } from './ui';

type Tone = 'success' | 'error' | 'info';
interface ToastItem { id: number; tone: Tone; text: string }
interface ConfirmOpts { title: string; message?: string; confirmText?: string; danger?: boolean }
interface Ctx {
  toast: (text: string, tone?: Tone) => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
}

const UIContext = createContext<Ctx | null>(null);

export function useUI(): Ctx {
  const c = useContext(UIContext);
  if (!c) throw new Error('useUI must be used inside <UIProvider>');
  return c;
}

const TOAST_STYLE: Record<Tone, { box: string; icon: string; mark: string }> = {
  success: { box: 'border-emerald-200', icon: 'bg-emerald-100 text-emerald-600', mark: '✓' },
  error: { box: 'border-rose-200', icon: 'bg-rose-100 text-rose-600', mark: '!' },
  info: { box: 'border-indigo-200', icon: 'bg-indigo-100 text-indigo-600', mark: 'i' },
};

/** Gives every page toast notifications (useUI().toast) and a confirm popup (useUI().confirm). */
export function UIProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<{ opts: ConfirmOpts; resolve: (v: boolean) => void } | null>(null);
  const nextId = useRef(1);

  const toast = useCallback((text: string, tone: Tone = 'info') => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 6500 : 3500);
  }, []);

  const confirm = useCallback(
    (opts: ConfirmOpts) => new Promise<boolean>((resolve) => setDialog({ opts, resolve })), []);

  const close = (value: boolean) => { dialog?.resolve(value); setDialog(null); };

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { dialog.resolve(false); setDialog(null); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog]);

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <UIContext.Provider value={value}>
      {children}

      <div className="no-print pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,22rem)] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`anim-toast pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3 shadow-lg ${TOAST_STYLE[t.tone].box}`}>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${TOAST_STYLE[t.tone].icon}`}>{TOAST_STYLE[t.tone].mark}</span>
            <p className="flex-1 text-sm text-slate-700">{t.text}</p>
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-slate-400 hover:text-slate-700" aria-label="Close">✕</button>
          </div>
        ))}
      </div>

      {dialog && (
        <div className="anim-backdrop no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => close(false)}>
          <div className="anim-pop w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <span className={`flex h-11 w-11 items-center justify-center rounded-full text-xl ${dialog.opts.danger ? 'bg-rose-100 text-rose-600' : 'bg-indigo-100 text-indigo-600'}`}>
              {dialog.opts.danger ? '🗑' : '?'}
            </span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{dialog.opts.title}</h2>
            {dialog.opts.message && <p className="mt-1 text-sm text-slate-500">{dialog.opts.message}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => close(false)} className={btnGhost}>Cancel</button>
              <button onClick={() => close(true)} autoFocus
                className={dialog.opts.danger
                  ? 'btn-press rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-rose-500/25 transition hover:bg-rose-700'
                  : btnPrimary}>
                {dialog.opts.confirmText ?? 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </UIContext.Provider>
  );
}
