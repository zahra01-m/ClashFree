import { Request, Response } from 'express';
import Teacher from '../models/Teacher';
import Room from '../models/Room';
import Section from '../models/Section';
import Course from '../models/Course';
import User from '../models/User';
import TimetableEntry from '../models/TimetableEntry';
import { AuthRequest } from '../middleware/auth';
import { callScheduler, SchedulerUnavailableError } from '../services/schedulerClient';

/* ---- Mongoose docs -> plain payload for the Scheduler API ---- */
const DAY_NAMES = ['mon', 'tue', 'wed', 'thu', 'fri'];
const toDay = (d: number | string) =>
  typeof d === 'number' ? d : DAY_NAMES.indexOf(String(d).slice(0, 3).toLowerCase());

const loadData = async () => {
  const [teachers, rooms, sections, courses] = await Promise.all([
    Teacher.find().lean<any[]>(), Room.find().lean<any[]>(),
    Section.find().lean<any[]>(), Course.find().lean<any[]>(),
  ]);
  return {
    teachers: teachers.map((t) => ({
      id: String(t._id), name: t.name,
      availableDays: (t.availableDays ?? []).map(toDay),
      maxPerDay: t.maxLecturesPerDay ?? 4,
    })),
    rooms: rooms.map((r) => ({ id: String(r._id), name: r.name, capacity: r.capacity, type: r.type })),
    sections: sections.map((s) => ({ id: String(s._id), name: s.name, strength: s.strength })),
    courses: courses.map((c) => ({
      id: String(c._id), code: c.code, creditHours: c.creditHours, type: c.type,
      teacherId: String(c.teacher), sectionId: String(c.section),
    })),
  };
};

const sendError = (res: Response, err: unknown) => {
  const e = err as { name?: string };
  if (err instanceof SchedulerUnavailableError)
    return res.status(503).json({ message: 'Scheduler service is unavailable, try again shortly' });
  if (e.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  console.error(err);
  return res.status(500).json({ message: 'Server error' });
};

/* ------------------------------ POST /generate ------------------------------ */
export const generateTimetable = async (_req: Request, res: Response) => {
  try {
    const data = await loadData();
    if (data.courses.length === 0)
      return res.status(400).json({ message: 'Add courses first (or run: npm run seed)' });

    const result: any = await callScheduler('/generate', data);   // API #1 calls API #2
    if (!result.ok) return res.status(422).json(result);          // tells the admin exactly what failed

    await TimetableEntry.deleteMany({});
    await TimetableEntry.insertMany(result.entries.map((e: any) => ({
      course: e.courseId, teacher: e.teacherId, room: e.roomId, section: e.sectionId,
      day: e.day, startSlot: e.startSlot, duration: e.duration,
    })));
    return res.status(201).json({ message: 'Timetable generated', count: result.entries.length, stats: result.stats });
  } catch (err) { return sendError(res, err); }
};

/* --------- shared by /check and PUT /entry/:id so both use one rule set --------- */
const validateMove = async (entryId: string, day: number, startSlot: number, roomId?: string) => {
  const [data, entries] = await Promise.all([loadData(), TimetableEntry.find().lean<any[]>()]);
  return callScheduler<{ valid: boolean; reason?: string }>('/check', {
    teachers: data.teachers, rooms: data.rooms, sections: data.sections,
    entries: entries.map((e) => ({
      id: String(e._id), courseId: String(e.course), teacherId: String(e.teacher),
      roomId: String(e.room), sectionId: String(e.section),
      day: e.day, startSlot: e.startSlot, duration: e.duration,
    })),
    moved: { id: entryId, day, startSlot, roomId },
  });
};

/* ------------------------------- POST /check ------------------------------- */
export const checkMove = async (req: Request, res: Response) => {
  try {
    const { entryId, day, startSlot, roomId } = req.body;
    if (!entryId || day === undefined || startSlot === undefined)
      return res.status(400).json({ message: 'entryId, day and startSlot are required' });
    return res.json(await validateMove(entryId, day, startSlot, roomId)); // { valid, reason? }
  } catch (err) { return sendError(res, err); }
};

/* --------------------------- PUT /entry/:id (save) --------------------------- */
export const saveMovedEntry = async (req: Request, res: Response) => {
  try {
    const { day, startSlot, roomId } = req.body;
    const verdict = await validateMove(req.params.id, day, startSlot, roomId); // never trust the client
    if (!verdict.valid) return res.status(409).json(verdict);

    const update: any = { day, startSlot };
    if (roomId) update.room = roomId;
    const saved = await TimetableEntry.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!saved) return res.status(404).json({ message: 'Entry not found' });
    return res.json(saved);
  } catch (err) { return sendError(res, err); }
};

/* ------------------------------ read-only views ------------------------------ */
const populated = (filter: object) =>
  TimetableEntry.find(filter)
    .populate('course', 'code title').populate('teacher', 'name')
    .populate('room', 'name').populate('section', 'name').lean();

export const entriesBySection = async (req: Request, res: Response) => {
  try {
    const section = await Section.findOne({ name: req.params.name });
    if (!section) return res.status(404).json({ message: `Section ${req.params.name} not found` });
    return res.json(await populated({ section: section._id }));
  } catch (err) { return sendError(res, err); }
};
export const entriesByTeacher = async (req: Request, res: Response) => {
  try { return res.json(await populated({ teacher: req.params.id })); } catch (err) { return sendError(res, err); }
};
export const entriesByRoom = async (req: Request, res: Response) => {
  try { return res.json(await populated({ room: req.params.id })); } catch (err) { return sendError(res, err); }
};

/** GET /timetable/me : teacher sees own classes, student sees own section */
export const entriesMine = async (req: AuthRequest, res: Response) => {
  try {
    const user: any = await User.findById(req.user?.id).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'teacher' && user.teacher) return res.json(await populated({ teacher: user.teacher }));
    if (user.role === 'student' && user.section) return res.json(await populated({ section: user.section }));
    return res.json([]); // account not linked to a teacher/section yet
  } catch (err) { return sendError(res, err); }
};
