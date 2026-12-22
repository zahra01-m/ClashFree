import Course from '../models/Course';
import Room from '../models/Room';
import Section from '../models/Section';
import Teacher from '../models/Teacher';
import TimetableEntry from '../models/TimetableEntry';
import User from '../models/User';
import { buildHeatmap } from '../services/stats';
import { wrap } from './crud';

const WEEK_SLOTS = 5 * 8; // 5 days x 8 hourly slots

/** GET /api/dashboard/stats (admin) - counts and chart data for the dashboard page. */
export const dashboardStats = wrap(async (_req, res) => {
  const [teachers, rooms, sections, courses, labCourses, entries, admins, teacherUsers, studentUsers,
    teacherUsersUnlinked, studentUsersUnlinked] = await Promise.all([
    Teacher.countDocuments(), Room.countDocuments(), Section.countDocuments(), Course.countDocuments(),
    Course.countDocuments({ type: 'lab' }), TimetableEntry.countDocuments(),
    User.countDocuments({ role: 'admin' }), User.countDocuments({ role: 'teacher' }), User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher', teacher: { $exists: false } }),
    User.countDocuments({ role: 'student', section: { $exists: false } }),
  ]);

  // Chart data, computed from the placed classes (a few hundred rows at most)
  const placed: any[] = await TimetableEntry.find().populate('teacher', 'name').populate('room', 'name').lean();
  const perDay = [0, 0, 0, 0, 0];
  const teacherHours = new Map<string, number>();
  const roomHours = new Map<string, number>();
  for (const e of placed) {
    perDay[e.day] = (perDay[e.day] ?? 0) + e.duration;
    if (e.teacher?.name) teacherHours.set(e.teacher.name, (teacherHours.get(e.teacher.name) ?? 0) + e.duration);
    if (e.room?.name) roomHours.set(e.room.name, (roomHours.get(e.room.name) ?? 0) + e.duration);
  }
  const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  res.json({
    teachers, rooms, sections, courses, labCourses, theoryCourses: courses - labCourses, entries,
    users: { admins, teachers: teacherUsers, students: studentUsers },
    unlinkedUsers: teacherUsersUnlinked + studentUsersUnlinked,
    perDay,
    heatmap: buildHeatmap(placed),
    topTeachers: top(teacherHours).map(([name, hours]) => ({ name, hours })),
    roomUsage: top(roomHours).map(([name, hours]) => ({ name, hours, percent: Math.round((hours / WEEK_SLOTS) * 100) })),
  });
});
