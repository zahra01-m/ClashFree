import { useEffect, useState } from 'react';
import { apiError } from '../api/axios';
import { listItems, type Option } from '../api/resources';
import GenerateButton from '../components/GenerateButton';
import PreflightCheck from '../components/PreflightCheck';
import TimetableGrid from '../components/TimetableGrid';
import { Alert, btnGhost, Card, inputCls, PageHeader } from '../components/ui';
import { useTimetable } from '../hooks/useTimetable';
import type { Kind } from '../types';
import { exportEntriesCsv } from '../utils/csv';

const EMPTY: Record<Kind, Option[]> = { section: [], teacher: [], room: [] };
const KINDS: { id: Kind; label: string }[] = [
  { id: 'section', label: 'By section' },
  { id: 'teacher', label: 'By teacher' },
  { id: 'room', label: 'By room' },
];

// Admin page: generate + filter by section / teacher / room + drag and drop
export default function TimetablePage() {
  const [kind, setKind] = useState<Kind>('section');
  const [picked, setPicked] = useState('');
  const [opts, setOpts] = useState(EMPTY);
  const [listError, setListError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [s, t, r] = await Promise.all([listItems('/sections'), listItems('/teachers'), listItems('/rooms')]);
        setOpts({
          section: s.map((x) => ({ value: String(x.name), label: String(x.name) })),
          teacher: t.map((x) => ({ value: String(x._id), label: String(x.name) })),
          room: r.map((x) => ({ value: String(x._id), label: String(x.name) })),
        });
      } catch (e) { setListError(apiError(e)); }
    })();
  }, []);

  // use the picked value if it belongs to this filter, otherwise the first option
  const list = opts[kind];
  const value = list.some((o) => o.value === picked) ? picked : (list[0]?.value ?? '');
  const { entries, loading, error, reload, move } = useTimetable(kind, value);

  return (
    <div className="space-y-5">
      <PageHeader title="Timetable" subtitle="Generate the timetable, then drag a class to a new slot. The server checks every move."
        action={
          <div className="no-print flex flex-wrap gap-2">
            <button onClick={() => exportEntriesCsv(entries, `clashfree-${kind}-timetable.csv`)} disabled={entries.length === 0} className={`${btnGhost} disabled:opacity-50`}>⬇ Export CSV</button>
            <button onClick={() => window.print()} className={btnGhost}>🖨 Print / Save as PDF</button>
          </div>} />

      <PreflightCheck refreshKey={entries.length} />

      <Card className="anim-fade-up no-print">
        <GenerateButton onDone={reload} />
      </Card>

      <Card className="anim-fade-up no-print flex flex-wrap items-center gap-3" style={{ animationDelay: '80ms' }}>
        <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1">
          {KINDS.map((k) => (
            <button key={k.id} onClick={() => { setKind(k.id); setPicked(''); }}
              className={`btn-press rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                kind === k.id ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
              {k.label}
            </button>
          ))}
        </div>
        <select value={value} onChange={(e) => setPicked(e.target.value)} className={`${inputCls} max-w-xs`}>
          {list.length === 0 && <option value="">Nothing added yet</option>}
          {list.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {entries.length > 0 && (
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            {entries.length} classes · {entries.reduce((n, e) => n + e.duration, 0)}h per week
          </span>
        )}
        <div className="ml-auto flex items-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-400" /> Valid move</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-rose-400" /> Clash</span>
        </div>
      </Card>

      {listError && <Alert ok={false}>{listError}</Alert>}
      {error && <Alert ok={false}>{error}</Alert>}
      {loading && <div className="skeleton h-64" />}
      {!loading && !error && value && entries.length === 0 && (
        <Card className="py-10 text-center">
          <div className="text-3xl">🗓️</div>
          <p className="mt-2 text-sm font-medium text-slate-600">No classes here yet</p>
          <p className="text-xs text-slate-400">Press Generate to build the timetable.</p>
        </Card>
      )}
      <div className={loading ? 'hidden' : 'anim-fade-up'} style={{ animationDelay: '140ms' }}>
        <TimetableGrid entries={entries} onMove={move} />
      </div>
    </div>
  );
}
