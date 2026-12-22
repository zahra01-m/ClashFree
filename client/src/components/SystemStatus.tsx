import { useEffect, useState } from 'react';
import { fetchSystemStatus, type SystemStatus as Status } from '../api/system';

const Dot = ({ ok }: { ok: boolean | null }) => (
  <span className={`inline-block h-2.5 w-2.5 rounded-full ${
    ok === null ? 'bg-slate-300' : ok ? 'dot-live bg-green-400' : 'bg-rose-400'}`} />
);

/** Navbar widget: shows whether the Core API can reach the Scheduler API. Checks every 30 seconds. */
export default function SystemStatus() {
  const [s, setS] = useState<Status | null>(null);
  const [coreDown, setCoreDown] = useState(false);

  const check = async () => {
    try { setS(await fetchSystemStatus()); setCoreDown(false); }
    catch { setCoreDown(true); setS(null); }
  };

  useEffect(() => {
    check();
    const t = setInterval(check, 30000);
    return () => clearInterval(t);
  }, []);

  const schedOk = s ? s.scheduler.ok && s.scheduler.keyOk : null;
  const tip = coreDown ? 'Core API is not responding' : s ? s.scheduler.message : 'Checking...';

  return (
    <button onClick={check} title={`${tip} (click to re-check)`}
      className="btn-press flex items-center gap-3 rounded-full bg-white/10 px-3 py-1.5 text-xs text-indigo-50 ring-1 ring-white/15 transition hover:bg-white/20">
      <span className="flex items-center gap-1.5"><Dot ok={coreDown ? false : s ? true : null} /> Core API</span>
      <span className="h-3 w-px bg-white/25" />
      <span className="flex items-center gap-1.5">
        <Dot ok={coreDown ? false : schedOk} /> Scheduler{s?.scheduler.latencyMs != null && schedOk ? ` · ${s.scheduler.latencyMs}ms` : ''}
      </span>
    </button>
  );
}
