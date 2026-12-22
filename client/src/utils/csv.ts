import type { Entry } from '../types';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const hh = (s: number) => `${String(8 + s).padStart(2, '0')}:00`;
const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

/** Downloads the given classes as a CSV file that opens in Excel. */
export function exportEntriesCsv(entries: Entry[], filename: string) {
  const head = ['Day', 'Start', 'End', 'Course code', 'Course title', 'Type', 'Teacher', 'Room', 'Section'];
  const rows = [...entries]
    .sort((a, b) => a.day - b.day || a.startSlot - b.startSlot)
    .map((e) => [DAYS[e.day], hh(e.startSlot), hh(e.startSlot + e.duration), e.course.code, e.course.title ?? '',
      e.duration > 1 ? 'Lab' : 'Theory', e.teacher.name, e.room.name, e.section.name]);
  const text = [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  const blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }); // BOM so Excel reads UTF-8
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
