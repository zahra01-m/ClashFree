import { useState } from 'react';
import { apiError } from '../api/axios';
import { generateTimetable } from '../api/timetableApi';
import { useUI } from './Feedback';
import { Alert, btnPrimary } from './ui';

export default function GenerateButton({ onDone }: { onDone: () => void }) {
  const { toast, confirm } = useUI();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const run = async () => {
    const ok = await confirm({
      title: 'Generate a new timetable?',
      message: 'This replaces the current timetable, including any classes you moved by hand.',
      confirmText: 'Generate',
    });
    if (!ok) return;
    setLoading(true); setError('');
    try {
      const r = await generateTimetable();
      toast(`${r.message}: ${r.count} sessions placed`, 'success');
      onDone();
    } catch (e) {
      setError(apiError(e)); // e.g. "No lab room is big enough for BSCS-7A"
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xl text-white shadow-lg shadow-indigo-500/30">⚡</span>
          <div>
            <p className="font-semibold text-slate-900">Generate timetable</p>
            <p className="text-xs text-slate-500">Core API sends your data to the Scheduler API, which places every session without clashes.</p>
          </div>
        </div>
        <button onClick={run} disabled={loading} className={`${btnPrimary} px-5 py-2.5`}>
          {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
          {loading ? 'Generating...' : 'Generate timetable'}
        </button>
      </div>
      {loading && (
        <div className="anim-slide-down space-y-1.5">
          <div className="relative h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="progress-bar absolute inset-y-0 w-1/4 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" />
          </div>
          <p className="text-xs text-slate-500">The scheduler may take up to a minute if it was asleep.</p>
        </div>
      )}
      {error && <Alert ok={false}>{error}</Alert>}
    </div>
  );
}
