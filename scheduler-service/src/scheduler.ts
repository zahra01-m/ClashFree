import {
  CheckInput, CheckResult, EntryOut, GenerateInput, GenerateResult,
  RoomIn, SectionIn, TeacherIn,
} from './types';

export const DAYS = 5;
export const SLOTS = 8;
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

interface Ctx {
  teachers: Map<string, TeacherIn>;
  rooms: Map<string, RoomIn>;
  sections: Map<string, SectionIn>;
}
const makeCtx = (t: TeacherIn[], r: RoomIn[], s: SectionIn[]): Ctx => ({
  teachers: new Map(t.map((x) => [x.id, x])),
  rooms: new Map(r.map((x) => [x.id, x])),
  sections: new Map(s.map((x) => [x.id, x])),
});

/** In-memory busy maps: every clash check is a constant-time lookup. */
class Busy {
  private teacher = new Set<string>();
  private room = new Set<string>();
  private section = new Set<string>();
  private teacherDay = new Map<string, number>();
  private sectionDay = new Map<string, number>();
  private k = (id: string, day: number, slot: number) => `${id}|${day}|${slot}`;

  teacherBusy(id: string, d: number, s: number) { return this.teacher.has(this.k(id, d, s)); }
  roomBusy(id: string, d: number, s: number) { return this.room.has(this.k(id, d, s)); }
  sectionBusy(id: string, d: number, s: number) { return this.section.has(this.k(id, d, s)); }
  teacherLoad(id: string, d: number) { return this.teacherDay.get(`${id}|${d}`) ?? 0; }
  sectionLoad(id: string, d: number) { return this.sectionDay.get(`${id}|${d}`) ?? 0; }

  add(p: EntryOut) { this.apply(p, true); }
  remove(p: EntryOut) { this.apply(p, false); }

  private apply(p: EntryOut, on: boolean) {
    for (let s = p.startSlot; s < p.startSlot + p.duration; s++) {
      const set = (set_: Set<string>, id: string) =>
        on ? set_.add(this.k(id, p.day, s)) : set_.delete(this.k(id, p.day, s));
      set(this.teacher, p.teacherId);
      set(this.room, p.roomId);
      set(this.section, p.sectionId);
    }
    const bump = (m: Map<string, number>, key: string) =>
      m.set(key, Math.max(0, (m.get(key) ?? 0) + (on ? 1 : -1)));
    bump(this.teacherDay, `${p.teacherId}|${p.day}`);
    bump(this.sectionDay, `${p.sectionId}|${p.day}`);
  }
}

/** Returns null when the placement is legal, otherwise a human-readable reason. */
function whyInvalid(ctx: Ctx, busy: Busy, p: EntryOut): string | null {
  const teacher = ctx.teachers.get(p.teacherId);
  const room = ctx.rooms.get(p.roomId);
  const section = ctx.sections.get(p.sectionId);
  if (!teacher || !room || !section) return 'Unknown teacher, room or section';

  if (p.day < 0 || p.day >= DAYS) return 'Day is outside Monday to Friday';
  if (p.startSlot < 0 || p.startSlot + p.duration > SLOTS) return 'Class would run outside 08:00-16:00';

  if (!teacher.availableDays.includes(p.day)) return `${teacher.name} is not available on ${DAY_NAMES[p.day]}`;
  if (busy.teacherLoad(p.teacherId, p.day) >= teacher.maxPerDay)
    return `${teacher.name} already has ${teacher.maxPerDay} lectures on ${DAY_NAMES[p.day]}`;

  const isLab = p.duration > 1;
  if (isLab && room.type !== 'lab') return `${room.name} is not a lab room`;
  if (!isLab && room.type === 'lab') return `${room.name} is a lab room (theory needs a lecture room)`;
  if (room.capacity < section.strength) return `${room.name} holds ${room.capacity}, ${section.name} has ${section.strength}`;

  for (let s = p.startSlot; s < p.startSlot + p.duration; s++) {
    if (busy.teacherBusy(p.teacherId, p.day, s)) return `${teacher.name} is already teaching then`;
    if (busy.roomBusy(p.roomId, p.day, s)) return `${room.name} is already booked then`;
    if (busy.sectionBusy(p.sectionId, p.day, s)) return `${section.name} already has a class then`;
  }
  return null;
}

