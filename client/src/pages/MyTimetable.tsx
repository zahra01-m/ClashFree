import TimetableGrid from '../components/TimetableGrid';
import { Alert, btnGhost, Card, PageHeader } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTimetable } from '../hooks/useTimetable';
import { exportEntriesCsv } from '../utils/csv';

const Chip = ({ label, value }: { label: string; value: string | number }) => (
  <div className="rounded-xl bg-white px-4 py-2 shadow-sm ring-1 ring-slate-200">
    <p className="text-xs text-slate-500">{label}</p>
    <p className="text-lg font-bold text-indigo-700">{value}</p>
  </div>
);

const DAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const hh = (s: number) => `${String(8 + s).padStart(2, '0')}:00`;

// Teacher / student page: read-only
export default function MyTimetable() {
  const { user } = useAuth();
  const { entries, loading, error } = useTimetable('section', 'me');
  const hours = entries.reduce((sum, e) => sum + e.duration, 0);
  const days = new Set(entries.map((e) => e.day)).size;
  const todayIdx = new Date().getDay() - 1; // Mon = 0 ... Fri = 4
  const todays = entries.filter((e) => e.day === todayIdx).sort((a, b) => a.startSlot - b.startSlot);

  return (
    <div className="space-y-5">
      <PageHeader title="My timetable"
        subtitle={user ? `${user.name} · ${user.role}. This view is read-only.` : 'This view is read-only.'}
        action={entries.length > 0 ? (
          <div className="no-print flex flex-wrap gap-2">
            <button onClick={() => exportEntriesCsv(entries, 'my-timetable.csv')} className={btnGhost}>⬇ Export CSV</button>
            <button onClick={() => window.print()} className={btnGhost}>🖨 Print / Save as PDF</button>
          </div>) : undefined} />
      {!loading && !error && entries.length > 0 && (
        <div className="anim-fade-up flex flex-wrap gap-3">
          <Chip label="Classes" value={entries.length} />
          <Chip label="Hours per week" value={hours} />
          <Chip label="Days with classes" value={days} />
        </div>
      )}
      {!loading && !error && entries.length > 0 && (
        <Card className="anim-fade-up no-print" style={{ animationDelay: '80ms' }}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Today{todayIdx >= 0 && todayIdx <= 4 ? ` · ${DAY_FULL[todayIdx]}` : ''}</h2>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">{todays.length} {todays.length === 1 ? 'class' : 'classes'}</span>
          </div>
          {todayIdx < 0 || todayIdx > 4 ? (
            <p className="mt-3 text-sm text-slate-500">It is the weekend, no classes. 🎉</p>
          ) : todays.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No classes today. 🎉</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {todays.map((e) => (
                <li key={e._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                  <span className="w-28 font-semibold text-indigo-700">{hh(e.startSlot)} – {hh(e.startSlot + e.duration)}</span>
                  <span className="font-medium text-slate-900">{e.course.code}{e.course.title ? ` · ${e.course.title}` : ''}</span>
                  <span className="text-slate-500">{e.teacher.name} · {e.room.name} · {e.section.name}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
      {loading && <div className="skeleton h-72" />}
      {error && <Alert ok={false}>{error}</Alert>}
      {!loading && !error && entries.length === 0 && (
        <Card className="py-12 text-center">
          <div className="text-4xl">🗓️</div>
          <p className="mt-3 font-medium text-slate-700">No classes yet</p>
          <p className="text-sm text-slate-500">Ask the admin to generate the timetable and link your account.</p>
        </Card>
      )}
      {!loading && <TimetableGrid entries={entries} readOnly />}
    </div>
  );
}
