import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { apiError } from '../api/axios';
import { fetchActivity, fetchSystemStatus, type Activity, type SystemStatus } from '../api/system';
import { Alert, Badge, btnGhost, Card, PageHeader } from '../components/ui';

const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5000/api').replace(/\/$/, '');

const fmtUptime = (s?: number) => {
  if (s === undefined) return '-';
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
};

function Node({ icon, title, sub, ok, children }: { icon: string; title: string; sub: string; ok: boolean | null; children?: ReactNode }) {
  return (
    <div className={`anim-pop flex-1 rounded-2xl bg-white p-4 shadow-sm ring-1 ${ok === false ? 'ring-rose-300' : 'ring-slate-200'}`}>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xl text-white shadow-lg shadow-indigo-500/25">{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-900">{title}</p>
          <p className="truncate text-xs text-slate-500">{sub}</p>
        </div>
        <span className={`h-3 w-3 shrink-0 rounded-full ${ok === null ? 'bg-slate-300' : ok ? 'dot-live bg-green-400' : 'bg-rose-400'}`} />
      </div>
      {children && <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">{children}</div>}
    </div>
  );
}

const Link2 = ({ ok, label }: { ok: boolean; label: string }) => (
  <div className="flex flex-col items-center justify-center gap-1">
    <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</span>
    <div className={`flow-line-v md:hidden ${ok ? '' : 'off'}`} />
    <div className={`flow-line hidden w-full md:block ${ok ? '' : 'off'}`} />
  </div>
);

const Row = ({ k, v }: { k: string; v: ReactNode }) => (
  <p className="flex justify-between gap-2"><span className="text-slate-400">{k}</span><span className="truncate font-medium">{v}</span></p>
);

const ENDPOINTS: { api: string; method: string; route: string; what: string; access: string }[] = [
  { api: 'Core', method: 'POST', route: '/api/auth/login, /register', what: 'Log in or sign up, receive a JWT', access: 'Public' },
  { api: 'Core', method: 'CRUD', route: '/api/teachers, /rooms, /sections, /courses', what: 'Manage university data', access: 'Admin' },
  { api: 'Core', method: 'CRUD', route: '/api/users', what: 'Create and link teacher / student accounts', access: 'Admin' },
  { api: 'Core', method: 'POST', route: '/api/timetable/generate', what: 'Load data, call Scheduler /generate, save entries', access: 'Admin' },
  { api: 'Core', method: 'POST', route: '/api/timetable/check', what: 'Call Scheduler /check for one move', access: 'Admin' },
  { api: 'Core', method: 'PUT', route: '/api/timetable/entry/:id', what: 'Re-check on the server, then save the move', access: 'Admin' },
  { api: 'Core', method: 'GET', route: '/api/timetable/me, /teacher/:id, /room/:id, /section/:name', what: 'Read timetables', access: 'Logged in' },
  { api: 'Scheduler', method: 'GET', route: '/health', what: 'Is the service alive', access: 'Open' },
  { api: 'Scheduler', method: 'POST', route: '/generate', what: 'Backtracking generator', access: 'Service key' },
  { api: 'Scheduler', method: 'POST', route: '/check', what: 'Validate one move against the 5 hard rules', access: 'Service key' },
];

const statusTone = (s: number) => (s < 300 ? 'emerald' : s < 500 ? 'amber' : 'rose') as 'emerald' | 'amber' | 'rose';

// Admin page that makes the two-API architecture visible: live status, live calls, endpoint tables
export default function SystemPage() {
  const [st, setSt] = useState<SystemStatus | null>(null);
  const [coreDown, setCoreDown] = useState(false);
  const [acts, setActs] = useState<Activity[]>([]);
  const [error, setError] = useState('');
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [busy, setBusy] = useState(false);

  const checkStatus = useCallback(async () => {
    setBusy(true);
    try { setSt(await fetchSystemStatus()); setCoreDown(false); setError(''); }
    catch (e) { setCoreDown(true); setSt(null); setError(apiError(e)); }
    finally { setBusy(false); setCheckedAt(new Date()); }
  }, []);

  useEffect(() => {
    checkStatus();
    const t = setInterval(checkStatus, 15000);
    return () => clearInterval(t);
  }, [checkStatus]);

  useEffect(() => {
    const load = () => fetchActivity().then(setActs).catch(() => undefined);
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  const coreOk = coreDown ? false : st ? true : null;
  const schedOk = coreDown ? false : st ? st.scheduler.ok && st.scheduler.keyOk : null;
  const dbOk = coreDown ? false : st?.core.db ? st.core.db.ok : null;

  return (
    <div className="space-y-6">
      <PageHeader title="System" subtitle="ClashFree is two REST APIs. The Core API is a server for the browser and a client of the Scheduler API."
        action={
          <div className="flex flex-wrap gap-2">
            <a href={`${API_BASE}/docs`} target="_blank" rel="noreferrer" className={btnGhost}>📘 API documentation</a>
            <button onClick={checkStatus} disabled={busy} className={btnGhost}>{busy ? 'Checking...' : '↻ Test connections'}</button>
          </div>} />

      {error && <Alert ok={false}>{error}</Alert>}

      <div className="grid gap-3 md:grid-cols-[1fr_7rem_1fr_7rem_1fr] md:items-center">
        <Node icon="🖥" title="React client" sub="Browser · Vercel" ok>
          <Row k="Role" v="UI, drag and drop" />
          <Row k="Sends" v="JWT on every request" />
        </Node>
        <Link2 ok={coreOk !== false} label="REST + JWT" />
        <Node icon="🛡" title="Core API" sub="Express · TypeScript · :5000" ok={coreOk}>
          <Row k="Uptime" v={fmtUptime(st?.core.uptimeSec)} />
          <Row k="Node" v={st?.core.node ?? '-'} />
          <Row k="Role" v="Auth, CRUD, REST server + client" />
        </Node>
        <Link2 ok={schedOk === true} label="axios + key" />
        <Node icon="🧠" title="Scheduler API" sub={st?.scheduler.url ?? 'Express · :5001'} ok={schedOk}>
          <Row k="Latency" v={st?.scheduler.latencyMs != null ? `${st.scheduler.latencyMs} ms` : '-'} />
          <Row k="Service key" v={st ? (st.scheduler.keyOk ? 'accepted' : 'rejected') : '-'} />
          <Row k="Role" v="Backtracking, clash check" />
        </Node>

        <div className="hidden md:col-span-2 md:block" />
        <div className="flex flex-col items-center gap-1">
          <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Mongoose</span>
          <div className={`flow-line-v ${dbOk === false ? 'off' : ''}`} />
          <div className="w-full">
            <Node icon="🍃" title="MongoDB Atlas" sub={st?.core.db ? `database: ${st.core.db.name || '-'}` : 'Database'} ok={dbOk}>
              <Row k="State" v={st?.core.db?.state ?? '-'} />
              <Row k="Used by" v="Core API only" />
            </Node>
          </div>
        </div>
      </div>

      {st && !st.scheduler.ok && <Alert ok={false}>{st.scheduler.message}</Alert>}
      {st && st.scheduler.ok && !st.scheduler.keyOk && <Alert ok={false}>{st.scheduler.message}</Alert>}
      {checkedAt && <p className="text-xs text-slate-400">Last checked {checkedAt.toLocaleTimeString()} · refreshes every 15 seconds</p>}

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="dot-live h-2.5 w-2.5 rounded-full bg-green-400" />
            <h3 className="text-sm font-semibold text-slate-900">Live calls to the Scheduler API</h3>
          </div>
          <span className="text-xs text-slate-500">Every call below makes the Core API call the Scheduler</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-2.5">Time</th><th className="px-5 py-2.5">Action</th><th className="px-5 py-2.5">Request</th>
                <th className="px-5 py-2.5">Status</th><th className="px-5 py-2.5 text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {acts.slice(0, 12).map((a) => (
                <tr key={a.id} className="anim-slide-down">
                  <td className="px-5 py-2.5 text-slate-500">{new Date(a.time).toLocaleTimeString()}</td>
                  <td className="px-5 py-2.5 font-medium text-slate-800">{a.label}</td>
                  <td className="px-5 py-2.5 font-mono text-xs text-slate-600">{a.method} {a.path}</td>
                  <td className="px-5 py-2.5"><Badge tone={statusTone(a.status)}>{a.status}</Badge></td>
                  <td className="px-5 py-2.5 text-right text-slate-600">{a.ms} ms</td>
                </tr>
              ))}
              {acts.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                  No calls yet. Open Timetable, press Generate or drag a class, then come back here.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-slate-100 px-5 py-3"><h3 className="text-sm font-semibold text-slate-900">Endpoints of both APIs</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-2.5">API</th><th className="px-5 py-2.5">Method</th><th className="px-5 py-2.5">Route</th>
                <th className="px-5 py-2.5">Purpose</th><th className="px-5 py-2.5">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ENDPOINTS.map((e) => (
                <tr key={e.method + e.route} className="hover:bg-indigo-50/60">
                  <td className="px-5 py-2.5"><Badge tone={e.api === 'Core' ? 'indigo' : 'violet'}>{e.api}</Badge></td>
                  <td className="px-5 py-2.5 font-mono text-xs text-slate-700">{e.method}</td>
                  <td className="px-5 py-2.5 font-mono text-xs text-slate-700">{e.route}</td>
                  <td className="px-5 py-2.5 text-slate-600">{e.what}</td>
                  <td className="px-5 py-2.5 text-slate-600">{e.access}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
