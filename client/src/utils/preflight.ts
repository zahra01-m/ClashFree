// Pre-flight check: finds data problems BEFORE the scheduler runs, so the admin gets a clear
// explanation instead of a failed generate. Pure functions, no network.

export type Severity = 'error' | 'warning' | 'info';
export interface Issue { severity: Severity; title: string; detail: string }

type Rec = Record<string, any>;
const idOf = (v: any): string => (v && typeof v === 'object' ? String(v._id) : v ? String(v) : '');

const DAYS = 5;
const SLOTS_PER_DAY = 8;
const WEEK_SLOTS = DAYS * SLOTS_PER_DAY;

/** How many one-hour slots a course needs per week (a lab is one 3-hour session). */
export const hoursOf = (c: Rec) => (c.type === 'lab' ? 3 : Number(c.creditHours) || 0);

export function analyse(teachers: Rec[], rooms: Rec[], sections: Rec[], courses: Rec[]): Issue[] {
  const out: Issue[] = [];
  const add = (severity: Severity, title: string, detail: string) => out.push({ severity, title, detail });

  // 1. nothing to schedule yet
  if (!teachers.length) add('error', 'No teachers', 'Add at least one teacher in Manage data.');
  if (!rooms.length) add('error', 'No rooms', 'Add at least one room in Manage data.');
  if (!sections.length) add('error', 'No sections', 'Add at least one section in Manage data.');
  if (!courses.length) add('error', 'No courses', 'Add at least one course in Manage data.');
  if (!teachers.length || !rooms.length || !sections.length || !courses.length) return out;

  const tById = new Map(teachers.map((t) => [String(t._id), t]));
  const sById = new Map(sections.map((s) => [String(s._id), s]));
  const labRooms = rooms.filter((r) => r.type === 'lab');
  const lectureRooms = rooms.filter((r) => r.type !== 'lab');

  // 2. broken courses
  for (const c of courses) {
    if (!tById.has(idOf(c.teacher))) add('error', `Course ${c.code} has no teacher`, 'Edit the course and choose a teacher.');
    if (!sById.has(idOf(c.section))) add('error', `Course ${c.code} has no section`, 'Edit the course and choose a section.');
    if (c.type !== 'lab' && !(Number(c.creditHours) >= 1)) add('error', `Course ${c.code} has no credit hours`, 'Credit hours must be at least 1.');
  }

  // 3. teacher load: hours they must teach vs the hours they are available
  const teacherLoad = new Map<string, number>();
  for (const c of courses) {
    const t = idOf(c.teacher);
    // the scheduler counts a 3-hour lab as ONE lecture towards the daily limit
    teacherLoad.set(t, (teacherLoad.get(t) ?? 0) + (c.type === 'lab' ? 1 : hoursOf(c)));
  }
  for (const t of teachers) {
    const days = Array.isArray(t.availableDays) ? t.availableDays.length : DAYS;
    const perDay = Number(t.maxLecturesPerDay) || SLOTS_PER_DAY;
    const load = teacherLoad.get(String(t._id)) ?? 0;
    if (load > 0 && days === 0) add('error', `${t.name} has no available days`, `They are assigned ${load} lectures to teach.`);
    else if (load > days * perDay) {
      add('warning', `${t.name} may be overloaded`,
        `Assigned ${load} lectures per week, but only available ${days} day(s) x ${perDay} per day = ${days * perDay}.`);
    }
    if (load === 0) add('info', `${t.name} teaches no course`, 'This teacher is not assigned to any course yet.');
  }

  // 4. section load: a section has only 40 slots a week
  const sectionLoad = new Map<string, number>();
  for (const c of courses) {
    const s = idOf(c.section);
    sectionLoad.set(s, (sectionLoad.get(s) ?? 0) + hoursOf(c));
  }
  for (const s of sections) {
    const load = sectionLoad.get(String(s._id)) ?? 0;
    if (load > WEEK_SLOTS) add('error', `${s.name} has too many hours`, `${load} hours needed, but a week has only ${WEEK_SLOTS} slots.`);
    else if (load > 32) add('warning', `${s.name} is almost full`, `${load} of ${WEEK_SLOTS} weekly slots are needed, so scheduling will be tight.`);
    if (load === 0) add('warning', `${s.name} has no courses`, 'Nothing will be placed for this section.');
  }

  // 5. rooms
  const totalHours = courses.reduce((n, c) => n + hoursOf(c), 0);
  if (totalHours > rooms.length * WEEK_SLOTS) {
    add('error', 'Not enough room time', `${totalHours} hours of classes, but ${rooms.length} room(s) offer only ${rooms.length * WEEK_SLOTS}.`);
  }
  if (courses.some((c) => c.type === 'lab') && labRooms.length === 0) {
    add('error', 'No lab room', 'There are lab courses but no room of type Lab.');
  }
  for (const s of sections) {
    const strength = Number(s.strength) || 0;
    const hasLab = courses.some((c) => c.type === 'lab' && idOf(c.section) === String(s._id));
    const hasTheory = courses.some((c) => c.type !== 'lab' && idOf(c.section) === String(s._id));
    if (hasLab && labRooms.length && !labRooms.some((r) => Number(r.capacity) >= strength)) {
      add('error', `No lab room is big enough for ${s.name}`, `${s.name} has ${strength} students; the largest lab seats ${Math.max(...labRooms.map((r) => Number(r.capacity) || 0))}.`);
    }
    if (hasTheory && !lectureRooms.some((r) => Number(r.capacity) >= strength)) {
      add('warning', `No lecture room is big enough for ${s.name}`, `${s.name} has ${strength} students. Add a bigger lecture room or reduce the strength.`);
    }
  }

  // 6. duplicate course codes inside one section
  const seen = new Set<string>();
  for (const c of courses) {
    const key = `${idOf(c.section)}|${String(c.code).toLowerCase()}`;
    if (seen.has(key)) add('warning', `Duplicate course ${c.code}`, 'The same course code appears twice in one section.');
    seen.add(key);
  }

  const order: Record<Severity, number> = { error: 0, warning: 1, info: 2 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
}
