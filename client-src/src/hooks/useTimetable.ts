import { useCallback, useEffect, useState } from 'react';
import { apiError } from '../api/axios';
import { checkMove, fetchMine, fetchTimetable, saveMove } from '../api/timetableApi';
import type { Entry, Kind, MoveResult } from '../types';

/** value === 'me' loads the logged-in teacher's / student's own timetable. */
export function useTimetable(kind: Kind, value: string) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!value) return;
    setLoading(true); setError('');
    try { setEntries(value === 'me' ? await fetchMine() : await fetchTimetable(kind, value)); }
    catch (e) { setError(apiError(e)); setEntries([]); }
    finally { setLoading(false); }
  }, [kind, value]);

  useEffect(() => { load(); }, [load]);

  /** Drop handler: 1) /check (Core API -> Scheduler API)  2) save only if valid  3) reload. */
  const move = async (id: string, day: number, startSlot: number): Promise<MoveResult> => {
    try {
      const verdict = await checkMove({ entryId: id, day, startSlot });
      if (!verdict.valid) return { ok: false, reason: verdict.reason };
      await saveMove(id, { day, startSlot });
      await load();
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: apiError(e) };
    }
  };

  return { entries, loading, error, reload: load, move };
}
