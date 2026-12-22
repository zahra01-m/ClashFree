import { useCallback, useEffect, useState } from 'react';
import { apiError } from '../api/axios';
import { listItems } from '../api/resources';
import { analyse, type Issue } from '../utils/preflight';
import { btnGhost, Card } from './ui';

const STYLE = {
  error: { dot: 'bg-rose-500', box: 'bg-rose-50 ring-rose-200', text: 'text-rose-800', label: 'Must fix' },
  warning: { dot: 'bg-amber-500', box: 'bg-amber-50 ring-amber-200', text: 'text-amber-800', label: 'Check' },
  info: { dot: 'bg-sky-500', box: 'bg-sky-50 ring-sky-200', text: 'text-sky-800', label: 'Note' },
};

/** Looks at your data before you press Generate and explains problems in plain words. */
export default function PreflightCheck({ refreshKey = 0 }: { refreshKey?: number }) {
  const [issues, setIssues] = useState<Issue[] | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState({ teachers: 0, rooms: 0, sections: 0, courses: 0 });

  const run = useCallback(async () => {
    setError('');
    try {
      const [t, r, s, c] = await Promise.all([listItems('/teachers'), listItems('/rooms'), listItems('/sections'), listItems('/courses')]);
      setCounts({ teachers: t.length, rooms: r.length, sections: s.length, courses: c.length });
      const found = analyse(t, r, s, c);
      setIssues(found);
      setOpen(found.some((i) => i.severity !== 'info'));
    } catch (e) { setError(apiError(e)); }
  }, []);

  useEffect(() => { run(); }, [run, refreshKey]);

  const errors = issues?.filter((i) => i.severity === 'error').length ?? 0;
  const warns = issues?.filter((i) => i.severity === 'warning').length ?? 0;
  const good = issues !== null && errors === 0 && warns === 0;

  return (
    <Card className="anim-fade-up no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl text-white shadow-lg ${
            issues === null ? 'bg-slate-400' : errors ? 'bg-rose-500 shadow-rose-500/30' : warns ? 'bg-amber-500 shadow-amber-500/30' : 'bg-emerald-500 shadow-emerald-500/30'}`}>
            {issues === null ? '…' : errors ? '✕' : warns ? '!' : '✓'}
          </span>
          <div>
            <p className="font-semibold text-slate-900">
              Pre-flight check {issues === null ? '' : good ? '· ready to generate' : errors ? `· ${errors} problem${errors > 1 ? 's' : ''} to fix` : `· ${warns} thing${warns > 1 ? 's' : ''} to check`}
            </p>
            <p className="text-xs text-slate-500">
              {counts.teachers} teachers · {counts.rooms} rooms · {counts.sections} sections · {counts.courses} courses
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {issues && issues.length > 0 && <button onClick={() => setOpen(!open)} className={btnGhost}>{open ? 'Hide details' : `Show details (${issues.length})`}</button>}
          <button onClick={run} className={btnGhost}>↻ Re-check</button>
        </div>
      </div>
      {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}
      {open && issues && (
        <ul className="mt-4 space-y-2">
          {issues.map((i, n) => (
            <li key={n} className={`anim-slide-down flex items-start gap-3 rounded-xl px-4 py-2.5 text-sm ring-1 ring-inset ${STYLE[i.severity].box}`} style={{ animationDelay: `${Math.min(n, 8) * 40}ms` }}>
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${STYLE[i.severity].dot}`} />
              <div className={STYLE[i.severity].text}>
                <p className="font-semibold">{i.title} <span className="ml-1 text-[10px] font-medium uppercase opacity-70">{STYLE[i.severity].label}</span></p>
                <p className="opacity-90">{i.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
