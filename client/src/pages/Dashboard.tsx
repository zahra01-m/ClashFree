import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { apiError } from '../api/axios';
import { fetchStats, type Stats } from '../api/dashboard';
import { Alert, btnGhost, btnPrimary, Card, Icon, PageHeader, useCountUp } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const TONES = {
  indigo: 'from-indigo-500 to-indigo-600 shadow-indigo-500/30',
  sky: 'from-sky-500 to-cyan-600 shadow-sky-500/30',
  emerald: 'from-emerald-500 to-teal-600 shadow-emerald-500/30',
  amber: 'from-amber-400 to-orange-500 shadow-amber-500/30',
  violet: 'from-violet-500 to-purple-600 shadow-violet-500/30',
  rose: 'from-rose-500 to-pink-600 shadow-rose-500/30',
};
const ICONS = {
  teacher: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
  room: 'M4 21V5l8-2 8 2v16M9 21v-5h6v5M8 9h.01M12 9h.01M16 9h.01',
  group: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20a6 6 0 0 1 12 0M16 7a2.5 2.5 0 0 1 0 5M17 14a5 5 0 0 1 4 5',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Zm2 14h13',
  calendar: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z',
};
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

function StatCard({ label, value, hint, icon, tone, i }: {
  label: string; value: number; hint?: string; icon: keyof typeof ICONS; tone: keyof typeof TONES; i: number;
}) {
  const n = useCountUp(value);
  return (
    <div className="anim-fade-up card-lift rounded-2xl bg-white p-5 ring-1 ring-slate-200/80" style={{ animationDelay: `${i * 70}ms` }}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{n}</p>
        </div>
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ${TONES[tone]}`}>
          <Icon d={ICONS[icon]} />
        </span>
      </div>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/** true shortly after mount, so bars can animate from 0 to their size */
function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 120); return () => clearTimeout(t); }, []);
  return ready;
}

function ChartCard({ title, subtitle, children, delay }: { title: string; subtitle: string; children: ReactNode; delay: number }) {
  return (
    <Card className="anim-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <h3 className="font-semibold text-slate-900">{title}</h3>
      <p className="mb-4 text-xs text-slate-500">{subtitle}</p>
      {children}
    </Card>
  );
}

function DayChart({ perDay }: { perDay: number[] }) {
  const ready = useReady();
  const max = Math.max(1, ...perDay);
  return (
    <div className="flex h-44 items-end gap-3">
      {perDay.map((v, i) => (
        <div key={DAY_NAMES[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs font-semibold text-slate-600">{v}h</span>
          <div className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-violet-400 transition-[height] duration-700 ease-out"
            style={{ height: ready ? `${(v / max) * 110}px` : '0px', transitionDelay: `${i * 80}ms` }} />
          <span className="text-xs text-slate-500">{DAY_NAMES[i]}</span>
        </div>
      ))}
    </div>
  );
}

function BarList({ items, unit, max, color }: { items: { name: string; value: number }[]; unit: string; max: number; color: string }) {
  const ready = useReady();
  if (items.length === 0) return <p className="py-6 text-center text-sm text-slate-400">No data yet</p>;
  return (
    <ul className="space-y-3">
      {items.map((it, i) => (
        <li key={it.name}>
          <div className="mb-1 flex justify-between text-xs">
            <span className="truncate font-medium text-slate-700">{it.name}</span>
            <span className="text-slate-500">{it.value}{unit}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out ${color}`}
              style={{ width: ready ? `${Math.min(100, (it.value / Math.max(1, max)) * 100)}%` : '0%', transitionDelay: `${i * 90}ms` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const hour = (n: number) => `${String(8 + n).padStart(2, '0')}:00`;

function Heatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat());
  return (
    <div>
      <div className="grid grid-cols-[3.5rem_repeat(5,1fr)] gap-1.5 text-xs">
        <span />
        {DAY_NAMES.map((d) => <span key={d} className="pb-1 text-center font-semibold text-slate-500">{d}</span>)}
        {Array.from({ length: 8 }, (_, slot) => (
          <div key={slot} className="contents">
            <span className="flex items-center text-slate-400">{hour(slot)}</span>
            {DAY_NAMES.map((d, day) => {
              const v = grid[day]?.[slot] ?? 0;
              const k = v / max;
              return (
                <div key={d} title={`${d} ${hour(slot)}: ${v} class${v === 1 ? '' : 'es'} running`}
                  className="flex h-9 items-center justify-center rounded-md font-semibold transition-transform hover:scale-105"
                  style={{ backgroundColor: v === 0 ? 'rgba(148,163,184,0.15)' : `color-mix(in srgb, var(--color-indigo-600) ${Math.round(15 + 85 * k)}%, transparent)`, color: k > 0.45 ? '#fff' : 'var(--color-slate-900)' }}>
                  {v || ''}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <span>Quiet</span>
        <span className="h-2 w-28 rounded-full bg-gradient-to-r from-indigo-100 to-indigo-700" />
        <span>Busy ({max} at once)</span>
      </div>
    </div>
  );
}

function SetupProgress({ s }: { s: Stats }) {
  const accounts = s.users.teachers + s.users.students;
  const steps = [
    { label: 'Add teachers', done: s.teachers > 0, to: '/data' },
    { label: 'Add rooms', done: s.rooms > 0, to: '/data' },
    { label: 'Add sections', done: s.sections > 0, to: '/data' },
    { label: 'Add courses', done: s.courses > 0, to: '/data' },
    { label: 'Generate timetable', done: s.entries > 0, to: '/timetable' },
    { label: 'Link teacher / student accounts', done: accounts > 0 && s.unlinkedUsers === 0, to: '/data' },
  ];
  const done = steps.filter((x) => x.done).length;
  const pct = Math.round((done / steps.length) * 100);
  return (
    <Card className="anim-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900">{done === steps.length ? 'Setup complete 🎉' : 'Setup progress'}</h3>
          <p className="text-xs text-slate-500">{done} of {steps.length} steps done</p>
        </div>
        <span className="text-2xl font-bold text-indigo-700">{pct}%</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {steps.map((x) => (
          <Link key={x.label} to={x.to}
            className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition hover:-translate-y-0.5 ${
              x.done ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-50 text-slate-600 ring-slate-200 hover:bg-indigo-50'}`}>
            {x.done ? '✓ ' : '○ '}{x.label}
          </Link>
        ))}
      </div>
    </Card>
  );
}

const Skeleton = () => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-28" />)}
  </div>
);

// Admin home page: counts and charts from GET /dashboard/stats, plus shortcuts to the main tasks
export default function Dashboard() {
  const { user } = useAuth();
  const [s, setS] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { fetchStats().then(setS).catch((e: unknown) => setError(apiError(e))); }, []);

  const hr = new Date().getHours();
  const part = hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening';
  const first = user ? user.name.split(' ')[0] : '';

  return (
    <div className="space-y-6">
      <PageHeader title={`Good ${part}, ${first}`} subtitle="Overview of your university data and timetable."
        action={<div className="flex gap-2"><Link to="/data" className={btnGhost}>Manage data</Link><Link to="/timetable" className={btnPrimary}>Open timetable</Link></div>} />
      {error && <Alert ok={false}>{error}</Alert>}
      {!s && !error && <Skeleton />}
      {s && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard i={0} label="Teachers" value={s.teachers} icon="teacher" tone="indigo" />
            <StatCard i={1} label="Rooms" value={s.rooms} icon="room" tone="sky" />
            <StatCard i={2} label="Sections" value={s.sections} icon="group" tone="emerald" />
            <StatCard i={3} label="Courses" value={s.courses} icon="book" tone="amber" hint={`${s.theoryCourses} theory · ${s.labCourses} lab`} />
            <StatCard i={4} label="Classes placed" value={s.entries} icon="calendar" tone="violet" hint={s.entries === 0 ? 'Generate the timetable' : 'in the timetable'} />
            <StatCard i={5} label="Admin accounts" value={s.users.admins} icon="shield" tone="rose" />
            <StatCard i={6} label="Teacher accounts" value={s.users.teachers} icon="teacher" tone="indigo" />
            <StatCard i={7} label="Student accounts" value={s.users.students} icon="group" tone="emerald" />
          </div>

          <SetupProgress s={s} />

          {s.unlinkedUsers > 0 && (
            <div className="anim-fade-up rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              <b>{s.unlinkedUsers}</b> teacher/student account(s) are not linked yet and will see an empty timetable.
              Open <Link className="font-semibold underline" to="/data">Manage data, Users</Link> and pick their teacher or section.
            </div>
          )}

          {s.entries === 0 ? (
            <Card className="anim-fade-up py-10 text-center">
              <div className="text-4xl">📊</div>
              <p className="mt-2 font-medium text-slate-700">Charts appear after you generate the timetable</p>
              <Link to="/timetable" className={`${btnPrimary} mt-4`}>Generate now</Link>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              <ChartCard title="Teaching hours per day" subtitle="All sections together" delay={100}>
                <DayChart perDay={s.perDay} />
              </ChartCard>
              <ChartCard title="Busiest teachers" subtitle="Hours per week (top 5)" delay={180}>
                <BarList items={s.topTeachers.map((t) => ({ name: t.name, value: t.hours }))} unit="h"
                  max={Math.max(1, ...s.topTeachers.map((t) => t.hours))} color="from-sky-500 to-cyan-400" />
              </ChartCard>
              <ChartCard title="Room utilisation" subtitle="Share of the 40 weekly slots (top 5)" delay={260}>
                <BarList items={s.roomUsage.map((r) => ({ name: r.name, value: r.percent }))} unit="%" max={100} color="from-emerald-500 to-teal-400" />
              </ChartCard>
              <div className="lg:col-span-3">
                <ChartCard title="Busiest hours" subtitle="How many classes run at the same time, all sections together" delay={340}>
                  <Heatmap grid={s.heatmap} />
                </ChartCard>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