/* ------------------------------ GENERATE ------------------------------ */
export function generate(input: GenerateInput, maxSteps = 300_000): GenerateResult {
  const ctx = makeCtx(input.teachers, input.rooms, input.sections);

  // 1. Split every course into weekly sessions
  const sessions = input.courses.flatMap((c) => {
    const isLab = c.type === 'lab';
    const count = isLab ? 1 : c.creditHours;
    const duration = isLab ? 3 : 1;
    return Array.from({ length: count }, () => ({ course: c, duration }));
  });

  // 2. Most constrained first: labs, then teachers with few available days
  sessions.sort((a, b) => {
    if (a.duration !== b.duration) return b.duration - a.duration;
    const ta = ctx.teachers.get(a.course.teacherId)?.availableDays.length ?? 0;
    const tb = ctx.teachers.get(b.course.teacherId)?.availableDays.length ?? 0;
    return ta - tb;
  });

  const busy = new Busy();
  let steps = 0, deepest = 0, aborted = false;
  const placed: EntryOut[] = [];

  const roomsFor = (duration: number, sectionId: string) =>
    input.rooms.filter(
      (r) => (duration > 1 ? r.type === 'lab' : r.type === 'lecture') &&
             r.capacity >= (ctx.sections.get(sectionId)?.strength ?? 0));

  // fail at once if some session has no suitable room at all
  const homeless = sessions.find((x) => roomsFor(x.duration, x.course.sectionId).length === 0);
  if (homeless) {
    const name = ctx.sections.get(homeless.course.sectionId)?.name ?? 'section';
    return { ok: false, aborted: false, failed: { courseId: homeless.course.id, courseCode: homeless.course.code,
      reason: `No ${homeless.duration > 1 ? 'lab' : 'lecture'} room is big enough for ${name}` } };
  }

  // 4 + 5. Try day/slot/room; undo (backtrack) when a later session is stuck
  const solve = (i: number): boolean => {
    if (i === sessions.length) return true;
    if (i > deepest) deepest = i;
    const { course, duration } = sessions[i];
    const teacher = ctx.teachers.get(course.teacherId);
    if (!teacher) return false;
    const rooms = roomsFor(duration, course.sectionId);

    // spread the week: days without this course first, then the section's least-loaded days
    const has = (d: number) => Number(placed.some((p) => p.courseId === course.id && p.day === d));
    const days = [...teacher.availableDays].sort(
      (a, b) => has(a) - has(b) || busy.sectionLoad(course.sectionId, a) - busy.sectionLoad(course.sectionId, b));

    for (const day of days) {
      for (let start = 0; start + duration <= SLOTS; start++) {
        for (const room of rooms) {
          if (++steps > maxSteps) { aborted = true; return false; }
          const p: EntryOut = {
            courseId: course.id, teacherId: course.teacherId, roomId: room.id,
            sectionId: course.sectionId, day, startSlot: start, duration,
          };
          if (whyInvalid(ctx, busy, p)) continue;
          busy.add(p); placed.push(p);
          if (solve(i + 1)) return true;
          busy.remove(p); placed.pop();
          if (aborted) return false;
        }
      }
    }
    return false;
  };

  if (solve(0)) {
    return { ok: true, entries: placed, stats: { sessions: sessions.length, steps } };
  }

  // 6. Report the session that blocked the search
  const blocker = sessions[deepest]?.course;
  const t = blocker && ctx.teachers.get(blocker.teacherId);
  const s = blocker && ctx.sections.get(blocker.sectionId);
  let reason = `No free slot for ${t?.name ?? 'teacher'} with ${s?.name ?? 'section'}`;
  if (blocker && roomsFor(sessions[deepest].duration, blocker.sectionId).length === 0)
    reason = `No ${sessions[deepest].duration > 1 ? 'lab' : 'lecture'} room is big enough for ${s?.name}`;
  if (aborted) reason += ' (search stopped: too many combinations, relax a constraint)';

  return {
    ok: false, aborted,
    failed: { courseId: blocker?.id ?? '', courseCode: blocker?.code ?? '', reason },
  };
}

/* ------------------------------- CHECK ------------------------------- */
export function checkMove(input: CheckInput): CheckResult {
  const ctx = makeCtx(input.teachers, input.rooms, input.sections);
  const moving = input.entries.find((e) => e.id === input.moved.id);
  if (!moving) return { valid: false, reason: 'Entry not found' };

  const busy = new Busy();
  for (const e of input.entries) if (e.id !== moving.id) busy.add(e); // everything except the moved class

  const candidate: EntryOut = {
    courseId: moving.courseId, teacherId: moving.teacherId, sectionId: moving.sectionId,
    duration: moving.duration,
    day: input.moved.day, startSlot: input.moved.startSlot,
    roomId: input.moved.roomId ?? moving.roomId,
  };
  const reason = whyInvalid(ctx, busy, candidate);
  return reason ? { valid: false, reason } : { valid: true };
}
