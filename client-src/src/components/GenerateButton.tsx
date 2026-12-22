import { useState } from 'react';
import { apiError } from '../api/axios';
import { generateTimetable } from '../api/timetableApi';

export default function GenerateButton({ onDone }: { onDone: () => void }) {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async () => {
    if (!window.confirm('This replaces the current timetable. Continue?')) return;
    setLoading(true); setMsg(null);
    try {
      const r = await generateTimetable();
      setMsg({ ok: true, text: `${r.message}: ${r.count} sessions placed` });
      onDone();
    } catch (e) {
      setMsg({ ok: false, text: apiError(e) }); // e.g. "No lab room is big enough for BSCS-7A"
    } finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col gap-2">
      <button onClick={run} disabled={loading}
        className="inline-flex w-fit items-center gap-2 rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-60">
        {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
        {loading ? 'Generating...' : 'Generate timetable'}
      </button>
      {msg && (
        <p className={`rounded px-3 py-2 text-sm ${msg.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {msg.text}
        </p>
      )}
      {loading && <p className="text-xs text-gray-500">The scheduler may take up to a minute if it was asleep.</p>}
    </div>
  );
}
