export type RoomType = 'lecture' | 'lab';

export interface TeacherIn { id: string; name: string; availableDays: number[]; maxPerDay: number }
export interface RoomIn { id: string; name: string; capacity: number; type: RoomType }
export interface SectionIn { id: string; name: string; strength: number }
export interface CourseIn {
  id: string; code: string; creditHours: number;
  type: 'theory' | 'lab'; teacherId: string; sectionId: string;
}

// day: 0 = Monday ... 4 = Friday   |   startSlot: 0 = 08:00 ... 7 = 14:00
export interface EntryOut {
  courseId: string; teacherId: string; roomId: string; sectionId: string;
  day: number; startSlot: number; duration: number;
}
export interface EntryWithId extends EntryOut { id: string }

export interface GenerateInput {
  teachers: TeacherIn[]; rooms: RoomIn[]; sections: SectionIn[]; courses: CourseIn[];
}
export type GenerateResult =
  | { ok: true; entries: EntryOut[]; stats: { sessions: number; steps: number } }
  | { ok: false; failed: { courseId: string; courseCode: string; reason: string }; aborted: boolean };

export interface CheckInput {
  teachers: TeacherIn[]; rooms: RoomIn[]; sections: SectionIn[];
  entries: EntryWithId[];
  moved: { id: string; day: number; startSlot: number; roomId?: string };
}
export interface CheckResult { valid: boolean; reason?: string }
