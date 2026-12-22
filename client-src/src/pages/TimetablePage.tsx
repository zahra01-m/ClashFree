import { useState } from 'react';
import GenerateButton from '../components/GenerateButton';
import TimetableGrid from '../components/TimetableGrid';
import { useTimetable } from '../hooks/useTimetable';
import type { Kind } from '../types';

// Admin page: generate + drag and drop
export default function TimetablePage() {
  const [kind, setKind] = useState<Kind>('section');
  const [value, setValue] = useState('BSCS-7A'); // section name, or teacher/room id
  const { entries, loading, error, reload, move } = useTimetable(kind, value);

  return (
    <div className="space-y-4 p-4">
      <GenerateButton onDone={reload} />
      <div className="flex gap-2">
        <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="rounded border p-2">
          <option value="section">Section</option>
          <option value="teacher">Teacher (id)</option>
          <option value="room">Room (id)</option>
        </select>
        <input value={value} onChange={(e) => setValue(e.target.value)} className="rounded border p-2"
          placeholder={kind === 'section' ? 'BSCS-7A' : 'id'} />
      </div>
      {loading && <p>Loading timetable...</p>}
      {error && <p className="rounded bg-red-100 px-3 py-2 text-red-800">{error}</p>}
      <TimetableGrid entries={entries} onMove={move} />
    </div>
  );
}
