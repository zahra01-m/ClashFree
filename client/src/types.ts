// Shape returned by GET /api/timetable/... (populated documents).
export interface Entry {
  _id: string;
  course: { code: string; title?: string };
  teacher: { name: string };
  room: { name: string };
  section: { name: string };
  day: number;        // 0 = Mon ... 4 = Fri
  startSlot: number;  // 0 = 08:00 ... 7 = 14:00
  duration: number;   // 1 (theory) or 3 (lab)
}

export type Kind = 'section' | 'teacher' | 'room';
export interface MoveResult { ok: boolean; reason?: string }
export type Role = 'admin' | 'teacher' | 'student';
export interface User { id: string; name: string; email: string; role: Role }
