import TimetableGrid from '../components/TimetableGrid';
import { useTimetable } from '../hooks/useTimetable';

// Teacher / student page: read-only
export default function MyTimetable() {
  const { entries, loading, error } = useTimetable('section', 'me');
  return (
    <div className="space-y-4 p-4">
      <h1 className="text-lg font-bold">My timetable</h1>
      {loading && <p>Loading timetable...</p>}
      {error && <p className="rounded bg-red-100 px-3 py-2 text-red-800">{error}</p>}
      {!loading && !error && entries.length === 0 && <p>No classes yet. Ask the admin to generate the timetable.</p>}
      <TimetableGrid entries={entries} readOnly />
    </div>
  );
}
